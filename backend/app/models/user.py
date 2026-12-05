"""Identité (users), pseudonyme d'analyse (participants) et consentements."""

import uuid
from datetime import datetime

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, CreatedAt, Timestamps, UUIDPk


class User(UUIDPk, Timestamps, Base):
    """Données d'IDENTIFICATION. Jamais lues par MindAnalytics."""

    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("role IN ('student', 'admin')", name="role"),
        CheckConstraint("language IN ('fr', 'derja')", name="language"),
    )

    email: Mapped[str] = mapped_column(String(254), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    first_name: Mapped[str] = mapped_column(String(80))
    role: Mapped[str] = mapped_column(String(16), default="student")
    language: Mapped[str] = mapped_column(String(8), default="fr")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    participant: Mapped["Participant | None"] = relationship(back_populates="user", uselist=False)
    consents: Mapped[list["ConsentRecord"]] = relationship(
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True, order_by="ConsentRecord.created_at"
    )
    conversations: Mapped[list["Conversation"]] = relationship(  # noqa: F821
        back_populates="user", cascade="all, delete-orphan", passive_deletes=True
    )


class Participant(UUIDPk, CreatedAt, Base):
    """Pseudonyme d'ANALYSE : porte les données psychologiques, sans identité.

    `user_id` passe à NULL quand le compte est supprimé avec consentement
    « recherche » : les données restent alors anonymes et non rattachables.
    """

    __tablename__ = "participants"

    user_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), unique=True)
    faculty: Mapped[str | None] = mapped_column(String(120))
    level: Mapped[str | None] = mapped_column(String(60))

    user: Mapped[User | None] = relationship(back_populates="participant")


class ConsentRecord(UUIDPk, CreatedAt, Base):
    """Journal append-only des consentements : un nouvel enregistrement à chaque changement."""

    __tablename__ = "consent_records"
    __table_args__ = (CheckConstraint("consent_type IN ('terms', 'research')", name="consent_type"),)

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    consent_type: Mapped[str] = mapped_column(String(20))
    version: Mapped[str] = mapped_column(String(20))
    granted: Mapped[bool] = mapped_column(Boolean)

    user: Mapped[User] = relationship(back_populates="consents")
