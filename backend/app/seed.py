"""Données initiales : questionnaires d'EXEMPLE et catalogue MindCoach.

Les questionnaires d'exemple restent en place tant que la responsable n'a pas
choisi des instruments validés et vérifié leurs droits d'utilisation.

Usage : python -m app.seed
Idempotent : un questionnaire déjà présent (même code) n'est pas modifié.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Question, Questionnaire, Recommendation

EXAMPLE_SOURCE = "Exemple MindAI pour le développement — non validé scientifiquement, à remplacer par un instrument validé."
EXAMPLE_LICENSE = "Questions rédigées pour MindAI, sans restriction."

QUESTIONNAIRES = [
    {
        "code": "exemple-stress",
        "dimension": "stress",
        "title": "Stress académique",
        "description": "Pression ressentie face aux examens, aux notes et à la charge de travail.",
        "questions": [
            ("Au cours du dernier mois, je me suis senti·e dépassé·e par la quantité de travail à fournir.", False),
            ("Au cours du dernier mois, la pensée des examens m’a empêché·e de me concentrer.", False),
            ("Au cours du dernier mois, j’ai eu le sentiment de pouvoir faire face à mes obligations universitaires.", True),
        ],
    },
    {
        "code": "exemple-procrastination",
        "dimension": "procrastination",
        "title": "Procrastination",
        "description": "Tendance à repousser le travail malgré l’intention de le faire.",
        "questions": [
            ("Au cours du dernier mois, j’ai repoussé le début de mes révisions alors que j’avais le temps.", False),
            ("Au cours du dernier mois, j’ai fait autre chose au lieu de travailler sur ce qui était prévu.", False),
            ("Au cours du dernier mois, j’ai rendu un travail à la dernière minute.", False),
        ],
    },
    {
        "code": "exemple-motivation",
        "dimension": "motivation",
        "title": "Motivation",
        "description": "Envie et raisons de s’investir dans ses études.",
        "questions": [
            ("Au cours du dernier mois, j’ai trouvé du sens à ce que j’apprends.", False),
            ("Au cours du dernier mois, j’ai eu envie d’aller en cours.", False),
            ("Au cours du dernier mois, je me suis fixé des objectifs pour mes études.", False),
        ],
    },
    {
        "code": "exemple-organisation",
        "dimension": "organisation",
        "title": "Organisation et gestion du temps",
        "description": "Capacité à planifier, prioriser et tenir un rythme de travail.",
        "questions": [
            ("Au cours du dernier mois, j’ai planifié mes séances de travail à l’avance.", False),
            ("Au cours du dernier mois, j’ai su par quoi commencer quand j’avais plusieurs tâches.", False),
            ("Au cours du dernier mois, j’ai respecté le planning que je m’étais fixé.", False),
        ],
    },
]


# Catalogue MindCoach : techniques générales d'organisation et de bien-être étudiant,
# sans dimension médicale. `rule` est lue par app/mindcoach/rules.py.
RECOMMENDATIONS = [
    {
        "code": "pomodoro", "dimension": "procrastination", "duration_min": 25,
        "title": "Méthode Pomodoro",
        "summary": "25 minutes de travail concentré, 5 minutes de pause. Après 4 cycles, une pause longue.",
        "steps": ["Choisis une seule tâche", "Lance un minuteur de 25 minutes", "Pause de 5 minutes, loin de l'écran", "Note ce que tu as terminé"],
        "rule": {"dimension": "procrastination", "min_priority": 1, "weight": 3, "keywords": ["concentr", "repous"]},
    },
    {
        "code": "decouper-tache", "dimension": "procrastination", "duration_min": 15,
        "title": "Découper une grosse tâche",
        "summary": "Transforme « réviser le module » en actions de moins de 30 minutes, faciles à commencer.",
        "steps": ["Écris la tâche complète", "Divise-la en étapes de 30 minutes maximum", "Commence par la plus simple", "Coche chaque étape terminée"],
        "rule": {"dimension": "procrastination", "min_priority": 1, "weight": 2, "keywords": ["memoire", "projet", "rapport"]},
    },
    {
        "code": "reduire-distractions", "dimension": "procrastination", "duration_min": 5,
        "title": "Réduire les distractions",
        "summary": "Téléphone dans une autre pièce ou en mode concentration pendant chaque session.",
        "steps": ["Active le mode concentration", "Ferme les onglets inutiles", "Prépare eau et matériel avant de commencer"],
        "rule": {"dimension": "procrastination", "min_priority": 2, "weight": 1, "keywords": ["telephone", "reseaux"]},
    },
    {
        "code": "respiration-4-6", "dimension": "stress", "duration_min": 2,
        "title": "Respiration 4-6",
        "summary": "Inspire 4 secondes, expire 6 secondes, pendant 2 minutes, avant de commencer à réviser.",
        "steps": ["Assieds-toi confortablement", "Inspire par le nez pendant 4 secondes", "Expire lentement pendant 6 secondes", "Répète pendant 2 minutes"],
        "rule": {"dimension": "stress", "min_priority": 1, "weight": 3, "keywords": ["examen", "partiel", "stress"]},
    },
    {
        "code": "ecrire-inquietudes", "dimension": "stress", "duration_min": 10,
        "title": "Écrire ce qui t'inquiète",
        "summary": "Pose tes inquiétudes sur papier, puis associe à chacune une action concrète et réaliste.",
        "steps": ["Note tout ce qui t'inquiète, sans filtrer", "Entoure ce qui dépend de toi", "Écris une petite action pour chaque point entouré", "Range la feuille et passe à la première action"],
        "rule": {"dimension": "stress", "min_priority": 1, "weight": 2},
    },
    {
        "code": "sommeil-revisions", "dimension": "stress", "duration_min": 5,
        "title": "Protéger ton sommeil en période d'examens",
        "summary": "Un sommeil régulier aide la mémoire plus qu'une nuit blanche de révisions.",
        "steps": ["Fixe une heure de coucher pour la semaine", "Arrête les écrans 30 minutes avant", "Garde les révisions intenses pour la journée"],
        "rule": {"dimension": "stress", "min_priority": 2, "weight": 1, "keywords": ["sommeil", "fatigue", "dormir"]},
    },
    {
        "code": "relier-objectifs", "dimension": "motivation", "duration_min": 10,
        "title": "Relier tes cours à tes objectifs",
        "summary": "Retrouve pourquoi chaque matière compte pour toi, même un peu, pour lui redonner du sens.",
        "steps": ["Liste tes matières du semestre", "Pour chacune, écris à quoi elle peut te servir", "Relis cette liste avant de commencer à travailler"],
        "rule": {"dimension": "motivation", "min_priority": 1, "weight": 3, "keywords": ["motiv", "sens"]},
    },
    {
        "code": "petites-victoires", "dimension": "motivation", "duration_min": 5,
        "title": "Noter tes petites victoires",
        "summary": "Chaque soir, note trois choses que tu as faites, même petites. La motivation suit souvent l'action.",
        "steps": ["Garde un carnet ou une note sur ton téléphone", "Chaque soir, écris trois choses accomplies", "Relis la semaine le dimanche"],
        "rule": {"dimension": "motivation", "min_priority": 1, "weight": 2},
    },
    {
        "code": "etudier-a-plusieurs", "dimension": "motivation", "duration_min": 60,
        "title": "Réviser à plusieurs",
        "summary": "Une séance de travail avec un ou deux camarades rend le travail plus régulier et moins solitaire.",
        "steps": ["Propose un créneau fixe à un ou deux camarades", "Fixez un objectif précis pour la séance", "Expliquez-vous les notions à tour de rôle"],
        "rule": {"dimension": "motivation", "min_priority": 2, "weight": 1, "keywords": ["seul", "isole"]},
    },
    {
        "code": "planning-hebdo", "dimension": "organisation", "duration_min": 20,
        "title": "Planning hebdomadaire",
        "summary": "Bloque deux créneaux fixes de révision par jour et protège-les comme un cours.",
        "steps": ["Note tes cours et contraintes fixes", "Place 2 créneaux de révision par jour", "Prévois une demi-journée libre", "Ajuste le dimanche soir"],
        "rule": {"dimension": "organisation", "min_priority": 1, "weight": 3, "keywords": ["examen", "planning", "organis"]},
    },
    {
        "code": "matrice-priorites", "dimension": "organisation", "duration_min": 10,
        "title": "Trier par urgence et importance",
        "summary": "Classe tes tâches en quatre cases pour savoir par quoi commencer.",
        "steps": ["Liste toutes tes tâches", "Classe-les : urgent et important, important, urgent, ni l'un ni l'autre", "Commence par « urgent et important »", "Planifie les tâches « importantes »"],
        "rule": {"dimension": "organisation", "min_priority": 1, "weight": 2, "keywords": ["priorit"]},
    },
    {
        "code": "revue-dimanche", "dimension": "organisation", "duration_min": 15,
        "title": "Faire le point chaque dimanche",
        "summary": "Quinze minutes chaque semaine pour regarder ce qui a marché et préparer la suivante.",
        "steps": ["Relis ce que tu as fait cette semaine", "Note ce qui t'a ralenti·e", "Prépare les trois priorités de la semaine suivante"],
        "rule": {"dimension": "organisation", "min_priority": 2, "weight": 1},
    },
]


def seed_recommendations(db: Session) -> int:
    created = 0
    for item in RECOMMENDATIONS:
        if db.scalar(select(Recommendation.id).where(Recommendation.code == item["code"])):
            continue
        db.add(
            Recommendation(
                code=item["code"],
                title=item["title"],
                summary=item["summary"],
                steps=item["steps"],
                dimension=item["dimension"],
                duration_min=item["duration_min"],
                trigger_rule=item["rule"],
            )
        )
        created += 1
    db.commit()
    return created


def seed_questionnaires(db: Session) -> int:
    created = 0
    for item in QUESTIONNAIRES:
        if db.scalar(select(Questionnaire.id).where(Questionnaire.code == item["code"])):
            continue
        q = Questionnaire(
            code=item["code"],
            dimension=item["dimension"],
            title=item["title"],
            description=item["description"],
            version="0.1-exemple",
            source=EXAMPLE_SOURCE,
            license_note=EXAMPLE_LICENSE,
            scale_min=0,
            scale_max=4,
        )
        q.questions = [Question(position=i + 1, text=t, reverse_scored=rev) for i, (t, rev) in enumerate(item["questions"])]
        db.add(q)
        created += 1
    db.commit()
    return created


if __name__ == "__main__":
    from app.db.session import SessionLocal

    with SessionLocal() as session:
        n = seed_questionnaires(session)
        r = seed_recommendations(session)
    print(f"{n} questionnaire(s) d'exemple ajouté(s).")
    print(f"{r} conseil(s) MindCoach ajouté(s).")
