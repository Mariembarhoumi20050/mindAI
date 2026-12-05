"""MindCoach : objectifs déclarés, catalogue de recommandations, attributions et retours."""

import uuid

from sqlalchemy import JSON, Boolean, CheckConstraint, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, CreatedAt, Timestamps, UUIDPk


class StudentGoal(UUIDPk, Timestamps, Base):
    """Objectif ou difficulté déclaré volontairement (texte libre : toujours supprimé avec le compte)."""

    __tablename__ = "student_goals"
    __table_args__ = (CheckConstraint("kind IN ('goal', 'difficulty')", name="kind"),)

    participant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("participants.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(16), default="goal")
    text: Mapped[str] = mapped_column(String(200))


class Recommendation(UUIDPk, Timestamps, Base):
    """Catalogue des conseils. `trigger_rule` documente la règle Python qui le sélectionne."""

    __tablename__ = "recommendations"

    code: Mapped[str] = mapped_column(String(40), unique=True)
    title: Mapped[str] = mapped_column(String(120))
    summary: Mapped[str] = mapped_column(Text)
    steps: Mapped[list[str]] = mapped_column(JSON, default=list)
    dimension: Mapped[str] = mapped_column(String(20))
    duration_min: Mapped[int] = mapped_column(Integer)
    trigger_rule: Mapped[dict] = mapped_column(JSON, default=dict)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class UserRecommendation(UUIDPk, CreatedAt, Base):
    """Recommandation attribuée à un participant, avec la raison (règle déclenchée)."""

    __tablename__ = "user_recommendations"

    participant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("participants.id", ondelete="CASCADE"), index=True)
    recommendation_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("recommendations.id", ondelete="RESTRICT"))
    assessment_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("assessments.id", ondelete="SET NULL"))
    reason: Mapped[str] = mapped_column(String(200))


class RecommendationFeedback(UUIDPk, Timestamps, Base):
    __tablename__ = "recommendation_feedback"
    __table_args__ = (CheckConstraint("value IN ('useful', 'not_useful')", name="value"),)

    user_recommendation_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("user_recommendations.id", ondelete="CASCADE"), unique=True
    )
    value: Mapped[str] = mapped_column(String(16))
