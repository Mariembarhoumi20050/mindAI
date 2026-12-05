"""MindAnalytics : seuil de 10, consentement, anonymat, accès réservé aux administrateurs."""

import uuid
from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import select

from app.mindanalytics.aggregate import OTHER_FACULTIES, Attribution, Snapshot, build_report, main_difficulty_of
from app.models import (
    Assessment,
    AssessmentResult,
    ConsentRecord,
    Conversation,
    Message,
    Participant,
    Questionnaire,
    Recommendation,
    RecommendationFeedback,
    User,
    UserRecommendation,
)
from app.seed import seed_questionnaires, seed_recommendations

API = "/api/v1/admin/analytics"
NOW = datetime(2026, 12, 5, 12, tzinfo=timezone.utc)
SCORES = {"stress": 70, "procrastination": 50, "motivation": 60, "organisation": 40}


# --- Calcul pur ---------------------------------------------------------------


def snaps(n: int, *, days_ago: float = 3, faculty: str | None = None, scores=None) -> list[Snapshot]:
    return [Snapshot(uuid.uuid4(), NOW - timedelta(days=days_ago), dict(scores or SCORES), faculty) for _ in range(n)]


def test_below_threshold_nothing_is_shown():
    r = build_report("30j", NOW, snaps(9), [], 10)
    assert r.enough_data is False
    assert r.kpis["participants"] is None and r.kpis["assessments"] is None
    assert r.average_scores == [] and r.main_difficulty == [] and r.by_faculty == []
    assert all(t["masked"] and t["stress"] is None for t in r.trends)


def test_at_threshold_indicators_appear():
    r = build_report("30j", NOW, snaps(10), [], 10)
    assert r.enough_data is True
    assert r.kpis["participants"] == 10 and r.kpis["assessments"] == 10
    assert {s["dimension"]: s["score"] for s in r.average_scores}["stress"] == 70


def test_each_participant_counts_once_with_latest_assessment():
    people = snaps(10)
    old = [Snapshot(p.participant_id, NOW - timedelta(days=20), {**SCORES, "stress": 10}) for p in people]
    r = build_report("30j", NOW, people + old, [], 10)
    assert r.kpis["participants"] == 10 and r.kpis["assessments"] == 20
    assert r.kpis["retake_rate"] == 100
    # la moyenne utilise la dernière évaluation (70), pas une moyenne pondérée par le nombre de passations
    assert {s["dimension"]: s["score"] for s in r.average_scores}["stress"] == 70


def test_old_assessments_are_outside_the_period():
    r = build_report("30j", NOW, snaps(10, days_ago=40), [], 10)
    assert r.enough_data is False


def test_small_trend_buckets_are_masked():
    data = snaps(10, days_ago=2) + snaps(4, days_ago=26)
    r = build_report("30j", NOW, data, [], 10)
    assert r.trends[-1]["participants"] == 10 and not r.trends[-1]["masked"]
    assert r.trends[0]["masked"] and r.trends[0]["participants"] is None


def test_small_faculties_grouped_with_secondary_suppression():
    data = snaps(12, faculty="Sciences") + snaps(11, faculty="Lettres") + snaps(3, faculty="Beaux-arts")
    rows = {f["faculty"]: f for f in build_report("30j", NOW, data, [], 10).by_faculty}
    # « Beaux-arts » (3) seul serait déductible : le plus petit groupe visible (Lettres) est regroupé avec lui
    assert "Beaux-arts" not in rows and "Lettres" not in rows
    assert rows["Sciences"]["participants"] == 12
    assert rows[OTHER_FACULTIES]["participants"] == 14 and not rows[OTHER_FACULTIES]["masked"]


def test_grouped_faculties_masked_if_still_too_small():
    data = snaps(10, faculty="Sciences") + snaps(3, faculty="Beaux-arts")
    rows = build_report("30j", NOW, data, [], 10).by_faculty
    # Sciences rejoint le regroupement : un seul groupe de 13, visible
    assert [(f["faculty"], f["participants"]) for f in rows] == [(OTHER_FACULTIES, 13)]


def test_recommendation_stats_masked_under_threshold():
    people = snaps(12)
    attrs = [Attribution(p.participant_id, NOW - timedelta(days=1), "pomodoro", "Pomodoro", "useful" if i < 9 else "not_useful") for i, p in enumerate(people)]
    attrs += [Attribution(p.participant_id, NOW - timedelta(days=1), "respiration-4-6", "Respiration", None) for p in people[:4]]
    rows = {r["code"]: r for r in build_report("30j", NOW, people, attrs, 10).recommendations}
    assert rows["pomodoro"]["participants"] == 12 and rows["pomodoro"]["useful_rate"] == 75
    assert rows["respiration-4-6"]["masked"] and rows["respiration-4-6"]["participants"] is None


def test_useful_rate_needs_ten_people_who_answered():
    people = snaps(12)
    attrs = [Attribution(p.participant_id, NOW - timedelta(days=1), "pomodoro", "Pomodoro", "useful" if i < 5 else None) for i, p in enumerate(people)]
    r = build_report("30j", NOW, people, attrs, 10)
    assert r.kpis["useful_rate"] is None


def test_main_difficulty_rules():
    assert main_difficulty_of({"stress": 80, "procrastination": 70, "motivation": 70, "organisation": 70}) == "stress"
    assert main_difficulty_of({"stress": 20, "procrastination": 20, "motivation": 10, "organisation": 50}) == "motivation"
    assert main_difficulty_of({"stress": 10, "procrastination": 10, "motivation": 90, "organisation": 90}) == "none"


def test_unknown_period_rejected():
    with pytest.raises(ValueError):
        build_report("7j", NOW, [], [], 10)


# --- Données en base et API -----------------------------------------------------


@pytest.fixture
def seeded(db):
    seed_questionnaires(db)
    seed_recommendations(db)
    return db


def add_participant(db, *, research: bool | None = True, anonymous: bool = False, faculty=None, scores=None, feedback=None):
    """Crée un étudiant fictif avec une évaluation récente. research=None : jamais répondu."""
    user_id = None
    if not anonymous:
        user = User(email=f"{uuid.uuid4().hex[:10]}@fictif.tn", password_hash="x", first_name="Fictif", role="student")
        db.add(user)
        db.flush()
        user_id = user.id
        if research is not None:
            db.add(ConsentRecord(user_id=user.id, consent_type="research", version="2026-12", granted=research))
    p = Participant(user_id=user_id, faculty=faculty)
    db.add(p)
    db.flush()
    a = Assessment(participant_id=p.id, completed_at=datetime.now(timezone.utc) - timedelta(days=1))
    db.add(a)
    db.flush()
    qids = {q.dimension: q.id for q in db.scalars(select(Questionnaire))}
    for dim, score in (scores or SCORES).items():
        db.add(AssessmentResult(assessment_id=a.id, questionnaire_id=qids[dim], dimension=dim, score=score, level="Modéré", scoring_version="test"))
    reco = db.scalar(select(Recommendation).where(Recommendation.code == "pomodoro"))
    ur = UserRecommendation(participant_id=p.id, recommendation_id=reco.id, assessment_id=a.id, reason="test")
    db.add(ur)
    db.flush()
    if feedback:
        db.add(RecommendationFeedback(user_recommendation_id=ur.id, value=feedback))
    db.commit()
    return p


def test_student_cannot_read_analytics(student):
    assert student.get(API).status_code == 403
    assert student.get(f"{API}/export.csv").status_code == 403


def test_visitor_cannot_read_analytics(client):
    assert client.get(API).status_code == 401


def test_empty_database_shows_nothing(admin_client, seeded):
    body = admin_client.get(API).json()
    assert body["enough_data"] is False and body["min_group_size"] == 10
    assert body["kpis"]["participants"] is None


def test_only_consenting_and_anonymous_participants_are_counted(admin_client, seeded):
    for _ in range(6):
        add_participant(seeded, research=True)
    for _ in range(4):
        add_participant(seeded, anonymous=True)
    for _ in range(5):
        add_participant(seeded, research=False, scores={**SCORES, "stress": 0})
    add_participant(seeded, research=None, scores={**SCORES, "stress": 0})
    body = admin_client.get(API, params={"period": "30j"}).json()
    assert body["enough_data"] is True
    assert body["kpis"]["participants"] == 10
    assert {s["dimension"]: s["score"] for s in body["average_scores"]}["stress"] == 70


def test_withdrawn_consent_excludes_participant(admin_client, seeded):
    people = [add_participant(seeded) for _ in range(10)]
    assert admin_client.get(API, params={"period": "30j"}).json()["kpis"]["participants"] == 10
    seeded.add(ConsentRecord(user_id=people[0].user_id, consent_type="research", version="2026-12", granted=False))
    seeded.commit()
    body = admin_client.get(API, params={"period": "30j"}).json()
    assert body["enough_data"] is False and body["kpis"]["participants"] is None


def test_admin_never_counted(admin_client, seeded):
    for _ in range(9):
        add_participant(seeded)
    # l'admin a un participant (fixture) mais aucun consentement recherche
    assert admin_client.get(API, params={"period": "30j"}).json()["enough_data"] is False


def test_response_contains_no_individual_data(admin_client, seeded):
    people = [add_participant(seeded, faculty="Sciences", feedback="useful") for _ in range(10)]
    conv = Conversation(user_id=people[0].user_id, title="Sujet privé")
    seeded.add(conv)
    seeded.flush()
    seeded.add(Message(conversation_id=conv.id, role="user", content="CONTENU-PRIVE-XYZ"))
    seeded.commit()
    raw = admin_client.get(API, params={"period": "30j"}).text + admin_client.get(f"{API}/export.csv", params={"period": "30j"}).text
    for p in people:
        assert str(p.id) not in raw and str(p.user_id) not in raw
    assert "CONTENU-PRIVE-XYZ" not in raw and "Sujet privé" not in raw and "@fictif.tn" not in raw


def test_csv_export_uses_same_masking(admin_client, seeded):
    for _ in range(10):
        add_participant(seeded, faculty="Sciences", feedback="useful")
    for _ in range(3):
        add_participant(seeded, faculty="Beaux-arts")
    r = admin_client.get(f"{API}/export.csv", params={"period": "30j"})
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("text/csv")
    assert 'filename="mindanalytics-30j.csv"' in r.headers["content-disposition"]
    text = r.content.decode("utf-8-sig")
    assert text.splitlines()[0] == "periode,section,libelle,indicateur,valeur,masque"
    assert "30j,chiffres_cles,periode,participants,13,non" in text
    assert "Beaux-arts" not in text
    assert f"30j,facultes,{OTHER_FACULTIES},participants,13,non" in text


def test_invalid_period_rejected(admin_client, seeded):
    assert admin_client.get(API, params={"period": "7j"}).status_code == 422


def test_admin_has_no_access_to_conversations(admin_client):
    assert admin_client.get("/api/v1/conversations").status_code == 403


def test_threshold_cannot_be_lowered(monkeypatch):
    from pydantic import ValidationError

    from app.core.config import Settings

    with pytest.raises(ValidationError):
        Settings(jwt_secret="x" * 20, min_group_size=5)
