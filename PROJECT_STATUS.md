# MindAI — État du projet

_Dernière mise à jour : 2026-12-05_

## Phases

| Phase | Statut |
|---|---|
| 1. Analyse | ✅ Terminée et validée (2026-12-05) |
| 2. Design | ✅ Terminée et validée (2026-12-05) |
| 3. Backend | ✅ Terminée et validée (2026-12-05) |
| 4. MindBot | ✅ Terminée et validée (test réel Gemini en attente de la clé API) |
| 5. MindProfile et MindCoach | ✅ Terminée et validée (2026-12-05) |
| 6. MindAnalytics | ✅ Terminée et validée (2026-12-05) |
| 7. Finalisation | ✅ Terminée et validée (2026-12-05) |

## Phase 3 — Backend (validée)

- FastAPI, SQLAlchemy 2.1, Alembic, psycopg 3, Pydantic 2, Python 3.14 ; base PostgreSQL `mindai` créée, migration `0001`
- Authentification par cookie httpOnly, compte (profil, export, suppression), consentements, conversations, questionnaires

## Phase 7 — Finalisation (validée)

- [x] Garde-fous de production au démarrage (D-033) et tests de sécurité (401 sur chaque route privée, en-têtes, cookie)
- [x] Suite Pytest exécutable sur PostgreSQL dans un schéma temporaire (D-035)
- [x] Conservation des données : `python -m app.retention`, simulation par défaut (D-034)
- [x] Guide de déploiement `docs/deploiement.md` (Nginx, HTTPS, CSP, systemd, sauvegardes, prérequis non techniques)
- [x] Corrigé : deux ouvertures simultanées d'évaluation créaient deux passations (verrou de ligne)
- [x] Audit : `npm audit` 0 vulnérabilité, aucun secret dans `dist`, `alembic check` sans écart
- [x] Tests : 146 Pytest + 1 ignoré sur SQLite, 147 sur PostgreSQL, 26 Vitest ; typecheck et build OK
- [x] Parcours complet dans le navigateur (inscription, MindBot, évaluation, MindCoach, export, 403 admin, suppression du compte), puis base vidée

## Phase 6 — MindAnalytics (validée)

- [x] Agrégation anonyme en Python (`app/mindanalytics/aggregate.py`) : seuil de 10 partout, regroupement des petites facultés avec suppression secondaire (D-029)
- [x] Seuls les participants consentants (ou anonymisés) sont comptés ; retrait du consentement pris en compte immédiatement
- [x] API admin : `GET /admin/analytics?period=30j|90j|12m` et `GET /admin/analytics/export.csv` (format pour Power BI, D-030)
- [x] Page MindAnalytics branchée : chiffres clés, évolution, difficulté principale, scores moyens, conseils, facultés, export
- [x] Script de données fictives `app.demo_analytics` (D-032)
- [x] Tests : 105 Pytest et 26 Vitest passent ; vérifié dans le navigateur sur PostgreSQL avec 60 participants fictifs, puis base vidée
- [x] Corrigé au passage : l'encart d'aide MindBot pouvait disparaître après le premier message d'une conversation

## Phase 5 — MindProfile et MindCoach (validée)

- [x] Calcul des scores en Python (`app/mindprofile/scoring.py`, version `1.0-exemple`, D-025)
- [x] API : `POST /assessments`, `PUT /{id}/responses`, `POST /{id}/submit`, `GET /assessments`, `GET /{id}/results`, `DELETE /assessments`
- [x] Moteur de règles MindCoach (`app/mindcoach/rules.py`, D-026) et catalogue de 12 conseils (`seed.py`)
- [x] API : `GET/PUT /goals`, `GET /recommendations`, `POST /recommendations/generate`, `POST /recommendations/{id}/feedback`
- [x] Export des données : ajout des conseils et des avis
- [x] Frontend branché : questionnaire, résultats et évolution, MindProfile, MindCoach (avis, objectifs), tableau de bord, suppression de l'historique
- [x] Tests : 83 Pytest et 23 Vitest passent ; parcours complet vérifié dans le navigateur sur PostgreSQL, puis base vidée
- [ ] Questionnaires validés (licences) à la place des questions d'exemple
- [ ] Reformulation des conseils par le LLM (D-028)

## Phase 4 — MindBot (validée)

- [x] Couche LLM `LLMProvider` : Gemini (`google-genai`), fournisseur fictif `fake`, squelette Groq (D-002, D-021)
- [x] `POST /conversations/{id}/messages` et `GET /chat/suggestions`
- [x] Prompt système : pas de diagnostic, tutoiement, français ou Derja, pas de données identifiantes
- [x] Détection de détresse en Python avant le LLM, sans appel au modèle (D-020)
- [x] Erreurs : quota (429), délai (504), panne (503), configuration (503) ; une seule relance ; rien d'enregistré en cas d'échec (D-022)
- [x] Limites par étudiant : longueur, messages par conversation, par jour, par minute (D-023)
- [x] Frontend branché sur l'API : connexion, inscription, session, MindBot, profil, paramètres (export, suppressions, consentement, langue)
- [x] Tests : 62 Pytest et 13 Vitest passent ; parcours vérifié dans le navigateur avec le fournisseur fictif
- [ ] Test réel avec Gemini (quotas, qualité en Derja) : nécessite la clé API dans `backend/.env`

## Tâches restantes

- Ajouter la clé Gemini (`GEMINI_API_KEY`) et passer `LLM_PROVIDER=gemini`, puis tester les quotas réels et la Derja.
- Faire relire la liste de mots-clés de détresse et le texte de réponse par un professionnel.
- Vérifier les droits et versions françaises des questionnaires (Phase 5).
- Obtenir les contacts d'aide vérifiés (cellule d'écoute, médecine universitaire).
- Faire confirmer les obligations INPDP (loi organique 2004-63) par l'établissement.
- Valider les durées de conservation (D-034) et les inscrire dans la politique de confidentialité.
- Cocher la liste « Prérequis non techniques » de `docs/deploiement.md` avant tout vrai étudiant.

## Bugs connus et limites

- MindAnalytics agrège en mémoire : adapté à quelques milliers d'évaluations ; au-delà, passer les calculs en SQL.
- Les questions MindProfile sont des exemples non validés. Depuis le 2026-12-06, ce n'est plus signalé à l'écran (demande de la cheffe de projet) : à remplacer avant tout vrai étudiant.

## Thème « qui fait du bien » (2026-12-06)

- Palette chaude (sable, ciel, pêche) autour du bleu de Sidi Bou Saïd ; cartes arrondies avec ombres douces, boutons arrondis
- Illustrations originales en SVG : terrasse de Sidi Bou Saïd au lever du soleil, étudiante sereine (accueil, connexion, tableau de bord, MindBot)
- Carte « Une pause pour respirer » (4 s / 6 s) à la place de la carte de régularité fictive
- Mentions « à compléter », « exemple » et « [Réponse fictive] » retirées ; aucun contact d'aide inventé
- Après une suppression de compte avec consentement recherche, les conseils (et avis) restent rattachés au participant anonyme ; ils ne servent qu'aux agrégats. À confirmer ou supprimer (point à valider).
- La déconnexion ne révoque pas le jeton avant son expiration (12 h) ; l'inscription révèle si une adresse existe déjà.
- La limitation par minute est gardée en mémoire : elle repart à zéro au redémarrage du serveur (suffisant pour un seul serveur).
- Dans le terminal intégré de l'app, la saisie du mot de passe `postgres` n'arrive pas au script : lancer `setup_database.ps1` dans une fenêtre PowerShell normale.

## Décisions validées

Voir [DECISIONS.md](DECISIONS.md).
