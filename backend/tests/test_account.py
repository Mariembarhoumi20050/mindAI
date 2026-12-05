from sqlalchemy import select

from app.models import (
    Assessment,
    AssessmentResult,
    Conversation,
    Message,
    Participant,
    Questionnaire,
    StudentGoal,
    User,
)
from app.seed import seed_questionnaires
from tests.conftest import register


def _add_assessment_and_goal(db, email: str) -> Participant:
    user = db.scalar(select(User).where(User.email == email))
    participant = user.participant
    seed_questionnaires(db)
    q = db.scalar(select(Questionnaire).where(Questionnaire.code == "exemple-stress"))
    a = Assessment(participant_id=participant.id)
    db.add(a)
    db.flush()
    db.add(AssessmentResult(assessment_id=a.id, questionnaire_id=q.id, dimension="stress", score=62, level="Modéré", scoring_version="test"))
    db.add(StudentGoal(participant_id=participant.id, text="Valider mes examens"))
    conv = Conversation(user_id=user.id, title="Test")
    db.add(conv)
    db.flush()
    db.add(Message(conversation_id=conv.id, role="user", content="message privé"))
    db.commit()
    return participant


def test_update_profile(student):
    r = student.patch("/api/v1/users/me", json={"first_name": "  Amine   B ", "faculty": "Sciences", "language": "derja"})
    assert r.status_code == 200
    body = r.json()
    assert body["first_name"] == "Amine B" and body["faculty"] == "Sciences" and body["language"] == "derja"


def test_research_consent_can_change_but_terms_cannot_be_withdrawn(student):
    r = student.post("/api/v1/consents", json={"consent_type": "research", "granted": True})
    assert r.status_code == 201 and r.json()["research"] is True
    assert len(r.json()["history"]) == 3  # journal append-only

    r = student.post("/api/v1/consents", json={"consent_type": "research", "granted": False})
    assert r.json()["research"] is False

    r = student.post("/api/v1/consents", json={"consent_type": "terms", "granted": False})
    assert r.status_code == 400


def test_export_contains_personal_data(student, db):
    _add_assessment_and_goal(db, "amine@test.tn")
    data = student.get("/api/v1/users/me/export").json()
    assert data["profil"]["email"] == "amine@test.tn"
    assert data["conversations"][0]["messages"][0]["contenu"] == "message privé"
    assert data["evaluations"][0]["resultats"][0]["dimension"] == "stress"
    assert data["objectifs"][0]["texte"] == "Valider mes examens"


def test_delete_account_without_research_consent_erases_everything(student, db):
    participant_id = _add_assessment_and_goal(db, "amine@test.tn").id
    assert student.delete("/api/v1/users/me").status_code == 204
    assert student.get("/api/v1/auth/me").status_code == 401

    db.expire_all()
    assert db.scalar(select(User)) is None
    assert db.scalar(select(Message)) is None
    assert db.scalar(select(Participant).where(Participant.id == participant_id)) is None
    assert db.scalar(select(AssessmentResult)) is None
    assert db.scalar(select(StudentGoal)) is None


def test_delete_account_with_research_consent_keeps_anonymous_results(client, db):
    register(client, research=True)
    participant = _add_assessment_and_goal(db, "amine@test.tn")
    assert client.delete("/api/v1/users/me").status_code == 204

    db.expire_all()
    kept = db.get(Participant, participant.id)
    assert kept is not None and kept.user_id is None  # lien vers la personne coupé
    assert db.scalar(select(AssessmentResult)).score == 62
    assert db.scalar(select(StudentGoal)) is None  # texte libre toujours supprimé
    assert db.scalar(select(Message)) is None  # conversations toujours supprimées
    assert db.scalar(select(User)) is None
