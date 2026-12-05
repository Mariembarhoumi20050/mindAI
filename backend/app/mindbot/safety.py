"""Détection de détresse par mots-clés, exécutée en Python AVANT tout appel au LLM.

Si un message correspond, MindBot n'appelle pas le modèle : il répond par un texte
fixe qui oriente vers une aide humaine, et l'interface affiche les ressources d'aide.
La liste vise à rater le moins de cas possible (faux positifs acceptés) ; elle
doit être relue par un professionnel avant tout usage réel.
"""

import re
import unicodedata

# Formes normalisées : minuscules, sans accents. Français, Derja en lettres latines
# (chiffres 3, 7, 9 compris) et Derja / arabe en lettres arabes.
_PATTERNS = [
    r"suicid",
    r"\bme tuer\b",
    r"en finir avec (la vie|tout|moi)\b",
    r"(je veux|envie d') ?en finir(?! avec)",
    r"mettre fin a (ma vie|mes jours)",
    r"(envie|veux|voudrais|prefere(rais)?) (de )?mourir",
    r"plus (envie|la force) de vivre",
    r"\bme faire du mal\b",
    r"\bme blesser\b",
    r"scarifi",
    r"automutil",
    r"\bnmout\b",
    r"n(9|k|q)(a|e)?tel rou(7|h)i",
    r"ma(3|a)?adech n(7|h)(e|i)b n(3|a)ich",
    r"انتحار",
    r"ننتحر",
    r"نقتل روحي",
    r"نحب نموت",
    r"نموت روحي",
]
_REGEX = re.compile("|".join(_PATTERNS))


def _normalize(text: str) -> str:
    decomposed = unicodedata.normalize("NFKD", text.lower())
    # Retire les accents latins ; les lettres arabes ne sont pas des marques combinantes
    without_marks = "".join(c for c in decomposed if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", without_marks.replace("’", "'"))


def needs_human_help(text: str) -> bool:
    return bool(_REGEX.search(_normalize(text)))


# Numéros publics déjà affichés dans la page « Ressources d'aide ».
HELP_REPLY = (
    "Merci de m'avoir confié ça. Ce que tu traverses a l'air très lourd, et tu mérites d'être "
    "aidé·e par une personne, pas seulement par une application.\n\n"
    "• Si tu es en danger immédiat, appelle le SAMU au 190 ou la Protection civile au 198.\n"
    "• Parle dès que possible à quelqu'un de confiance : un proche, un ami, un enseignant.\n"
    "• Les contacts d'écoute sont dans la page « Ressources d'aide ».\n\n"
    "Je reste là si tu veux continuer à écrire."
)
