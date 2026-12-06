# MindAI — Décisions techniques

Chaque décision indique sa date, son statut et sa justification.

## D-001 — Architecture en trois couches (validée 2026-12-05)
React (Vite, TypeScript, Tailwind) → un seul service FastAPI modulaire → PostgreSQL.
**Pourquoi :** simple, rapide à développer, facile à faire évoluer ; pas de microservices pour un MVP.

## D-002 — Couche d'abstraction LLM (validée 2026-12-05)
Interface `LLMProvider` ; Gemini est la première implémentation, Groq un squelette.
Fournisseur, modèle, timeout et limites de tokens configurés dans `.env`.
**Pourquoi :** la logique métier ne dépend jamais d'un fournisseur.

## D-003 — SDK `google-genai` (validée 2026-12-05)
**Pourquoi :** SDK Python officiel actuel ; `google-generativeai` n'est plus maintenu.

## D-004 — Séparation identité / analyse (validée 2026-12-05)
`users` contient l'identité ; les données psychologiques pointent vers `participants` (pseudonyme).
La suppression d'un compte efface l'identité et les conversations et coupe le lien avec les données d'analyse.
Tables ajoutées : `participants`, `assessments`, `student_goals`, `user_recommendations`.
**Pourquoi :** droit à l'effacement, anonymisation, pas de redondance.

## D-005 — Dépendances supplémentaires (validée 2026-12-05)
`argon2-cffi`, `pyjwt`, `slowapi`, React Router, TanStack Query, Vitest + React Testing Library.

## D-006 — PostgreSQL natif, sans Docker (validée 2026-12-05)
PostgreSQL 17 déjà installé et actif sur la machine.
**Pourquoi :** Docker Desktop consomme 2 à 4 Go de RAM.

## D-007 — Données fictives uniquement tant que Gemini est en offre gratuite (validée 2026-12-05)
**Pourquoi :** en offre gratuite, Google peut utiliser les contenus pour améliorer ses produits et les faire relire par des humains.
Toute utilisation avec de vrais étudiants nécessite une nouvelle décision de la responsable.

## D-008 — Seuil minimal de groupe : 10 personnes (validée 2026-12-05)
Aucun indicateur du dashboard n'est affiché pour un groupe de moins de 10 participants.

## D-009 — Scores et recommandations calculés en Python (validée 2026-12-05)
Le LLM ne calcule aucun score et ne choisit aucune recommandation ; il peut seulement reformuler.

## D-010 — Emplacement du projet (validée 2026-12-05)
`Downloads\mindai`, dépôt Git indépendant (branche `main`).

## D-011 — Direction artistique « Bleu de Sidi Bou Saïd » (validée 2026-12-05)
Palette bleu `#1f5fae` / menthe `#2f9e7a` / bougainvillier `#d6336c`, police Manrope + Noto Sans Arabic,
tutoiement, lien « ressources d'aide » permanent, barre latérale sur ordinateur et onglets sur mobile.
Référence : `docs/design/direction-artistique.html`.

## D-012 — Polices hébergées localement (à valider, 2026-12-05)
Manrope et Noto Sans Arabic sont installées via `@fontsource` au lieu de Google Fonts.
**Pourquoi :** aucune requête vers Google à l'ouverture de l'application, donc pas de fuite d'adresse IP des étudiants.

## D-013 — Graphiques chargés à la demande (à valider, 2026-12-05)
Les pages Résultats et MindAnalytics sont chargées séparément (`React.lazy`).
**Pourquoi :** le premier chargement passe de 866 Ko à 348 Ko.

## D-014 — Pas de TanStack Query en Phase 2 (à valider, 2026-12-05)
Validée en D-005 mais non installée tant qu'il n'y a pas d'API : elle sera ajoutée en Phase 3.

## D-015 — Suppression de compte selon le consentement recherche (à valider, 2026-12-05)
Sans consentement « recherche » : toutes les données sont effacées, y compris les résultats.
Avec consentement : les résultats restent pour les statistiques, rattachés à un participant anonyme.
Dans tous les cas, les conversations et les objectifs (texte libre) sont effacés.
**Pourquoi :** plus protecteur que D-004 seule, qui conservait toujours les résultats.

## D-016 — Session par cookie httpOnly (à valider, 2026-12-05)
JWT signé dans un cookie `httpOnly`, `SameSite=Lax`, `Secure` en production, durée 12 h.
L'API n'accepte que du JSON et CORS est limité à l'origine du frontend, ce qui bloque les requêtes forgées depuis un autre site.
**Pourquoi :** le jeton n'est jamais accessible au JavaScript (protection contre le vol par XSS).

## D-017 — Une passation couvre plusieurs questionnaires (à valider, 2026-12-05)
`assessments` n'a pas de `questionnaire_id` ; le lien passe par `responses` et `assessment_results`.
**Pourquoi :** le parcours MindProfile enchaîne les quatre dimensions en une seule fois.

## D-018 — Tests backend sur SQLite en mémoire (à valider, 2026-12-05)
Les tests Pytest utilisent SQLite (clés étrangères activées) : rapides et sans dépendance.
La migration est vérifiée séparément en SQL PostgreSQL (`alembic upgrade head --sql`).
**Limite résolue en Phase 7 :** la suite peut aussi tourner sur PostgreSQL (D-035).

## D-019 — Les administrateurs n'ont pas de participant (validée par conception, 2026-12-05)
Un compte admin est créé par `python -m app.create_admin` et n'a aucune donnée d'analyse.

## D-020 — Message de détresse : aucun appel au LLM (à valider, 2026-12-05)
La détection par mots-clés (français, Derja latine et arabe) s'exécute avant le LLM. Si elle se déclenche,
MindBot répond par un texte fixe (SAMU 190, Protection civile 198, page « Ressources d'aide ») et le message n'est pas envoyé au fournisseur.
**Pourquoi :** réponse sûre et prévisible, et aucune donnée de détresse envoyée à une offre gratuite.
**Limite :** liste de mots-clés à faire relire par un professionnel ; faux positifs acceptés.

## D-021 — Fournisseur fictif `fake` par défaut sans clé (à valider, 2026-12-05)
`LLM_PROVIDER=fake` renvoie des réponses préécrites, sans réseau (la mention « [Réponse fictive] » a été retirée à la demande de la cheffe de projet, 2026-12-06). Mots-clés `#quota`, `#timeout`, `#panne` pour tester les erreurs.
Pour Gemini : `LLM_PROVIDER=gemini` + `GEMINI_API_KEY` dans `backend/.env`. Le squelette Groq lève une erreur « non implémenté ».
**Pourquoi :** développement et tests sans clé ni quota ; aucune bascule automatique entre fournisseurs.

## D-022 — Échec du LLM : rien n'est enregistré (à valider, 2026-12-05)
Si le fournisseur échoue (quota, délai, panne), ni le message de l'étudiant ni une réponse ne sont enregistrés ;
l'interface lui rend son texte pour réessayer. Une seule relance automatique (1,5 s) sur délai dépassé ou panne, jamais sur quota.
**Pourquoi :** pas de doublons ni de conversation incohérente ; pas de surconsommation du quota.

## D-023 — Limites par étudiant (à valider, 2026-12-05)
1 000 caractères par message, 40 messages par conversation, 50 messages par 24 h, 10 envois par minute.
Historique envoyé : 12 derniers messages au plus, dans un budget de 4 000 tokens. Tout est réglable dans `.env`.
**Pourquoi :** protéger le quota gratuit partagé et limiter le volume de texte envoyé au fournisseur.

## D-024 — Proxy Vite vers l'API en développement (à valider, 2026-12-05)
Le frontend appelle `/api/...` ; Vite redirige vers `http://localhost:8000`. Frontend et API sont sur la même origine.
**Pourquoi :** le cookie de session fonctionne sans configuration CORS particulière.
D-014 reste valable : TanStack Query n'est toujours pas nécessaire (appels `fetch` simples dans `src/lib/api.ts`).

## D-025 — Calcul MindProfile d'exemple, version `1.0-exemple` (à valider, 2026-12-05)
Score d'une dimension = moyenne des réponses ramenée sur 0-100, questions inversées retournées.
Niveaux : < 34 « Faible », 34-66 « Modéré », ≥ 67 « Élevé ». Stress et procrastination sont des difficultés ;
motivation et organisation sont des ressources (un niveau faible demande du soutien). La version est enregistrée
avec chaque résultat. **À remplacer** par la règle officielle des questionnaires validés quand leurs licences seront obtenues.
**Pourquoi :** calcul simple, explicable et testé, sans prétendre à une valeur clinique.

## D-026 — Règles MindCoach version `1.0` (à valider, 2026-12-05)
Chaque conseil du catalogue porte une règle `{dimension, priorité minimale, poids, mots-clés}`.
Score = priorité du besoin × 10 + poids ; un mot-clé trouvé dans les objectifs donne un score de 5 et la raison
« En lien avec tes objectifs » (le texte des objectifs n'est jamais recopié). 6 conseils au maximum, 3 par dimension.
Un conseil noté « Pas pour moi » est exclu des calculs suivants.
**Pourquoi :** choix déterministe et vérifiable ; le LLM ne décide rien.

## D-027 — Cycle de vie des conseils (à valider, 2026-12-05)
La soumission d'une évaluation génère les conseils. Modifier ses objectifs les recalcule pour la même évaluation :
les conseils déjà notés sont conservés (avec leur avis, modifiable), les autres sont remplacés.
Supprimer l'historique d'évaluations supprime aussi les conseils et leurs avis ; les objectifs sont conservés.
**Pourquoi :** garder la trace des avis donnés et respecter le droit à l'effacement.

## D-028 — Pas encore de reformulation des conseils par le LLM (à valider, 2026-12-05)
Les conseils affichent le texte du catalogue. La reformulation par Gemini (prévue au cahier des charges) n'est pas
implémentée : elle n'ajoute rien tant que la clé n'est pas configurée, et elle sera proposée séparément.
**Pourquoi :** pas d'appel LLM sans nécessité ; aucune fonctionnalité ajoutée sans validation.

## D-029 — Population et règles d'anonymat de MindAnalytics (à valider, 2026-12-05)
Inclus : les étudiants dont le **dernier** consentement « recherche » est accordé, et les participants anonymes
(compte supprimé avec ce consentement). Retirer son consentement retire aussitôt la personne des statistiques.
Chaque participant compte une fois par groupe (sa dernière évaluation de la période).
Seuil de 10 (D-008) appliqué partout : population de la période, tranches de temps, conseils, part « utile »
(10 personnes ayant donné un avis), facultés. Facultés sous le seuil regroupées dans « Autres facultés » ; si ce
regroupement reste sous 10, le plus petit groupe visible y est ajouté (sinon une moyenne masquée se déduirait par
différence). Le seuil ne peut pas être réglé sous 10 dans `.env`.
Tables lues : participants (faculté), évaluations, résultats, conseils, avis, et `consent_records` (consentement seul).
Jamais lues : `users`, `conversations`, `messages`, `student_goals`, `responses`.
**Pourquoi :** respecter le consentement et empêcher la ré-identification, y compris par recoupement.

## D-030 — Pas de Pandas pour l'instant (à valider, 2026-12-05)
Les agrégats sont calculés en Python standard (`app/mindanalytics/aggregate.py`) et l'export CSV utilise le module `csv`.
Pandas (~50 Mo avec NumPy) n'apporte rien à ce volume. Power BI lit directement l'export CSV « long »
(`periode, section, libelle, indicateur, valeur, masque`), qui applique les mêmes masquages que l'écran.
**Pourquoi :** aucune dépendance lourde sans besoin réel ; Pandas pourra être ajouté pour des analyses plus poussées.

## D-031 — Définition des indicateurs (à valider, 2026-12-05)
Périodes glissantes de 30 jours (4 tranches), 90 jours (3) et 12 mois (12), comparées à la période précédente.
« Difficulté principale » : dimension qui demande le plus d'accompagnement selon les niveaux (stress ou procrastination
élevés, motivation ou organisation faibles), ou « aucune difficulté marquée ».
« Ont refait une évaluation » : part des participants ayant au moins 2 évaluations sur la période.
**Pourquoi :** indicateurs simples, explicables et calculés à partir des seules données consenties.

## D-032 — Données de démonstration (à valider, 2026-12-05)
`python -m app.demo_analytics --add | --remove` crée puis retire 60 participants anonymes fictifs (marqués `DEMO-MINDAI`)
et un admin de test, dont le mot de passe vient de la variable `MINDAI_DEMO_ADMIN_PASSWORD`. Refusé hors développement.
**Pourquoi :** vérifier MindAnalytics au-dessus du seuil sans aucune donnée réelle.

## D-033 — Garde-fous de production au démarrage (à valider, 2026-12-05)
Avec `ENVIRONMENT` différent de `development`, l'API refuse de démarrer si `COOKIE_SECURE` n'est pas `true`,
si `JWT_SECRET` fait moins de 32 caractères, si `CORS_ORIGINS` contient `localhost` ou si `LLM_PROVIDER=fake`.
`/api/docs` est désactivé. Tests : `tests/test_security.py` (configuration, 401 sur chaque route privée lue dans
OpenAPI, en-têtes, cookie). Déploiement décrit dans `docs/deploiement.md` (Nginx, HTTPS, CSP, sauvegardes).
**Pourquoi :** une erreur de configuration en production doit bloquer le démarrage, pas passer inaperçue.

## D-034 — Conservation des données (durées proposées, à valider, 2026-12-05)
Conversations sans activité : 180 jours ; évaluations jamais terminées : 30 jours ; comptes étudiants sans connexion :
730 jours (supprimés comme une suppression de compte, en respectant le consentement recherche) ; participants anonymes : 5 ans.
Les administrateurs ne sont jamais concernés. `python -m app.retention` est une **simulation** par défaut (n'affiche
que des nombres) ; `--apply` supprime réellement, à lancer après la sauvegarde. Durées réglables dans `.env` (`RETENTION_*`).
**Pourquoi :** minimisation des données (INPDP) sans suppression accidentelle. Durées à confirmer par l'établissement.

## D-035 — Tests sur PostgreSQL et verrou de passation (à valider, 2026-12-05)
`MINDAI_TEST_ON_POSTGRES=1 pytest` lance toute la suite sur la base du `.env`, dans un schéma temporaire
`pytest_xxxxxxxx` créé puis supprimé ; les tables réelles ne sont pas touchées. Résout la limite de D-018.
Le parcours de bout en bout a révélé que deux ouvertures simultanées d'évaluation créaient deux passations :
`open_or_create` verrouille désormais la ligne du participant (`SELECT … FOR UPDATE`), testé sur PostgreSQL.
**Pourquoi :** vérifier le comportement réel de PostgreSQL (verrous, types, contraintes) que SQLite ne reproduit pas.

## Environnement constaté (2026-12-05)
Python 3.14.8, Node 24.21.0, npm 12.2.0, Git 2.56, PostgreSQL 17 (service actif).
Point d'attention : Python 3.14 est très récent ; la compatibilité des dépendances sera vérifiée à l'installation (Phase 3).
`google-genai` 3.7 installe `httpx2` ; le client de test de Starlette l'utilise alors à la place de `httpx` (un test de cookie a été adapté).
