"""Lecture des données d'analyse pour MindAnalytics.

Tables lues : participants (faculté seulement), assessments, assessment_results,
user_recommendations, recommendations, recommendation_feedback, et consent_records
(uniquement `user_id` + `granted`, pour savoir qui a consenti).
JAMAIS lues : users (identité), conversations, messages, student_goals (textes libres), responses.
"""

from __future__ import annotations

import csv
import io
import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.mindanalytics.aggregate import PERIODS, Attribution, Report, Snapshot, build_report, windows
from app.models import (
    Assessment,
    AssessmentResult,
    ConsentRecord,
    Participant,
    Recommendation,
    RecommendationFeedback,
    UserRecommendation,
)


def eligible_participants(db: Session) -> dict[uuid.UUID, str | None]:
    """Participants inclus dans les statistiques, avec leur faculté.

    - compte actif : dernier consentement « recherche » accordé ;
    - participant anonyme (compte supprimé avec ce consentement, user_id NULL) : inclus.
    """
    latest: dict[uuid.UUID, bool] = {}
    rows = db.execute(
        select(ConsentRecord.user_id, ConsentRecord.granted)
        .where(ConsentRecord.consent_type == "research")
        .order_by(ConsentRecord.created_at, ConsentRecord.id)
    )
    for user_id, granted in rows:
        latest[user_id] = granted  # le dernier enregistrement l'emporte
    consenting = {u for u, granted in latest.items() if granted}
    return {
        pid: faculty
        for pid, user_id, faculty in db.execute(select(Participant.id, Participant.user_id, Participant.faculty))
        if user_id is None or user_id in consenting
    }


def load(db: Session, since: datetime) -> tuple[list[Snapshot], list[Attribution]]:
    eligible = eligible_participants(db)
    if not eligible:
        return [], []
    ids = list(eligible)

    by_assessment: dict[uuid.UUID, tuple[uuid.UUID, datetime, dict[str, float]]] = {}
    rows = db.execute(
        select(Assessment.id, Assessment.participant_id, Assessment.completed_at, AssessmentResult.dimension, AssessmentResult.score)
        .join(AssessmentResult, AssessmentResult.assessment_id == Assessment.id)
        .where(Assessment.participant_id.in_(ids), Assessment.completed_at.is_not(None), Assessment.completed_at >= since)
    )
    for aid, pid, completed_at, dimension, score in rows:
        by_assessment.setdefault(aid, (pid, completed_at, {}))[2][dimension] = score
    snapshots = [Snapshot(pid, done, scores, eligible[pid]) for pid, done, scores in by_assessment.values()]

    attributions = [
        Attribution(pid, created_at, code, title, value)
        for pid, created_at, code, title, value in db.execute(
            select(UserRecommendation.participant_id, UserRecommendation.created_at, Recommendation.code, Recommendation.title, RecommendationFeedback.value)
            .join(Recommendation, Recommendation.id == UserRecommendation.recommendation_id)
            .outerjoin(RecommendationFeedback, RecommendationFeedback.user_recommendation_id == UserRecommendation.id)
            .where(UserRecommendation.participant_id.in_(ids), UserRecommendation.created_at >= since)
        )
    ]
    return snapshots, attributions


def report(db: Session, period: str, now: datetime | None = None) -> Report:
    now = now or datetime.now(timezone.utc)
    _, previous = windows(period, now)
    # Marge d'un jour : SQLite compare des dates sans fuseau ; le filtrage exact se fait en Python
    snapshots, attributions = load(db, (previous.start - timedelta(days=1)).replace(tzinfo=None))
    return build_report(period, now, snapshots, attributions, get_settings().min_group_size)


_DIM_LABELS = {
    "stress": "Stress",
    "procrastination": "Procrastination",
    "motivation": "Motivation",
    "organisation": "Organisation",
    "none": "Aucune difficulté marquée",
}


def to_csv(r: Report) -> str:
    """Export « long » (une valeur par ligne), pratique dans Power BI. Mêmes masquages que l'écran."""
    out = io.StringIO()
    w = csv.writer(out, lineterminator="\n")
    w.writerow(["periode", "section", "libelle", "indicateur", "valeur", "masque"])

    def row(section: str, label: str, metric: str, value: object) -> None:
        w.writerow([r.period, section, label, metric, "" if value is None else value, "oui" if value is None else "non"])

    for key in ("participants", "assessments", "useful_rate", "retake_rate"):
        row("chiffres_cles", "periode", key, r.kpis.get(key))
    for t in r.trends:
        row("evolution", t["label"], "participants", t["participants"])
        for d in ("stress", "procrastination", "motivation", "organisation"):
            row("evolution", t["label"], f"score_moyen_{d}", t[d])
    for d in r.main_difficulty:
        row("difficulte_principale", _DIM_LABELS[d["dimension"]], "part_pourcent", d["share"])
    for s in r.average_scores:
        row("scores_moyens", _DIM_LABELS[s["dimension"]], "score_moyen", s["score"])
    for rec in r.recommendations:
        row("conseils", rec["title"], "participants", rec["participants"])
        row("conseils", rec["title"], "utile_pourcent", rec["useful_rate"])
    for f in r.by_faculty:
        row("facultes", f["faculty"], "participants", f["participants"])
        row("facultes", f["faculty"], "stress_moyen", f["stress"])
    return "﻿" + out.getvalue()  # BOM : accents corrects à l'ouverture dans Excel


__all__ = ["PERIODS", "eligible_participants", "load", "report", "to_csv"]
