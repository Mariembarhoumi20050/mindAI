"""Lecture des questionnaires MindProfile actifs (passation : app/api/assessments.py)."""

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.deps import CurrentUser, DbSession
from app.models import Questionnaire
from app.schemas.content import QuestionnaireOut, QuestionnaireSummary, QuestionOut

router = APIRouter(prefix="/questionnaires", tags=["mindprofile"])

LIKERT_5 = ["Jamais", "Rarement", "Parfois", "Souvent", "Très souvent"]


@router.get("", response_model=list[QuestionnaireSummary])
def list_questionnaires(_: CurrentUser, db: DbSession) -> list[QuestionnaireSummary]:
    rows = db.scalars(
        select(Questionnaire)
        .where(Questionnaire.is_active.is_(True))
        .options(selectinload(Questionnaire.questions))
        .order_by(Questionnaire.code)
    ).all()
    return [
        QuestionnaireSummary(
            code=q.code,
            dimension=q.dimension,
            title=q.title,
            description=q.description,
            version=q.version,
            question_count=len(q.questions),
        )
        for q in rows
    ]


@router.get("/{code}", response_model=QuestionnaireOut)
def read_questionnaire(code: str, _: CurrentUser, db: DbSession) -> QuestionnaireOut:
    q = db.scalar(
        select(Questionnaire)
        .where(Questionnaire.code == code, Questionnaire.is_active.is_(True))
        .options(selectinload(Questionnaire.questions))
    )
    if not q:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Questionnaire introuvable.")
    return to_questionnaire_out(q)


def to_questionnaire_out(q: Questionnaire) -> QuestionnaireOut:
    """Questionnaire sans les règles de calcul (questions inversées non exposées)."""
    labels = LIKERT_5 if (q.scale_min, q.scale_max) == (0, 4) else [str(i) for i in range(q.scale_min, q.scale_max + 1)]
    return QuestionnaireOut(
        code=q.code,
        dimension=q.dimension,
        title=q.title,
        description=q.description,
        version=q.version,
        source=q.source,
        scale_min=q.scale_min,
        scale_max=q.scale_max,
        scale_labels=labels,
        questions=[QuestionOut.model_validate(x) for x in q.questions],
    )
