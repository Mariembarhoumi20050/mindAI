"""Politique de conservation des données (D-034).

Usage :
  python -m app.retention           # SIMULATION : affiche ce qui serait supprimé, ne supprime rien
  python -m app.retention --apply   # supprime réellement (faire une sauvegarde avant)

Règles (durées réglables dans .env, valeurs proposées à valider) :
1. Conversations MindBot sans activité depuis RETENTION_CONVERSATIONS_DAYS (180 j).
2. Évaluations commencées mais jamais terminées depuis RETENTION_INCOMPLETE_ASSESSMENT_DAYS (30 j).
3. Comptes étudiants sans connexion depuis RETENTION_INACTIVE_ACCOUNT_DAYS (730 j) : suppression
   comme si l'étudiant l'avait demandée (résultats conservés anonymement seulement avec son consentement).
4. Données des participants anonymes sans activité depuis RETENTION_ANONYMOUS_DAYS (1 825 j).

Les comptes administrateurs ne sont jamais concernés. Le script n'affiche que des nombres.
"""

from __future__ import annotations

import sys
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, func, or_, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import (
    Assessment,
    AssessmentResult,
    Conversation,
    Message,
    Participant,
    RecommendationFeedback,
    Response,
    User,
    UserRecommendation,
)
from app.services.accounts import delete_account


@dataclass
class Plan:
    conversations: list
    incomplete_assessments: list
    inactive_users: list
    anonymous_participants: list

    def counts(self) -> dict[str, int]:
        return {
            "conversations inactives": len(self.conversations),
            "évaluations jamais terminées": len(self.incomplete_assessments),
            "comptes étudiants inactifs": len(self.inactive_users),
            "participants anonymes anciens": len(self.anonymous_participants),
        }


def _naive(moment: datetime) -> datetime:
    # Comparaison portable (SQLite stocke sans fuseau, PostgreSQL convertit)
    return moment.astimezone(timezone.utc).replace(tzinfo=None)


def plan(db: Session, now: datetime | None = None) -> Plan:
    s = get_settings()
    now = now or datetime.now(timezone.utc)

    def before(days: int) -> datetime:
        return _naive(now - timedelta(days=days))

    conversations = list(db.scalars(select(Conversation.id).where(Conversation.updated_at < before(s.retention_conversations_days))))
    incomplete = list(
        db.scalars(
            select(Assessment.id).where(
                Assessment.completed_at.is_(None), Assessment.created_at < before(s.retention_incomplete_assessment_days)
            )
        )
    )
    inactive_users = list(
        db.scalars(
            select(User.id).where(
                User.role == "student",
                func.coalesce(User.last_login_at, User.created_at) < before(s.retention_inactive_account_days),
            )
        )
    )
    # Dernière activité d'un participant anonyme : sa dernière évaluation, à défaut sa création
    last_activity = (
        select(Assessment.participant_id, func.max(Assessment.completed_at).label("last"))
        .group_by(Assessment.participant_id)
        .subquery()
    )
    anonymous = list(
        db.scalars(
            select(Participant.id)
            .outerjoin(last_activity, last_activity.c.participant_id == Participant.id)
            .where(
                Participant.user_id.is_(None),
                or_(
                    last_activity.c.last < before(s.retention_anonymous_days),
                    (last_activity.c.last.is_(None)) & (Participant.created_at < before(s.retention_anonymous_days)),
                ),
            )
        )
    )
    return Plan(conversations, incomplete, inactive_users, anonymous)


def apply(db: Session, p: Plan) -> None:
    if p.conversations:
        db.execute(delete(Message).where(Message.conversation_id.in_(p.conversations)))
        db.execute(delete(Conversation).where(Conversation.id.in_(p.conversations)))
    if p.incomplete_assessments:
        db.execute(delete(Response).where(Response.assessment_id.in_(p.incomplete_assessments)))
        db.execute(delete(AssessmentResult).where(AssessmentResult.assessment_id.in_(p.incomplete_assessments)))
        db.execute(delete(Assessment).where(Assessment.id.in_(p.incomplete_assessments)))
    for user_id in p.inactive_users:
        user = db.get(User, user_id)
        if user and user.role == "student":
            delete_account(db, user)
    db.flush()
    if p.anonymous_participants:
        ids = p.anonymous_participants
        coach = select(UserRecommendation.id).where(UserRecommendation.participant_id.in_(ids))
        db.execute(delete(RecommendationFeedback).where(RecommendationFeedback.user_recommendation_id.in_(coach)))
        db.execute(delete(UserRecommendation).where(UserRecommendation.participant_id.in_(ids)))
        assessments = select(Assessment.id).where(Assessment.participant_id.in_(ids))
        db.execute(delete(Response).where(Response.assessment_id.in_(assessments)))
        db.execute(delete(AssessmentResult).where(AssessmentResult.assessment_id.in_(assessments)))
        db.execute(delete(Assessment).where(Assessment.participant_id.in_(ids)))
        db.execute(delete(Participant).where(Participant.id.in_(ids), Participant.user_id.is_(None)))
    db.flush()


def main() -> int:
    args = sys.argv[1:]
    if args not in ([], ["--apply"]):
        print(__doc__)
        return 1
    from app.db.session import SessionLocal

    with SessionLocal() as db:
        p = plan(db)
        for label, n in p.counts().items():
            print(f"{label} : {n}")
        if args != ["--apply"]:
            print("Simulation : rien n'a été supprimé. Relancer avec --apply après une sauvegarde.")
            return 0
        apply(db, p)
        db.commit()
    print("Suppression effectuée.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
