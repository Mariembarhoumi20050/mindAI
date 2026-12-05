"""Import de tous les modèles pour qu'ils soient enregistrés dans Base.metadata."""

from app.models.assessment import Assessment, AssessmentResult, Question, Questionnaire, Response
from app.models.chat import Conversation, Message
from app.models.coaching import Recommendation, RecommendationFeedback, StudentGoal, UserRecommendation
from app.models.user import ConsentRecord, Participant, User

__all__ = [
    "Assessment",
    "AssessmentResult",
    "ConsentRecord",
    "Conversation",
    "Message",
    "Participant",
    "Question",
    "Questionnaire",
    "Recommendation",
    "RecommendationFeedback",
    "Response",
    "StudentGoal",
    "User",
    "UserRecommendation",
]
