"""Squelette Groq (D-002) : respecte l'interface, sans intégration.

Aucune bascule automatique vers Groq n'est faite. Pour l'activer plus tard :
implémenter `generate` (API compatible OpenAI) et choisir `LLM_PROVIDER=groq`,
après décision de la responsable sur les conditions de confidentialité.
"""

from app.llm.base import ChatTurn, LLMError, LLMResult


class GroqProvider:
    name = "groq"

    def __init__(self, api_key: str, model: str, timeout_s: float) -> None:
        self.model = model

    def generate(self, turns: list[ChatTurn], system_prompt: str, max_output_tokens: int) -> LLMResult:
        raise LLMError("config", "le fournisseur Groq n'est pas encore implémenté")
