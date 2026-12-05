"""MindProfile : passation des questionnaires et résultats (calculés en Python)."""

import uuid

from fastapi import APIRouter, HTTPException, status

from app.api.questionnaires import to_questionnaire_out
from app.core.deps import DbSession, StudentUser
from app.mindcoach import service as coach
from app.mindprofile import service
from app.schemas.profile import AssessmentOut, AssessmentStartOut, ResponsesIn
from app.services.accounts import delete_assessments

router = APIRouter(prefix="/assessments", tags=["mindprofile"])


@router.post("", response_model=AssessmentStartOut, status_code=status.HTTP_201_CREATED)
def start_assessment(user: StudentUser, db: DbSession) -> AssessmentStartOut:
    """Ouvre (ou reprend) une passation et renvoie les questionnaires à remplir."""
    participant = service.participant_of(db, user)
    assessment = service.open_or_create(db, participant)
    questionnaires = [to_questionnaire_out(q) for q in service.active_questionnaires(db)]
    db.commit()
    return AssessmentStartOut(id=assessment.id, questionnaires=questionnaires)


@router.put("/{assessment_id}/responses", status_code=status.HTTP_204_NO_CONTENT)
def save_responses(assessment_id: uuid.UUID, data: ResponsesIn, user: StudentUser, db: DbSession) -> None:
    participant = service.participant_of(db, user)
    assessment = service.get_owned(db, participant, assessment_id)
    service.save_responses(db, assessment, {r.question_id: r.value for r in data.responses})
    db.commit()


@router.post("/{assessment_id}/submit", response_model=AssessmentOut)
def submit_assessment(assessment_id: uuid.UUID, user: StudentUser, db: DbSession) -> dict:
    """Calcule les indicateurs puis attribue les conseils MindCoach correspondants."""
    participant = service.participant_of(db, user)
    assessment = service.get_owned(db, participant, assessment_id)
    service.submit(db, assessment)
    coach.generate(db, participant, assessment)
    db.commit()
    db.refresh(assessment)
    return service.to_out(assessment)


@router.get("", response_model=list[AssessmentOut])
def list_assessments(user: StudentUser, db: DbSession) -> list[dict]:
    participant = service.participant_of(db, user)
    return [service.to_out(a) for a in service.completed(db, participant)]


@router.get("/{assessment_id}/results", response_model=AssessmentOut)
def read_results(assessment_id: uuid.UUID, user: StudentUser, db: DbSession) -> dict:
    participant = service.participant_of(db, user)
    assessment = service.get_owned(db, participant, assessment_id)
    if not assessment.completed_at:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Évaluation introuvable.")
    return service.to_out(assessment)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def delete_history(user: StudentUser, db: DbSession) -> None:
    """Efface toutes les évaluations de l'étudiant (réponses, résultats) et les conseils qui en découlent."""
    participant = service.participant_of(db, user)
    coach.delete_for_participant(db, participant)
    delete_assessments(db, participant)
    db.commit()
