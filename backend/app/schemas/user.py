"""Schémas Pydantic : authentification, compte, consentements."""

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


def _clean(v: str) -> str:
    return " ".join(v.split())


class RegisterIn(BaseModel):
    first_name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    consent_terms: bool
    consent_research: bool = False

    @field_validator("first_name")
    @classmethod
    def clean_name(cls, v: str) -> str:
        return _clean(v)

    @field_validator("consent_terms")
    @classmethod
    def terms_required(cls, v: bool) -> bool:
        if not v:
            raise ValueError("Le consentement aux conditions d'utilisation est obligatoire.")
        return v


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    first_name: str
    email: str
    role: Literal["student", "admin"]
    language: Literal["fr", "derja"]
    faculty: str | None = None
    level: str | None = None
    created_at: datetime


class UserUpdate(BaseModel):
    first_name: str | None = Field(default=None, min_length=2, max_length=80)
    language: Literal["fr", "derja"] | None = None
    faculty: str | None = Field(default=None, max_length=120)
    level: str | None = Field(default=None, max_length=60)

    @field_validator("first_name", "faculty", "level")
    @classmethod
    def clean(cls, v: str | None) -> str | None:
        return _clean(v) if v is not None else None


class ConsentIn(BaseModel):
    consent_type: Literal["terms", "research"]
    granted: bool


class ConsentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    consent_type: str
    version: str
    granted: bool
    created_at: datetime


class ConsentState(BaseModel):
    terms: bool
    research: bool
    history: list[ConsentOut]
