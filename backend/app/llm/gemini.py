"""Adaptateur Gemini (SDK officiel `google-genai`, D-003).

Seul le texte de la conversation est envoyé : jamais le nom, l'e-mail ni les scores.
Les relances automatiques du SDK sont désactivées : la politique de relance
(une seule, espacée) est appliquée par le service MindBot, pour tous les fournisseurs.
"""

import logging

from google import genai
from google.genai import errors, types

from app.llm.base import ChatTurn, LLMError, LLMResult

logger = logging.getLogger("mindai.llm")


class GeminiProvider:
    name = "gemini"

    def __init__(self, api_key: str, model: str, timeout_s: float) -> None:
        if not api_key:
            raise LLMError("config", "GEMINI_API_KEY est vide dans backend/.env")
        self.model = model
        self._client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(
                timeout=int(timeout_s * 1000),  # en millisecondes
                retry_options=types.HttpRetryOptions(attempts=1),
            ),
        )

    def generate(self, turns: list[ChatTurn], system_prompt: str, max_output_tokens: int) -> LLMResult:
        contents = [
            types.Content(role="user" if t.role == "user" else "model", parts=[types.Part(text=t.content)])
            for t in turns
        ]
        config = types.GenerateContentConfig(
            system_instruction=system_prompt,
            max_output_tokens=max_output_tokens,
            temperature=0.6,
        )
        try:
            response = self._client.models.generate_content(model=self.model, contents=contents, config=config)
        except errors.APIError as exc:
            # Le message d'erreur peut citer la requête : on ne journalise que le code
            logger.warning("Gemini a répondu %s (%s)", exc.code, exc.status)
            if exc.code == 429:
                raise LLMError("quota", str(exc.status)) from None
            if exc.code in (401, 403):
                raise LLMError("config", "clé API refusée par Gemini") from None
            if exc.code == 404:
                raise LLMError("config", f"modèle inconnu : {self.model}") from None
            if exc.code == 400:
                raise LLMError("config", "requête refusée par Gemini (400)") from None
            raise LLMError("unavailable", f"code {exc.code}") from None
        except Exception as exc:  # erreurs réseau du client HTTP (délai dépassé, connexion)
            kind = "timeout" if "timeout" in type(exc).__name__.lower() else "unavailable"
            logger.warning("Appel Gemini échoué : %s", type(exc).__name__)
            raise LLMError(kind, type(exc).__name__) from None

        text = (response.text or "").strip()
        if not text:
            raise LLMError("blocked", "réponse vide ou filtrée")
        usage = response.usage_metadata
        return LLMResult(
            text=text,
            input_tokens=usage.prompt_token_count if usage else None,
            output_tokens=usage.candidates_token_count if usage else None,
        )
