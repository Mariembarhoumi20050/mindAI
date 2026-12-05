"""Envoi d'un message à MindBot : contrôles, détection de détresse, appel au LLM, enregistrement.

Ordre des étapes :
1. limites (longueur de la conversation, quota quotidien de l'étudiant) ;
2. détection de détresse en Python → réponse fixe, AUCUN appel au LLM ;
3. historique tronqué (derniers messages, budget de tokens) puis appel au LLM,
   avec une seule relance espacée en cas de panne passagère ;
4. enregistrement des deux messages. Si le LLM échoue, rien n'est enregistré :
   l'étudiant garde son texte et peut réessayer.
"""

import logging
import time
from dataclasses import dataclass
from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.base import _now
from app.llm import ChatTurn, LLMError, LLMProvider
from app.mindbot.prompts import SYSTEM_PROMPT
from app.mindbot.safety import HELP_REPLY, needs_human_help
from app.models import Conversation, Message, User

logger = logging.getLogger("mindai.mindbot")

DEFAULT_TITLE = "Nouvelle conversation"
RETRY_DELAY_S = 1.5


class ChatError(Exception):
    """Erreur affichable à l'étudiant, avec un code stable pour le frontend."""

    def __init__(self, status: int, code: str, message: str, retry_after: int | None = None) -> None:
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message
        self.retry_after = retry_after


_LLM_ERRORS: dict[str, tuple[int, str, str]] = {
    "quota": (429, "llm_quota", "MindBot reçoit beaucoup de messages en ce moment. Réessaie dans quelques minutes : ton message n'est pas perdu."),
    "timeout": (504, "llm_timeout", "MindBot met trop de temps à répondre. Réessaie dans un instant."),
    "unavailable": (503, "llm_unavailable", "MindBot est momentanément indisponible. Réessaie dans un instant."),
    "blocked": (502, "llm_blocked", "MindBot n'a pas pu formuler de réponse à ce message. Essaie de le reformuler."),
    "config": (503, "llm_config", "MindBot n'est pas encore configuré sur ce serveur."),
}


def chat_error_from_llm(exc: LLMError) -> ChatError:
    status, code, message = _LLM_ERRORS[exc.kind]
    return ChatError(status, code, message, retry_after=60 if exc.kind == "quota" else None)


@dataclass
class SendResult:
    user_message: Message
    assistant_message: Message
    help_suggested: bool


def _estimate_tokens(text: str) -> int:
    # Approximation suffisante pour un budget : environ 4 caractères par token
    return len(text) // 4 + 1


def build_history(messages: list[Message], new_text: str) -> list[ChatTurn]:
    """Derniers messages + nouveau message, dans la limite du budget de tokens d'entrée."""
    s = get_settings()
    recent = messages[-s.llm_history_max_messages :] if s.llm_history_max_messages > 0 else []
    turns = [ChatTurn(role=m.role, content=m.content) for m in recent]  # type: ignore[arg-type]
    turns.append(ChatTurn(role="user", content=new_text))
    budget = s.llm_max_input_tokens - _estimate_tokens(SYSTEM_PROMPT)
    while len(turns) > 1 and sum(_estimate_tokens(t.content) for t in turns) > budget:
        turns.pop(0)
    # L'historique envoyé commence toujours par un message de l'étudiant
    while len(turns) > 1 and turns[0].role != "user":
        turns.pop(0)
    return turns


def _call_llm(provider: LLMProvider, turns: list[ChatTurn]):
    max_out = get_settings().llm_max_output_tokens
    try:
        return provider.generate(turns, SYSTEM_PROMPT, max_out)
    except LLMError as exc:
        if not exc.retryable:
            raise
        logger.info("Relance unique après erreur passagère du LLM (%s)", exc.kind)
        time.sleep(RETRY_DELAY_S)
        return provider.generate(turns, SYSTEM_PROMPT, max_out)


def _check_limits(db: Session, user: User, conv: Conversation) -> None:
    s = get_settings()
    if len(conv.messages) + 2 > s.chat_max_messages_per_conversation:
        raise ChatError(409, "conversation_full", "Cette conversation a atteint sa longueur maximale. Démarre une nouvelle conversation.")
    since = _now() - timedelta(hours=24)
    sent = db.scalar(
        select(func.count(Message.id))
        .join(Conversation, Message.conversation_id == Conversation.id)
        .where(Conversation.user_id == user.id, Message.role == "user", Message.created_at >= since)
    )
    if (sent or 0) >= s.chat_user_daily_messages:
        raise ChatError(429, "user_quota", "Tu as atteint la limite de messages pour aujourd'hui. Reviens demain : tes conversations restent enregistrées.")


def send_message(db: Session, user: User, conv: Conversation, text: str, provider_factory) -> SendResult:
    content = text.strip()
    _check_limits(db, user, conv)

    help_suggested = needs_human_help(content)
    if help_suggested:
        reply, output_tokens = HELP_REPLY, None
    else:
        try:
            provider = provider_factory()
            result = _call_llm(provider, build_history(list(conv.messages), content))
        except LLMError as exc:
            raise chat_error_from_llm(exc) from None
        reply, output_tokens = result.text, result.output_tokens

    if conv.title == DEFAULT_TITLE and not conv.messages:
        conv.title = _title_from(content)
    user_msg = Message(conversation_id=conv.id, role="user", content=content)
    db.add(user_msg)
    db.flush()  # horodatage du message de l'étudiant avant celui de la réponse
    bot_msg = Message(conversation_id=conv.id, role="assistant", content=reply, token_count=output_tokens)
    db.add(bot_msg)
    conv.updated_at = _now()
    db.commit()
    db.refresh(user_msg)
    db.refresh(bot_msg)
    return SendResult(user_msg, bot_msg, help_suggested)


def _title_from(text: str) -> str:
    t = " ".join(text.split())
    return t if len(t) <= 60 else t[:58].rstrip() + "…"
