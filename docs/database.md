# MindAI — Schéma de la base de données

Migration : `backend/alembic/versions/20261205_0001_schema_initial.py`. Toutes les tables ont une clé primaire UUID (`id`)
et des dates `created_at` (et `updated_at` quand la ligne peut changer), en UTC.

## Principe : séparer l'identité de l'analyse

```
IDENTIFICATION                         ANALYSE (pseudonyme)
users ──1:1──> participants ──1:N──> assessments ──1:N──> responses
  │                │                     └──1:N──> assessment_results
  │                ├──1:N──> student_goals
  │                └──1:N──> user_recommendations ──1:1──> recommendation_feedback
  ├──1:N──> consent_records
  └──1:N──> conversations ──1:N──> messages        (PRIVÉ : jamais lu par MindAnalytics)

Référentiels : questionnaires ──1:N──> questions ; recommendations
```

MindAnalytics (`app/mindanalytics/`) lit uniquement la colonne de droite, plus `consent_records` pour savoir qui a
accepté l'usage statistique ; jamais `users`, `conversations`, `messages`, `student_goals` ni `responses`. Il ne renvoie
que des agrégats et n'affiche aucun groupe de moins de `MIN_GROUP_SIZE` (10) participants (D-029).

## Tables

| Table | Rôle | Clés étrangères (suppression) | Points clés |
|---|---|---|---|
| `users` | Identité : e-mail, mot de passe haché (Argon2id), prénom, rôle, langue | — | E-mail unique en minuscules. Rôle `student` ou `admin`. |
| `participants` | Pseudonyme d'analyse ; faculté et niveau facultatifs | `user_id` → users (**SET NULL**), unique | Sans nom ni e-mail. `user_id` à NULL = données anonymes. |
| `consent_records` | Journal des consentements (`terms`, `research`) avec version du texte | `user_id` → users (CASCADE) | Ajout seul, jamais de modification : l'historique est prouvable. |
| `conversations` | Fils de discussion MindBot | `user_id` → users (CASCADE) | Accessibles uniquement par leur propriétaire. |
| `messages` | Messages d'une conversation (`user` / `assistant`) | `conversation_id` → conversations (CASCADE) | `token_count` pour suivre la consommation LLM. |
| `questionnaires` | Instrument d'une dimension : source, licence, échelle, version | — | `source` et `license_note` obligatoires (vérification des droits). |
| `questions` | Items ordonnés d'un questionnaire | `questionnaire_id` → questionnaires (CASCADE) | `reverse_scored` : item inversé, jamais exposé par l'API. |
| `assessments` | Une passation (peut couvrir les 4 questionnaires) | `participant_id` → participants (CASCADE) | `completed_at` NULL tant que non soumise. |
| `responses` | Réponse à un item | `assessment_id` (CASCADE), `question_id` (RESTRICT) | Une seule réponse par item et par passation. |
| `assessment_results` | Score 0–100 et niveau d'une dimension | `assessment_id` (CASCADE), `questionnaire_id` (RESTRICT) | Calculé en Python ; `scoring_version` trace la règle utilisée. |
| `student_goals` | Objectifs et difficultés déclarés volontairement | `participant_id` → participants (CASCADE) | Texte libre : **toujours** supprimé avec le compte. |
| `recommendations` | Catalogue de conseils | — | `trigger_rule` documente la règle Python de sélection. |
| `user_recommendations` | Conseil attribué, avec la raison | `participant_id` (CASCADE), `recommendation_id` (RESTRICT), `assessment_id` (SET NULL) | |
| `recommendation_feedback` | Utile / pas utile | `user_recommendation_id` (CASCADE), unique | Un retour par conseil attribué. |

## Suppression des données

| Action | Effet |
|---|---|
| Supprimer une conversation | La conversation et ses messages sont effacés. |
| Supprimer toutes ses conversations | Idem pour toutes. |
| Supprimer son compte **sans** consentement recherche | Identité, consentements, conversations, objectifs, passations, résultats et recommandations effacés. |
| Supprimer son compte **avec** consentement recherche | Identité, consentements, conversations et objectifs effacés ; résultats et recommandations conservés, rattachés à un participant anonyme (`user_id` NULL). |

## Conservation

Politique de conservation à valider (Phase 7) : durée de conservation des conversations inactives et des participants anonymes.
