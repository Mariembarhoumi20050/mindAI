# MindAI

Plateforme web d'accompagnement des étudiants face aux difficultés liées à la vie universitaire
(stress académique, procrastination, motivation, organisation).

Quatre modules : **MindBot** (assistant conversationnel), **MindProfile** (auto-évaluation),
**MindCoach** (recommandations), **MindAnalytics** (tableau de bord agrégé).

> MindAI ne pose aucun diagnostic et ne remplace pas un professionnel de santé.

## Suivi

- [PROJECT_STATUS.md](PROJECT_STATUS.md) — avancement par phase
- [DECISIONS.md](DECISIONS.md) — décisions techniques
- [docs/deploiement.md](docs/deploiement.md) — mise en production et prérequis avant l'ouverture

## Structure

```
backend/    API FastAPI (Phase 3)
frontend/   Application React (Phase 2)
docs/       Documentation et design
```

## Lancer l'application

Il faut deux terminaux : le backend (ci-dessous) puis le frontend.

```powershell
cd frontend
npm install
npm run dev
```

Puis ouvrir http://localhost:5173. Le frontend redirige `/api` vers le backend (port 8000).

- Espace étudiant : créer un compte depuis la page d'inscription (données fictives uniquement, D-007).
- Espace administrateur : créer un compte avec `app.create_admin` (voir plus bas).

Autres commandes : `npm test` (tests), `npm run typecheck` (types), `npm run build` (version de production).

## Lancer le backend

Première installation, depuis `backend` :

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -e ".[dev]"
Copy-Item .env.example .env   # puis remplir les valeurs CHANGER_MOI
powershell -ExecutionPolicy Bypass -File scripts\setup_database.ps1
```

Ensuite :

```powershell
.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

- Documentation interactive : http://localhost:8000/api/docs
- Tests : `.venv\Scripts\python.exe -m pytest` (SQLite) ; sur PostgreSQL, dans un schéma temporaire :
  `$env:MINDAI_TEST_ON_POSTGRES="1"` puis la même commande (D-035)
- Conservation des données : `.venv\Scripts\python.exe -m app.retention` (simulation, n'affiche que des nombres) ;
  `--apply` pour supprimer réellement (D-034)
- Créer un administrateur : `.venv\Scripts\python.exe -m app.create_admin admin@exemple.tn Prénom`
- Données fictives pour essayer MindAnalytics (développement uniquement) : définir `$env:MINDAI_DEMO_ADMIN_PASSWORD`
  (12 caractères minimum), puis `.venv\Scripts\python.exe -m app.demo_analytics --add` ; les retirer avec `--remove`.

Schéma de la base : [docs/database.md](docs/database.md).

## MindBot et Gemini

Par défaut, `LLM_PROVIDER=fake` : MindBot répond avec des textes fictifs, sans réseau.
Écrire `#quota`, `#timeout` ou `#panne` dans un message simule une erreur du fournisseur.

Pour utiliser Gemini, dans `backend/.env` :

```
LLM_PROVIDER=gemini
GEMINI_API_KEY=ta-cle
```

puis redémarrer le backend. La clé reste côté serveur : elle n'est jamais envoyée au navigateur.
Tant que l'offre Gemini est gratuite, n'utiliser que des conversations fictives (D-007).
