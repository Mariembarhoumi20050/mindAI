"""Configuration lue depuis les variables d'environnement (fichier .env)."""

from functools import lru_cache
from pathlib import Path

from pydantic import Field, field_validator, model_validator
from typing import Annotated

from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "MindAI API"
    environment: str = "development"

    database_url: str = "postgresql+psycopg://mindai:mindai@localhost:5432/mindai"

    jwt_secret: str = Field(min_length=16)
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 720
    cookie_name: str = "mindai_session"
    cookie_secure: bool = False

    # NoDecode : la valeur « a,b » du .env est découpée par split_origins, pas lue en JSON
    cors_origins: Annotated[list[str], NoDecode] = ["http://localhost:5173"]

    rate_limit_default: str = "120/minute"
    rate_limit_auth: str = "10/minute"

    # MindAnalytics : aucun groupe affiché sous ce seuil (D-008). Impossible de le baisser sous 10.
    min_group_size: int = Field(default=10, ge=10)

    # Conservation des données (D-034, durées proposées, à valider) : python -m app.retention
    retention_conversations_days: int = Field(default=180, ge=1)
    retention_incomplete_assessment_days: int = Field(default=30, ge=1)
    retention_inactive_account_days: int = Field(default=730, ge=30)
    retention_anonymous_days: int = Field(default=1825, ge=30)

    # Versions des textes de consentement en vigueur
    consent_terms_version: str = "2026-12"
    consent_research_version: str = "2026-12"

    # LLM (Phase 4)
    llm_provider: str = "gemini"
    llm_model: str = "gemini-3.1-flash-lite"
    gemini_api_key: str = ""
    llm_timeout_s: float = 20
    llm_max_input_tokens: int = 4000
    llm_max_output_tokens: int = 600
    llm_history_max_messages: int = 12

    # MindBot : limites par étudiant (protègent le quota gratuit du fournisseur)
    chat_max_message_chars: int = 1000
    chat_max_messages_per_conversation: int = 40
    chat_user_daily_messages: int = 50
    rate_limit_chat: str = "10/minute"

    @field_validator("cors_origins", mode="before")
    @classmethod
    def split_origins(cls, v: object) -> object:
        if isinstance(v, str):
            return [o.strip() for o in v.split(",") if o.strip()]
        return v

    @field_validator("jwt_secret")
    @classmethod
    def reject_placeholder(cls, v: str) -> str:
        if v == "CHANGER_MOI":
            raise ValueError("JWT_SECRET doit être remplacé par une valeur aléatoire (voir .env.example)")
        return v

    @model_validator(mode="after")
    def production_safety(self) -> "Settings":
        """Hors développement, refuse de démarrer avec une configuration dangereuse."""
        if self.environment == "development":
            return self
        problems = []
        if not self.cookie_secure:
            problems.append("COOKIE_SECURE doit valoir true (HTTPS)")
        if len(self.jwt_secret) < 32:
            problems.append("JWT_SECRET doit faire au moins 32 caractères")
        if any("localhost" in o or "127.0.0.1" in o for o in self.cors_origins):
            problems.append("CORS_ORIGINS ne doit pas contenir localhost")
        if self.llm_provider == "fake":
            problems.append("LLM_PROVIDER=fake est réservé au développement")
        if problems:
            raise ValueError("Configuration de production invalide : " + " ; ".join(problems))
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]
