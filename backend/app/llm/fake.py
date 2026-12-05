"""Fournisseur FICTIF, sans appel réseau (`LLM_PROVIDER=fake`).

Sert aux tests automatiques et au développement sans clé API.
Les mots-clés `#quota`, `#timeout` et `#panne` simulent les erreurs du fournisseur
pour vérifier leur affichage dans l'interface.
"""

from app.llm.base import ChatTurn, LLMError, LLMResult

_REPLIES = [
    (("procrastin", "repous", "commencer"), "Repousser une tâche arrive souvent quand elle paraît trop grosse. "
     "Choisis une seule tâche pour aujourd'hui et découpe-la en étapes de 25 minutes. Laquelle te bloque le plus ?"),
    (("stress", "examen", "angoiss"), "Ce que tu ressens est fréquent en période d'examens. Essaie deux minutes de "
     "respiration lente : inspire 4 secondes, expire 6 secondes. Tu veux qu'on prépare un plan de révision réaliste ?"),
    (("motiv",), "La motivation revient souvent après l'action plutôt qu'avant. Qu'est-ce qui t'a donné envie "
     "de choisir ta filière ?"),
    (("organis", "planning", "semaine"), "Commençons simple : note tes contraintes fixes, puis place deux créneaux "
     "de révision par jour. Combien de matières dois-tu réviser cette semaine ?"),
]
_FALLBACK = "Merci de partager ça avec moi. Peux-tu m'en dire un peu plus sur ce qui te pèse en ce moment ?"


class FakeProvider:
    name = "fake"

    def __init__(self) -> None:
        self.calls: list[list[ChatTurn]] = []

    def generate(self, turns: list[ChatTurn], system_prompt: str, max_output_tokens: int) -> LLMResult:
        self.calls.append(list(turns))
        last = turns[-1].content.lower() if turns else ""
        if "#quota" in last:
            raise LLMError("quota", "simulé")
        if "#timeout" in last:
            raise LLMError("timeout", "simulé")
        if "#panne" in last:
            raise LLMError("unavailable", "simulé")
        text = next((reply for keys, reply in _REPLIES if any(k in last for k in keys)), _FALLBACK)
        return LLMResult(text=f"[Réponse fictive] {text}", input_tokens=sum(len(t.content) // 4 for t in turns),
                         output_tokens=len(text) // 4)
