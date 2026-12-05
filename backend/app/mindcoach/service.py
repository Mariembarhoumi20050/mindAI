"""MindCoach : objectifs, attribution des conseils (moteur de règles) et retours."""

import uuid

from fastapi import HTTPException, status
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.mindcoach.rules import CatalogueItem, select_recommendations
from app.models import (
    Assessment,
    AssessmentResult,
    Participant,
    Recommendation,
    RecommendationFeedback,
    StudentGoal,
    UserRecommendation,
)

MAX_GOALS = 5
MAX_GOAL_CHARS = 120


# --- Objectifs ------------------------------------------------------------------


def get_goals(db: Session, participant: Participant) -> list[str]:
    rows = db.scalars(
        select(StudentGoal)
        .where(StudentGoal.participant_id == participant.id, StudentGoal.kind == "goal")
        .order_by(StudentGoal.created_at, StudentGoal.id)
    )
    return [g.text for g in rows]


def set_goals(db: Session, participant: Participant, goals: list[str]) -> list[str]:
    cleaned: list[str] = []
    for g in goals:
        text = " ".join(g.split())
        if not text:
            continue
        if len(text) > MAX_GOAL_CHARS:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, f"Un objectif dépasse {MAX_GOAL_CHARS} caractères.")
        if text.lower() not in {c.lower() for c in cleaned}:
            cleaned.append(text)
    if len(cleaned) > MAX_GOALS:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, f"{MAX_GOALS} objectifs maximum.")
    db.execute(delete(StudentGoal).where(StudentGoal.participant_id == participant.id, StudentGoal.kind == "goal"))
    for text in cleaned:
        db.add(StudentGoal(participant_id=participant.id, kind="goal", text=text))
    db.flush()
    return cleaned


# --- Conseils -------------------------------------------------------------------


def latest_assessment(db: Session, participant: Participant) -> Assessment | None:
    return db.scalar(
        select(Assessment)
        .where(Assessment.participant_id == participant.id, Assessment.completed_at.is_not(None))
        .order_by(Assessment.completed_at.desc())
        .limit(1)
    )


def _rejected_codes(db: Session, participant: Participant) -> set[str]:
    return set(
        db.scalars(
            select(Recommendation.code)
            .join(UserRecommendation, UserRecommendation.recommendation_id == Recommendation.id)
            .join(RecommendationFeedback, RecommendationFeedback.user_recommendation_id == UserRecommendation.id)
            .where(UserRecommendation.participant_id == participant.id, RecommendationFeedback.value == "not_useful")
        )
    )


def generate(db: Session, participant: Participant, assessment: Assessment | None = None) -> None:
    """Attribue les conseils pour la dernière évaluation (ou celle fournie).

    Les conseils déjà notés par l'étudiant sont conservés ; les autres sont recalculés.
    """
    assessment = assessment or latest_assessment(db, participant)
    if not assessment:
        raise HTTPException(status.HTTP_409_CONFLICT, "Fais d'abord une auto-évaluation pour recevoir des conseils.")

    levels = {
        r.dimension: r.level
        for r in db.scalars(select(AssessmentResult).where(AssessmentResult.assessment_id == assessment.id))
    }
    catalogue_rows = list(db.scalars(select(Recommendation).where(Recommendation.is_active.is_(True)).order_by(Recommendation.created_at, Recommendation.code)))
    by_code = {r.code: r for r in catalogue_rows}
    catalogue = [CatalogueItem(code=r.code, dimension=r.dimension, rule=r.trigger_rule or {}) for r in catalogue_rows]
    selections = select_recommendations(catalogue, levels, get_goals(db, participant), _rejected_codes(db, participant))

    existing = list(
        db.scalars(
            select(UserRecommendation).where(
                UserRecommendation.participant_id == participant.id, UserRecommendation.assessment_id == assessment.id
            )
        )
    )
    rated_ids = set(
        db.scalars(
            select(RecommendationFeedback.user_recommendation_id).where(
                RecommendationFeedback.user_recommendation_id.in_([u.id for u in existing])
            )
        )
    )
    kept_reco_ids = {u.recommendation_id for u in existing if u.id in rated_ids}
    for u in existing:
        if u.id not in rated_ids:
            db.delete(u)
    db.flush()
    for sel in selections:
        reco = by_code[sel.code]
        if reco.id in kept_reco_ids:
            continue
        db.add(
            UserRecommendation(
                participant_id=participant.id, recommendation_id=reco.id, assessment_id=assessment.id, reason=sel.reason
            )
        )
    db.flush()


def current(db: Session, participant: Participant) -> list[dict]:
    assessment = latest_assessment(db, participant)
    if not assessment:
        return []
    rows = db.execute(
        select(UserRecommendation, Recommendation, RecommendationFeedback.value)
        .join(Recommendation, Recommendation.id == UserRecommendation.recommendation_id)
        .outerjoin(RecommendationFeedback, RecommendationFeedback.user_recommendation_id == UserRecommendation.id)
        .where(UserRecommendation.participant_id == participant.id, UserRecommendation.assessment_id == assessment.id)
        .order_by(UserRecommendation.created_at, UserRecommendation.id)
    ).all()
    return [
        {
            "id": ur.id,
            "code": reco.code,
            "title": reco.title,
            "summary": reco.summary,
            "steps": list(reco.steps or []),
            "dimension": reco.dimension,
            "duration_min": reco.duration_min,
            "reason": ur.reason,
            "feedback": value,
        }
        for ur, reco, value in rows
    ]


def delete_for_participant(db: Session, participant: Participant) -> None:
    """Efface les conseils attribués et leurs retours (avec l'historique d'évaluations)."""
    ids = select(UserRecommendation.id).where(UserRecommendation.participant_id == participant.id)
    db.execute(delete(RecommendationFeedback).where(RecommendationFeedback.user_recommendation_id.in_(ids)))
    db.execute(delete(UserRecommendation).where(UserRecommendation.participant_id == participant.id))


def set_feedback(db: Session, participant: Participant, user_recommendation_id: uuid.UUID, value: str | None) -> None:
    ur = db.scalar(
        select(UserRecommendation).where(
            UserRecommendation.id == user_recommendation_id, UserRecommendation.participant_id == participant.id
        )
    )
    if not ur:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Conseil introuvable.")
    fb = db.scalar(select(RecommendationFeedback).where(RecommendationFeedback.user_recommendation_id == ur.id))
    if value is None:
        if fb:
            db.delete(fb)
    elif fb:
        fb.value = value
    else:
        db.add(RecommendationFeedback(user_recommendation_id=ur.id, value=value))
    db.flush()
