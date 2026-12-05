"""Conversations MindBot : liste, création, lecture, suppression et envoi de messages.

Chaque requête est filtrée par l'utilisateur connecté : un étudiant ne peut
jamais lire la conversation d'un autre, et aucun administrateur n'y a accès.
"""

import uuid

from fastapi import APIRouter, HTTPException, Request, status
from sqlalchemy import select

from app.core.config import get_settings
from app.core.deps import DbSession, StudentUser
from app.core.rate_limit import limiter
from app.llm import get_llm_provider
from app.mindbot.prompts import SUGGESTIONS
from app.mindbot.service import ChatError, send_message
from app.models import Conversation
from app.schemas.content import (
    ChatConfigOut,
    ConversationCreate,
    ConversationOut,
    ConversationSummary,
    MessageIn,
    SendMessageOut,
)

router = APIRouter(prefix="/conversations", tags=["mindbot"])
chat_router = APIRouter(prefix="/chat", tags=["mindbot"])


@chat_router.get("/suggestions", response_model=ChatConfigOut)
def chat_suggestions(_: StudentUser) -> ChatConfigOut:
    s = get_settings()
    return ChatConfigOut(
        suggestions=SUGGESTIONS,
        max_message_chars=s.chat_max_message_chars,
        max_messages_per_conversation=s.chat_max_messages_per_conversation,
    )

MAX_CONVERSATIONS_LISTED = 100


def _get_owned(db: DbSession, user_id: uuid.UUID, conversation_id: uuid.UUID) -> Conversation:
    conv = db.scalar(select(Conversation).where(Conversation.id == conversation_id, Conversation.user_id == user_id))
    if not conv:
        # 404 et non 403 : on ne révèle pas l'existence d'une conversation d'autrui
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Conversation introuvable.")
    return conv


@router.get("", response_model=list[ConversationSummary])
def list_conversations(user: StudentUser, db: DbSession) -> list[Conversation]:
    return list(
        db.scalars(
            select(Conversation)
            .where(Conversation.user_id == user.id)
            .order_by(Conversation.updated_at.desc())
            .limit(MAX_CONVERSATIONS_LISTED)
        )
    )


@router.post("", response_model=ConversationOut, status_code=status.HTTP_201_CREATED)
def create_conversation(data: ConversationCreate, user: StudentUser, db: DbSession) -> Conversation:
    title = " ".join((data.title or "").split()) or "Nouvelle conversation"
    conv = Conversation(user_id=user.id, title=title)
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return conv


@router.get("/{conversation_id}", response_model=ConversationOut)
def read_conversation(conversation_id: uuid.UUID, user: StudentUser, db: DbSession) -> Conversation:
    return _get_owned(db, user.id, conversation_id)


@router.post("/{conversation_id}/messages", response_model=SendMessageOut, status_code=status.HTTP_201_CREATED)
@limiter.limit(lambda: get_settings().rate_limit_chat)
def post_message(request: Request, conversation_id: uuid.UUID, data: MessageIn, user: StudentUser, db: DbSession) -> SendMessageOut:
    content = data.content.strip()
    if not content:
        raise ChatError(422, "empty_message", "Le message est vide.")
    if len(content) > get_settings().chat_max_message_chars:
        raise ChatError(422, "message_too_long", "Ton message est trop long. Raccourcis-le un peu.")
    conv = _get_owned(db, user.id, conversation_id)
    result = send_message(db, user, conv, content, get_llm_provider)
    return SendMessageOut(
        user_message=result.user_message,  # type: ignore[arg-type]
        assistant_message=result.assistant_message,  # type: ignore[arg-type]
        help_suggested=result.help_suggested,
        conversation=conv,  # type: ignore[arg-type]
    )


@router.delete("/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(conversation_id: uuid.UUID, user: StudentUser, db: DbSession) -> None:
    db.delete(_get_owned(db, user.id, conversation_id))
    db.commit()


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def delete_all_conversations(user: StudentUser, db: DbSession) -> None:
    for conv in db.scalars(select(Conversation).where(Conversation.user_id == user.id)):
        db.delete(conv)
    db.commit()
