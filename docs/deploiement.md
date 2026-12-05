# MindAI — Guide de déploiement

Ce guide décrit une mise en production sur un serveur de l'établissement (exemple : Linux Ubuntu,
Nginx, PostgreSQL). Rien n'est déployé automatiquement : chaque étape est à faire par l'équipe technique.

> **Avant d'accueillir de vrais étudiants**, la liste « Prérequis non techniques » en fin de document doit être
> entièrement cochée. En particulier : aucune conversation réelle tant que le fournisseur LLM n'offre pas des
> conditions de confidentialité adaptées (D-007).

## 1. Architecture

```
Navigateur ──HTTPS──> Nginx ──┬── /            fichiers statiques du frontend (frontend/dist)
                              └── /api/        proxy vers Uvicorn (127.0.0.1:8000) ──> PostgreSQL
```

Frontend et API partagent la même origine : le cookie de session (`httpOnly`, `Secure`, `SameSite=Lax`)
fonctionne sans configuration CORS particulière (D-024).

## 2. Base de données

```bash
sudo -u postgres createuser --pwprompt mindai
sudo -u postgres createdb --owner mindai mindai
```

Le mot de passe est saisi au clavier et reporté uniquement dans le `.env` du serveur.

## 3. Backend

```bash
cd /opt/mindai/backend
python3 -m venv .venv
.venv/bin/pip install .
cp .env.example .env && chmod 600 .env   # puis remplir (section 4)
.venv/bin/alembic upgrade head           # crée les tables
.venv/bin/python -m app.seed             # questionnaires et catalogue de conseils
.venv/bin/python -m app.create_admin responsable@univ.tn Prénom
```

Service systemd (`/etc/systemd/system/mindai.service`) :

```ini
[Unit]
Description=MindAI API
After=network.target postgresql.service

[Service]
User=mindai
WorkingDirectory=/opt/mindai/backend
ExecStart=/opt/mindai/backend/.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --proxy-headers --forwarded-allow-ips=127.0.0.1
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

`--proxy-headers` est indispensable : sans lui, la limitation des requêtes verrait toutes les connexions
comme venant de Nginx et bloquerait tout le monde en même temps.
Un seul processus Uvicorn : la limitation par minute est gardée en mémoire (voir « Limites connues »).

## 4. Configuration de production (`backend/.env`)

| Variable | Valeur en production |
|---|---|
| `ENVIRONMENT` | `production` (désactive `/api/docs` et active les contrôles ci-dessous) |
| `DATABASE_URL` | `postgresql+psycopg://mindai:<mot-de-passe>@localhost:5432/mindai` |
| `JWT_SECRET` | 48 caractères aléatoires : `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `COOKIE_SECURE` | `true` |
| `CORS_ORIGINS` | l'adresse publique, ex. `https://mindai.univ.tn` |
| `LLM_PROVIDER` | `gemini` (ou autre fournisseur validé) |
| `GEMINI_API_KEY` | la clé du compte de l'établissement |

Hors développement, l'API **refuse de démarrer** si `COOKIE_SECURE` n'est pas `true`, si `JWT_SECRET` fait moins de
32 caractères, si `CORS_ORIGINS` contient `localhost` ou si `LLM_PROVIDER=fake` (D-033).
`MIN_GROUP_SIZE` ne peut pas descendre sous 10.

## 5. Frontend

```bash
cd /opt/mindai/frontend
npm ci
npm run build        # produit frontend/dist
```

Aucun secret n'est présent dans le frontend : il n'appelle que `/api`.

## 6. Nginx

```nginx
server {
    listen 443 ssl http2;
    server_name mindai.univ.tn;
    ssl_certificate     /etc/letsencrypt/live/mindai.univ.tn/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/mindai.univ.tn/privkey.pem;

    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header Content-Security-Policy "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'" always;
    add_header X-Content-Type-Options nosniff always;
    add_header Referrer-Policy no-referrer always;
    add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;

    root /opt/mindai/frontend/dist;
    location / { try_files $uri /index.html; }

    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        client_max_body_size 64k;
    }
}
server { listen 80; server_name mindai.univ.tn; return 301 https://$host$request_uri; }
```

`style-src 'unsafe-inline'` est nécessaire pour les graphiques (Recharts pose des styles en ligne).

## 7. Sauvegardes

```bash
# tous les jours à 2 h, conservées 14 jours (crontab de l'utilisateur postgres)
0 2 * * * pg_dump -Fc mindai > /var/backups/mindai/mindai-$(date +\%F).dump && find /var/backups/mindai -name '*.dump' -mtime +14 -delete
```

Les sauvegardes contiennent des données sensibles : dossier lisible par le seul compte `postgres`, disque chiffré.
Tester la restauration (`pg_restore --clean -d mindai_test fichier.dump`) avant l'ouverture, puis chaque trimestre.
Une donnée supprimée à la demande d'un étudiant disparaît des sauvegardes au plus tard après 14 jours.

## 8. Conservation des données

```bash
.venv/bin/python -m app.retention           # simulation : affiche uniquement des nombres
.venv/bin/python -m app.retention --apply   # suppression réelle, après la sauvegarde du jour
```

Durées par défaut (à valider, D-034) : conversations inactives 180 jours, évaluations abandonnées 30 jours,
comptes sans connexion 730 jours, participants anonymes 5 ans. Une fois validées, planifier `--apply`
chaque semaine (cron, après la sauvegarde).

## 9. Mises à jour

```bash
git pull
.venv/bin/pip install .
.venv/bin/alembic upgrade head      # toujours après une sauvegarde
npm ci && npm run build
sudo systemctl restart mindai
```

Avant chaque mise à jour : `pytest` (et `MINDAI_TEST_ON_POSTGRES=1 pytest` pour tester sur PostgreSQL),
`npm test`, `npm audit`.

## 10. Limites connues

- Limitation des requêtes en mémoire : un seul processus Uvicorn. Pour plusieurs processus, utiliser Redis
  (`slowapi` le permet).
- La déconnexion efface le cookie mais le jeton reste valable jusqu'à son expiration (12 h par défaut,
  `JWT_EXPIRE_MINUTES`). Un compte supprimé ou désactivé est en revanche refusé immédiatement.
- L'inscription indique si une adresse e-mail est déjà utilisée (limitée à 10 tentatives par minute).
- MindAnalytics agrège en mémoire : adapté à quelques milliers d'évaluations.

## Prérequis non techniques avant l'ouverture

- [ ] Questionnaires validés, droits d'utilisation obtenus, règle de calcul officielle (remplace D-025)
- [ ] Mots-clés de détresse et message d'aide relus par un professionnel de santé
- [ ] Contacts d'aide vérifiés (cellule d'écoute, médecine universitaire, urgences)
- [ ] Obligations INPDP (loi organique 2004-63) confirmées par l'établissement ; déclaration faite
- [ ] Fournisseur LLM avec des conditions de confidentialité adaptées aux données psychologiques (D-007)
- [ ] Durées de conservation validées (D-034) et mentionnées dans la politique de confidentialité
- [ ] Textes de consentement relus ; version mise à jour dans `CONSENT_*_VERSION` si modifiés
