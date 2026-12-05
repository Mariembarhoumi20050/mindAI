"""Règles métier des comptes : création, consentements, export, suppression."""

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.models import (
    Assessment,
    AssessmentResult,
    ConsentRecord,
    Conversation,
    Participant,
    Recommendation,
    RecommendationFeedback,
    Response,
    StudentGoal,
    User,
    UserRecommendation,
)
from app.schemas.user import RegisterIn, UserOut


def normalize_email(email: str) -> str:
    return email.strip().lower()


def create_student(db: Session, data: RegisterIn) -> User:
    s = get_settings()
    user = User(
        email=normalize_email(data.email),
        password_hash=hash_password(data.password),
        first_name=data.first_name,
        role="student",
    )
    db.add(user)
    db.flush()
    db.add(Participant(user_id=user.id))
    db.add(ConsentRecord(user_id=user.id, consent_type="terms", version=s.consent_terms_version, granted=True))
    db.add(
        ConsentRecord(
            user_id=user.id, consent_type="research", version=s.consent_research_version, granted=data.consent_research
        )
    )
    return user


def current_consent(db: Session, user: User, consent_type: str) -> bool:
    record = db.scalars(
        select(ConsentRecord)
        .where(ConsentRecord.user_id == user.id, ConsentRecord.consent_type == consent_type)
        .order_by(ConsentRecord.created_at.desc(), ConsentRecord.id.desc())
        .limit(1)
    ).first()
    return bool(record and record.granted)


def to_user_out(user: User) -> UserOut:
    p = user.participant
    return UserOut(
        id=user.id,
        first_name=user.first_name,
        email=user.email,
        role=user.role,  # type: ignore[arg-type]
        language=user.language,  # type: ignore[arg-type]
        faculty=p.faculty if p else None,
        level=p.level if p else None,
        created_at=user.created_at,
    )


def export_user_data(db: Session, user: User) -> dict:
    """Export complet des données personnelles (droit d'accès)."""
    p = user.participant
    conversations = db.scalars(select(Conversation).where(Conversation.user_id == user.id)).all()
    assessments = (
        db.scalars(select(Assessment).where(Assessment.participant_id == p.id)).all() if p else []
    )
    goals = db.scalars(select(StudentGoal).where(StudentGoal.participant_id == p.id)).all() if p else []
    return {
        "profil": to_user_out(user).model_dump(mode="json"),
        "consentements": [
            {"type": c.consent_type, "version": c.version, "accorde": c.granted, "date": c.created_at.isoformat()}
            for c in user.consents
        ],
        "conversations": [
            {
                "titre": c.title,
                "creee_le": c.created_at.isoformat(),
                "messages": [{"role": m.role, "contenu": m.content, "date": m.created_at.isoformat()} for m in c.messages],
            }
            for c in conversations
        ],
        "evaluations": [
            {
                "terminee_le": a.completed_at.isoformat() if a.completed_at else None,
                "resultats": [{"dimension": r.dimension, "score": r.score, "niveau": r.level} for r in a.results],
            }
            for a in assessments
        ],
        "objectifs": [{"type": g.kind, "texte": g.text} for g in goals],
        "conseils": [
            {"titre": reco.title, "raison": ur.reason, "attribue_le": ur.created_at.isoformat(), "avis": value}
            for ur, reco, value in (
                db.execute(
                    select(UserRecommendation, Recommendation, RecommendationFeedback.value)
                    .join(Recommendation, Recommendation.id == UserRecommendation.recommendation_id)
                    .outerjoin(RecommendationFeedback, RecommendationFeedback.user_recommendation_id == UserRecommendation.id)
                    .where(UserRecommendation.participant_id == p.id)
                ).all()
                if p
                else []
            )
        ],
    }


def delete_assessments(db: Session, participant: Participant) -> None:
    ids = select(Assessment.id).where(Assessment.participant_id == participant.id)
    db.execute(delete(Response).where(Response.assessment_id.in_(ids)))
    db.execute(delete(AssessmentResult).where(AssessmentResult.assessment_id.in_(ids)))
    db.execute(delete(Assessment).where(Assessment.participant_id == participant.id))


def delete_account(db: Session, user: User) -> None:
    """Supprime l'identité, les conversations et les textes libres.

    - Consentement « recherche » accordé : les résultats restent, mais le lien
      vers la personne est coupé (participant anonyme).
    - Sinon : toutes les données d'analyse du participant sont aussi supprimées.
    """
    participant = user.participant
    keep_anonymous = current_consent(db, user, "research")
    if participant:
        db.execute(delete(StudentGoal).where(StudentGoal.participant_id == participant.id))
        if keep_anonymous:
            # faculté et niveau restent : ils ne servent qu'aux agrégats ≥ seuil
            participant.user_id = None
        else:
            db.execute(delete(UserRecommendation).where(UserRecommendation.participant_id == participant.id))
            delete_assessments(db, participant)
            db.delete(participant)
    db.flush()
    db.delete(user)
