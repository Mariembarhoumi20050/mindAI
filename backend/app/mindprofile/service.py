"""Passations MindProfile : création, enregistrement des réponses, calcul des résultats."""

import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.db.base import _now
from app.mindprofile.scoring import SCORING_VERSION, Item, score_dimension
from app.models import Assessment, AssessmentResult, Participant, Question, Questionnaire, Response, User


def participant_of(db: Session, user: User) -> Participant:
    """Pseudonyme d'analyse de l'étudiant (créé s'il manque)."""
    if user.participant:
        return user.participant
    p = Participant(user_id=user.id)
    db.add(p)
    db.flush()
    return p


def active_questionnaires(db: Session) -> list[Questionnaire]:
    return list(
        db.scalars(
            select(Questionnaire)
            .where(Questionnaire.is_active.is_(True))
            .options(selectinload(Questionnaire.questions))
            .order_by(Questionnaire.code)
        )
    )


def open_or_create(db: Session, participant: Participant) -> Assessment:
    """Reprend la passation non terminée du participant, ou en crée une.

    Le verrou sur la ligne du participant (PostgreSQL) empêche deux requêtes simultanées
    (double clic, deux onglets) de créer chacune une passation.
    """
    db.execute(select(Participant.id).where(Participant.id == participant.id).with_for_update())
    draft = db.scalar(
        select(Assessment)
        .where(Assessment.participant_id == participant.id, Assessment.completed_at.is_(None))
        .order_by(Assessment.created_at.desc())
        .limit(1)
    )
    if draft:
        return draft
    draft = Assessment(participant_id=participant.id)
    db.add(draft)
    db.flush()
    return draft


def get_owned(db: Session, participant: Participant, assessment_id: uuid.UUID) -> Assessment:
    a = db.scalar(select(Assessment).where(Assessment.id == assessment_id, Assessment.participant_id == participant.id))
    if not a:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Évaluation introuvable.")
    return a


def save_responses(db: Session, assessment: Assessment, answers: dict[uuid.UUID, int]) -> None:
    if assessment.completed_at:
        raise HTTPException(status.HTTP_409_CONFLICT, "Cette évaluation est déjà terminée.")
    questions = {
        q.id: q
        for q in db.scalars(
            select(Question)
            .join(Questionnaire)
            .where(Question.id.in_(answers.keys()), Questionnaire.is_active.is_(True))
            .options(selectinload(Question.questionnaire))
        )
    }
    unknown = set(answers) - set(questions)
    if unknown:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Certaines questions sont inconnues.")
    for qid, value in answers.items():
        qn = questions[qid].questionnaire
        if not qn.scale_min <= value <= qn.scale_max:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Une réponse est hors de l'échelle proposée.")

    existing = {r.question_id: r for r in db.scalars(select(Response).where(Response.assessment_id == assessment.id))}
    for qid, value in answers.items():
        if qid in existing:
            existing[qid].value = value
        else:
            db.add(Response(assessment_id=assessment.id, question_id=qid, value=value))
    db.flush()


def submit(db: Session, assessment: Assessment) -> list[AssessmentResult]:
    """Calcule et enregistre les résultats. Toutes les questions actives doivent avoir une réponse."""
    if assessment.completed_at:
        raise HTTPException(status.HTTP_409_CONFLICT, "Cette évaluation est déjà terminée.")
    answers = {r.question_id: r.value for r in db.scalars(select(Response).where(Response.assessment_id == assessment.id))}
    questionnaires = active_questionnaires(db)
    missing = sum(1 for qn in questionnaires for q in qn.questions if q.id not in answers)
    if missing:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, f"Il reste {missing} question(s) sans réponse.")

    results = []
    for qn in questionnaires:
        items = [Item(value=answers[q.id], reverse=q.reverse_scored) for q in qn.questions]
        dim = score_dimension(items, qn.scale_min, qn.scale_max)
        result = AssessmentResult(
            assessment_id=assessment.id,
            questionnaire_id=qn.id,
            dimension=qn.dimension,
            score=dim.score,
            level=dim.level,
            scoring_version=SCORING_VERSION,
        )
        db.add(result)
        results.append(result)
    assessment.completed_at = _now()
    db.flush()
    return results


def completed(db: Session, participant: Participant, limit: int = 50) -> list[Assessment]:
    return list(
        db.scalars(
            select(Assessment)
            .where(Assessment.participant_id == participant.id, Assessment.completed_at.is_not(None))
            .options(selectinload(Assessment.results))
            .order_by(Assessment.completed_at.desc())
            .limit(limit)
        )
    )


DIMENSION_ORDER = {"stress": 0, "procrastination": 1, "motivation": 2, "organisation": 3}


def to_out(assessment: Assessment) -> dict:
    # Une dimension n'apparaît qu'une fois (dernier questionnaire actif de cette dimension)
    by_dim: dict[str, AssessmentResult] = {}
    for r in assessment.results:
        by_dim[r.dimension] = r
    results = sorted(by_dim.values(), key=lambda r: DIMENSION_ORDER.get(r.dimension, 9))
    return {
        "id": assessment.id,
        "completed_at": assessment.completed_at,
        "scoring_version": results[0].scoring_version if results else SCORING_VERSION,
        "results": [{"dimension": r.dimension, "score": round(r.score), "level": r.level} for r in results],
    }
