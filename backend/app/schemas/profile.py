"""Schémas Pydantic : passations MindProfile et MindCoach."""

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.content import QuestionnaireOut

Level = Literal["Faible", "Modéré", "Élevé"]
Dimension = Literal["stress", "procrastination", "motivation", "organisation"]


class AssessmentStartOut(BaseModel):
    id: uuid.UUID
    questionnaires: list[QuestionnaireOut]


class ResponseIn(BaseModel):
    question_id: uuid.UUID
    value: int = Field(ge=0, le=10)


class ResponsesIn(BaseModel):
    responses: list[ResponseIn] = Field(max_length=200)


class DimensionResultOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    dimension: Dimension
    score: int
    level: Level


class AssessmentOut(BaseModel):
    id: uuid.UUID
    completed_at: datetime
    scoring_version: str
    results: list[DimensionResultOut]


class GoalsIn(BaseModel):
    goals: list[str] = Field(max_length=5)


class GoalsOut(BaseModel):
    goals: list[str]


class RecommendationOut(BaseModel):
    id: uuid.UUID  # identifiant de l'attribution (user_recommendations)
    code: str
    title: str
    summary: str
    steps: list[str]
    dimension: Dimension
    duration_min: int
    reason: str
    feedback: Literal["useful", "not_useful"] | None


class FeedbackIn(BaseModel):
    value: Literal["useful", "not_useful"] | None
