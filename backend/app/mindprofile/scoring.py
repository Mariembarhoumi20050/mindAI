"""Calcul des indicateurs MindProfile (D-009 : uniquement en Python, jamais par le LLM).

Règle de calcul, version SCORING_VERSION :
1. Chaque réponse vaut de `scale_min` à `scale_max` (0 à 4 : Jamais … Très souvent).
2. Une question inversée (`reverse_scored`) est retournée : valeur = scale_min + scale_max - réponse.
3. Score de la dimension = moyenne des valeurs, ramenée sur 0-100, arrondie à l'entier.
4. Niveau : 0-33 « Faible », 34-66 « Modéré », 67-100 « Élevé ».

Lecture : pour le stress et la procrastination, un niveau élevé signale une difficulté ;
pour la motivation et l'organisation, un niveau élevé signale une ressource.

Les seuils sont ceux des questionnaires d'EXEMPLE. Avec des instruments validés,
il faudra appliquer leurs propres règles et normes, puis changer de version.
"""

from dataclasses import dataclass

SCORING_VERSION = "1.0-exemple"

LEVEL_LOW = "Faible"
LEVEL_MID = "Modéré"
LEVEL_HIGH = "Élevé"

# Dimensions où un score élevé signale une difficulté (sinon : une ressource)
DIFFICULTY_DIMENSIONS = frozenset({"stress", "procrastination"})


@dataclass(frozen=True)
class Item:
    value: int
    reverse: bool


@dataclass(frozen=True)
class DimensionScore:
    score: int
    level: str


def level_for(score: float) -> str:
    if score < 34:
        return LEVEL_LOW
    if score < 67:
        return LEVEL_MID
    return LEVEL_HIGH


def score_dimension(items: list[Item], scale_min: int, scale_max: int) -> DimensionScore:
    if not items:
        raise ValueError("aucune réponse pour cette dimension")
    span = scale_max - scale_min
    if span <= 0:
        raise ValueError("échelle invalide")
    total = 0
    for item in items:
        if not scale_min <= item.value <= scale_max:
            raise ValueError(f"réponse hors échelle : {item.value}")
        total += (scale_min + scale_max - item.value) if item.reverse else item.value
    mean = total / len(items)
    score = round((mean - scale_min) / span * 100)
    return DimensionScore(score=score, level=level_for(score))


def needs_support(dimension: str, level: str) -> int:
    """Priorité d'accompagnement : 2 = forte, 1 = moyenne, 0 = aucune."""
    if dimension in DIFFICULTY_DIMENSIONS:
        return {LEVEL_HIGH: 2, LEVEL_MID: 1}.get(level, 0)
    return {LEVEL_LOW: 2, LEVEL_MID: 1}.get(level, 0)
