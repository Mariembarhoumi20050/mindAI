"""Couche LLM : choix du fournisseur selon `LLM_PROVIDER` (.env)."""

from functools import lru_cache

from app.core.config import get_settings
from app.llm.base import ChatTurn, LLMError, LLMProvider, LLMResult

__all__ = ["ChatTurn", "LLMError", "LLMProvider", "LLMResult", "get_llm_provider"]


@lru_cache
def _build(provider: str) -> LLMProvider:
    s = get_settings()
    if provider == "gemini":
        from app.llm.gemini import GeminiProvider

        return GeminiProvider(s.gemini_api_key, s.llm_model, s.llm_timeout_s)
    if provider == "groq":
        from app.llm.groq import GroqProvider

        return GroqProvider("", s.llm_model, s.llm_timeout_s)
    if provider == "fake":
        from app.llm.fake import FakeProvider

        return FakeProvider()
    raise LLMError("config", f"LLM_PROVIDER inconnu : {provider}")


def get_llm_provider() -> LLMProvider:
    """Dépendance FastAPI. Lève LLMError('config') si la clé manque : l'API reste utilisable sans LLM."""
    return _build(get_settings().llm_provider.strip().lower())
