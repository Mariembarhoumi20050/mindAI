"""Données FICTIVES pour tester MindAnalytics en développement.

Usage :
  python -m app.demo_analytics --add       # 60 participants fictifs anonymes + un admin de test
  python -m app.demo_analytics --remove    # supprime exactement ces données (et l'admin de test)

- Participants anonymes (user_id NULL), marqués `level = "DEMO-MINDAI"` pour pouvoir les retirer.
- Admin de test : DEMO_ADMIN_EMAIL ; mot de passe lu dans la variable d'environnement
  MINDAI_DEMO_ADMIN_PASSWORD (12 caractères minimum), jamais écrit dans le code ni affiché.
- Refuse de s'exécuter si ENVIRONMENT n'est pas « development ».
"""

import os
import random
import sys
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, select

from app.core.config import get_settings
from app.core.security import hash_password
from app.db.session import SessionLocal
from app.mindcoach import service as coach
from app.mindprofile.scoring import level_for
from app.models import (
    Assessment,
    AssessmentResult,
    Participant,
    Questionnaire,
    RecommendationFeedback,
    User,
    UserRecommendation,
)

DEMO_MARK = "DEMO-MINDAI"
DEMO_ADMIN_EMAIL = "admin.demo@mindai-test.tn"
FACULTIES = [("Sciences", 22), ("Lettres", 14), ("Économie", 12), ("Ingénierie", 8), ("Beaux-arts", 4)]


def add() -> int:
    password = os.environ.get("MINDAI_DEMO_ADMIN_PASSWORD", "")
    if len(password) < 12:
        print("Définir MINDAI_DEMO_ADMIN_PASSWORD (12 caractères minimum) pour l'admin de test.")
        return 1
    rng = random.Random(2026)
    now = datetime.now(timezone.utc)
    with SessionLocal() as db:
        if db.scalar(select(Participant.id).where(Participant.level == DEMO_MARK)):
            print("Des données de démonstration existent déjà (python -m app.demo_analytics --remove).")
            return 1
        qids = {q.dimension: q.id for q in db.scalars(select(Questionnaire).where(Questionnaire.is_active.is_(True)))}
        if len(qids) < 4:
            print("Lancer d'abord python -m app.seed.")
            return 1
        if not db.scalar(select(User.id).where(User.email == DEMO_ADMIN_EMAIL)):
            db.add(User(email=DEMO_ADMIN_EMAIL, first_name="Admin démo", password_hash=hash_password(password), role="admin"))

        count = 0
        for faculty, n in FACULTIES:
            for _ in range(n):
                p = Participant(user_id=None, faculty=faculty, level=DEMO_MARK)
                db.add(p)
                db.flush()
                base = {
                    "stress": rng.gauss(58, 15),
                    "procrastination": rng.gauss(63, 15),
                    "motivation": rng.gauss(55, 15),
                    "organisation": rng.gauss(47, 15),
                }
                for _ in range(rng.choice([1, 1, 2, 3])):
                    done = now - timedelta(days=rng.uniform(0, 360))
                    a = Assessment(participant_id=p.id, completed_at=done)
                    db.add(a)
                    db.flush()
                    for dim, mean in base.items():
                        score = max(0, min(100, round(rng.gauss(mean, 8))))
                        db.add(
                            AssessmentResult(
                                assessment_id=a.id, questionnaire_id=qids[dim], dimension=dim, score=score,
                                level=level_for(score), scoring_version="demo",
                            )
                        )
                    db.flush()
                    coach.generate(db, p, a)
                    for ur in db.scalars(select(UserRecommendation).where(UserRecommendation.assessment_id == a.id)):
                        ur.created_at = done
                        if rng.random() < 0.6:
                            db.add(RecommendationFeedback(user_recommendation_id=ur.id, value="useful" if rng.random() < 0.72 else "not_useful"))
                count += 1
        db.commit()
    print(f"{count} participants fictifs ajoutés, admin de test : {DEMO_ADMIN_EMAIL}")
    return 0


def remove() -> int:
    with SessionLocal() as db:
        ids = list(db.scalars(select(Participant.id).where(Participant.level == DEMO_MARK)))
        if ids:
            coach_ids = select(UserRecommendation.id).where(UserRecommendation.participant_id.in_(ids))
            db.execute(delete(RecommendationFeedback).where(RecommendationFeedback.user_recommendation_id.in_(coach_ids)))
            db.execute(delete(UserRecommendation).where(UserRecommendation.participant_id.in_(ids)))
            a_ids = select(Assessment.id).where(Assessment.participant_id.in_(ids))
            db.execute(delete(AssessmentResult).where(AssessmentResult.assessment_id.in_(a_ids)))
            db.execute(delete(Assessment).where(Assessment.participant_id.in_(ids)))
            db.execute(delete(Participant).where(Participant.id.in_(ids)))
        admins = db.execute(delete(User).where(User.email == DEMO_ADMIN_EMAIL, User.role == "admin")).rowcount
        db.commit()
    print(f"{len(ids)} participants fictifs supprimés, {admins} admin de test supprimé.")
    return 0


def main() -> int:
    if get_settings().environment != "development":
        print("Réservé à l'environnement de développement.")
        return 1
    if sys.argv[1:] == ["--add"]:
        return add()
    if sys.argv[1:] == ["--remove"]:
        return remove()
    print(__doc__)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
