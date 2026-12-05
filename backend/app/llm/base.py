"""Interface commune à tous les fournisseurs de LLM (D-002).

Le code métier ne connaît que `LLMProvider`, `ChatTurn`, `LLMResult` et `LLMError` :
changer de fournisseur ne demande qu'un changement de `LLM_PROVIDER` dans `.env`.
"""

from dataclasses import dataclass
from typing import Literal, Protocol

ErrorKind = Literal["quota", "timeout", "unavailable", "config", "blocked"]


@dataclass(frozen=True)
class ChatTurn:
    role: Literal["user", "assistant"]
    content: str


@dataclass(frozen=True)
class LLMResult:
    text: str
    input_tokens: int | None = None
    output_tokens: int | None = None


class LLMError(Exception):
    """Erreur normalisée. `kind` décide du message affiché à l'étudiant et de la relance.

    - quota : limite du fournisseur atteinte (429) → pas de relance
    - timeout / unavailable : panne passagère → une seule relance espacée
    - config : clé absente ou fournisseur inconnu → pas de relance
    - blocked : réponse bloquée par les filtres du fournisseur → pas de relance
    """

    def __init__(self, kind: ErrorKind, detail: str = "") -> None:
        super().__init__(f"{kind}: {detail}" if detail else kind)
        self.kind = kind
        self.detail = detail

    @property
    def retryable(self) -> bool:
        return self.kind in ("timeout", "unavailable")


class LLMProvider(Protocol):
    name: str

    def generate(self, turns: list[ChatTurn], system_prompt: str, max_output_tokens: int) -> LLMResult: ...
