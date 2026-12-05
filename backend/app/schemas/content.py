"""Schémas Pydantic : conversations et questionnaires."""

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ConversationCreate(BaseModel):
    title: str | None = Field(default=None, max_length=120)


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ConversationSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    created_at: datetime
    updated_at: datetime


class ConversationOut(ConversationSummary):
    messages: list[MessageOut]


class MessageIn(BaseModel):
    # La limite réelle (CHAT_MAX_MESSAGE_CHARS) est vérifiée dans la route
    content: str = Field(min_length=1, max_length=4000)


class SendMessageOut(BaseModel):
    user_message: MessageOut
    assistant_message: MessageOut
    help_suggested: bool
    conversation: ConversationSummary


class ChatConfigOut(BaseModel):
    suggestions: list[str]
    max_message_chars: int
    max_messages_per_conversation: int


class QuestionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    position: int
    text: str


class QuestionnaireSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    code: str
    dimension: str
    title: str
    description: str
    version: str
    question_count: int


class QuestionnaireOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    code: str
    dimension: str
    title: str
    description: str
    version: str
    source: str
    scale_min: int
    scale_max: int
    scale_labels: list[str]
    questions: list[QuestionOut]
