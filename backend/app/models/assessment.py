"""Questionnaires MindProfile, passations, réponses et résultats calculés en Python."""

import uuid
from datetime import datetime

from sqlalchemy import Boolean, CheckConstraint, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, CreatedAt, Timestamps, UUIDPk

DIMENSIONS = ("stress", "procrastination", "motivation", "organisation")
_DIM_CHECK = "dimension IN ('stress', 'procrastination', 'motivation', 'organisation')"


class Questionnaire(UUIDPk, Timestamps, Base):
    """Un instrument d'auto-évaluation pour une dimension, avec sa source et sa licence."""

    __tablename__ = "questionnaires"
    __table_args__ = (CheckConstraint(_DIM_CHECK, name="dimension"),)

    code: Mapped[str] = mapped_column(String(40), unique=True)
    dimension: Mapped[str] = mapped_column(String(20))
    title: Mapped[str] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(Text)
    version: Mapped[str] = mapped_column(String(20))
    source: Mapped[str] = mapped_column(Text)  # référence scientifique ou « exemple »
    license_note: Mapped[str] = mapped_column(Text)
    scale_min: Mapped[int] = mapped_column(Integer, default=0)
    scale_max: Mapped[int] = mapped_column(Integer, default=4)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    questions: Mapped[list["Question"]] = relationship(
        back_populates="questionnaire", cascade="all, delete-orphan", order_by="Question.position"
    )


class Question(UUIDPk, CreatedAt, Base):
    __tablename__ = "questions"
    __table_args__ = (UniqueConstraint("questionnaire_id", "position", name="uq_questions_questionnaire_position"),)

    questionnaire_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("questionnaires.id", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer)
    text: Mapped[str] = mapped_column(Text)
    reverse_scored: Mapped[bool] = mapped_column(Boolean, default=False)

    questionnaire: Mapped[Questionnaire] = relationship(back_populates="questions")


class Assessment(UUIDPk, CreatedAt, Base):
    """Une passation (peut couvrir les quatre questionnaires)."""

    __tablename__ = "assessments"

    participant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("participants.id", ondelete="CASCADE"), index=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    responses: Mapped[list["Response"]] = relationship(cascade="all, delete-orphan", passive_deletes=True)
    results: Mapped[list["AssessmentResult"]] = relationship(cascade="all, delete-orphan", passive_deletes=True)


class Response(UUIDPk, Timestamps, Base):
    __tablename__ = "responses"
    __table_args__ = (UniqueConstraint("assessment_id", "question_id", name="uq_responses_assessment_question"),)

    assessment_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("assessments.id", ondelete="CASCADE"), index=True)
    question_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("questions.id", ondelete="RESTRICT"))
    value: Mapped[int] = mapped_column(Integer)


class AssessmentResult(UUIDPk, CreatedAt, Base):
    """Score d'une dimension, calculé par le code Python (version de règle tracée)."""

    __tablename__ = "assessment_results"
    __table_args__ = (
        UniqueConstraint("assessment_id", "questionnaire_id", name="uq_assessment_results_assessment_questionnaire"),
        CheckConstraint(_DIM_CHECK, name="dimension"),
        CheckConstraint("score >= 0 AND score <= 100", name="score_range"),
    )

    assessment_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("assessments.id", ondelete="CASCADE"), index=True)
    questionnaire_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("questionnaires.id", ondelete="RESTRICT"))
    dimension: Mapped[str] = mapped_column(String(20))
    score: Mapped[float] = mapped_column(Float)
    level: Mapped[str] = mapped_column(String(20))
    scoring_version: Mapped[str] = mapped_column(String(20))
