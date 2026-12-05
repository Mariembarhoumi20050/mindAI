"""Moteur de règles MindCoach (D-009 : le choix des conseils est fait en Python, jamais par le LLM).

Chaque conseil du catalogue porte une règle `trigger_rule` :
    {"dimension": "procrastination", "min_priority": 1, "weight": 3, "keywords": ["examen"]}

Règle, version RULES_VERSION :
1. Priorité d'une dimension (voir scoring.needs_support) : 2 forte, 1 moyenne, 0 aucune.
   Stress et procrastination : Élevé = 2, Modéré = 1. Motivation et organisation : Faible = 2, Modéré = 1.
2. Un conseil est retenu si la priorité de sa dimension atteint `min_priority`.
   Score de classement = priorité × 10 + `weight`.
3. Un conseil non retenu par les scores peut l'être si un mot-clé apparaît dans les objectifs
   déclarés (score 5). La raison enregistrée ne recopie jamais le texte des objectifs.
4. Les conseils jugés « Pas pour moi » par l'étudiant sont exclus.
5. On garde au plus MAX_TOTAL conseils, dont MAX_PER_DIMENSION par dimension, du score le plus haut au plus bas.
"""

import re
import unicodedata
from dataclasses import dataclass

from app.mindprofile.scoring import LEVEL_HIGH, LEVEL_LOW, LEVEL_MID, needs_support

RULES_VERSION = "1.0"
MAX_TOTAL = 6
MAX_PER_DIMENSION = 3

LABELS = {
    "stress": "Stress",
    "procrastination": "Procrastination",
    "motivation": "Motivation",
    "organisation": "Organisation",
}


@dataclass(frozen=True)
class CatalogueItem:
    code: str
    dimension: str
    rule: dict


@dataclass(frozen=True)
class Selection:
    code: str
    reason: str
    score: int


def _normalize(text: str) -> str:
    decomposed = unicodedata.normalize("NFKD", text.lower())
    return "".join(c for c in decomposed if not unicodedata.combining(c))


def reason_for(dimension: str, level: str) -> str:
    label = LABELS.get(dimension, dimension)
    if level == LEVEL_HIGH:
        return f"{label} élevé" if dimension == "stress" else f"{label} élevée"
    if level == LEVEL_MID:
        return f"{label} modéré" if dimension == "stress" else f"{label} modérée"
    if level == LEVEL_LOW:
        return f"{label} à renforcer"
    return label


def select_recommendations(
    catalogue: list[CatalogueItem],
    levels: dict[str, str],
    goals: list[str],
    excluded: set[str] | None = None,
) -> list[Selection]:
    excluded = excluded or set()
    goals_text = _normalize(" ".join(goals))
    candidates: list[tuple[int, int, Selection]] = []
    for order, item in enumerate(catalogue):
        if item.code in excluded:
            continue
        rule = item.rule or {}
        dim = rule.get("dimension", item.dimension)
        level = levels.get(dim)
        priority = needs_support(dim, level) if level else 0
        if level and priority >= int(rule.get("min_priority", 1)) and priority > 0:
            score = priority * 10 + int(rule.get("weight", 0))
            candidates.append((score, order, Selection(item.code, reason_for(dim, level), score)))
            continue
        keywords = rule.get("keywords") or []
        if goals_text and any(re.search(rf"\b{re.escape(_normalize(k))}", goals_text) for k in keywords):
            candidates.append((5, order, Selection(item.code, "En lien avec tes objectifs", 5)))

    candidates.sort(key=lambda c: (-c[0], c[1]))
    per_dim: dict[str, int] = {}
    dims = {item.code: item.rule.get("dimension", item.dimension) for item in catalogue}
    chosen: list[Selection] = []
    for _, _, sel in candidates:
        d = dims[sel.code]
        if per_dim.get(d, 0) >= MAX_PER_DIMENSION:
            continue
        per_dim[d] = per_dim.get(d, 0) + 1
        chosen.append(sel)
        if len(chosen) >= MAX_TOTAL:
            break
    return chosen
