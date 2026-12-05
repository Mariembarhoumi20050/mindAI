"""Réponses de MindAnalytics : uniquement des agrégats (None = groupe masqué, moins de 10 personnes)."""

from typing import Literal

from pydantic import BaseModel

Dimension = Literal["stress", "procrastination", "motivation", "organisation"]


class Kpis(BaseModel):
    participants: int | None
    assessments: int | None
    useful_rate: int | None
    retake_rate: int | None


class KpisOut(Kpis):
    delta: Kpis


class TrendPoint(BaseModel):
    label: str
    participants: int | None
    masked: bool
    stress: int | None
    procrastination: int | None
    motivation: int | None
    organisation: int | None


class DifficultyShare(BaseModel):
    dimension: Dimension | Literal["none"]
    share: int


class AverageScore(BaseModel):
    dimension: Dimension
    score: int


class RecommendationStat(BaseModel):
    code: str
    title: str
    participants: int | None
    useful_rate: int | None
    masked: bool


class FacultyStat(BaseModel):
    faculty: str
    participants: int | None
    stress: int | None
    masked: bool


class AnalyticsOut(BaseModel):
    period: Literal["30j", "90j", "12m"]
    min_group_size: int
    enough_data: bool
    kpis: KpisOut
    trends: list[TrendPoint]
    main_difficulty: list[DifficultyShare]
    average_scores: list[AverageScore]
    recommendations: list[RecommendationStat]
    by_faculty: list[FacultyStat]
