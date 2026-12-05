"""MindCoach : objectifs, conseils attribués par le moteur de règles, retours."""

import uuid

from fastapi import APIRouter, status

from app.core.deps import DbSession, StudentUser
from app.mindcoach import service as coach
from app.mindprofile.service import participant_of
from app.schemas.profile import FeedbackIn, GoalsIn, GoalsOut, RecommendationOut

router = APIRouter(tags=["mindcoach"])


@router.get("/goals", response_model=GoalsOut)
def read_goals(user: StudentUser, db: DbSession) -> GoalsOut:
    return GoalsOut(goals=coach.get_goals(db, participant_of(db, user)))


@router.put("/goals", response_model=GoalsOut)
def write_goals(data: GoalsIn, user: StudentUser, db: DbSession) -> GoalsOut:
    goals = coach.set_goals(db, participant_of(db, user), data.goals)
    db.commit()
    return GoalsOut(goals=goals)


@router.get("/recommendations", response_model=list[RecommendationOut])
def list_recommendations(user: StudentUser, db: DbSession) -> list[dict]:
    return coach.current(db, participant_of(db, user))


@router.post("/recommendations/generate", response_model=list[RecommendationOut])
def generate_recommendations(user: StudentUser, db: DbSession) -> list[dict]:
    """Recalcule les conseils (par exemple après une modification des objectifs)."""
    participant = participant_of(db, user)
    coach.generate(db, participant)
    db.commit()
    return coach.current(db, participant)


@router.post("/recommendations/{recommendation_id}/feedback", status_code=status.HTTP_204_NO_CONTENT)
def give_feedback(recommendation_id: uuid.UUID, data: FeedbackIn, user: StudentUser, db: DbSession) -> None:
    coach.set_feedback(db, participant_of(db, user), recommendation_id, data.value)
    db.commit()
