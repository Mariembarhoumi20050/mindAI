# Crée le rôle et la base PostgreSQL de MindAI, applique les migrations et
# ajoute les questionnaires d'exemple.
#
# À lancer UNE fois, depuis le dossier backend :
#   powershell -ExecutionPolicy Bypass -File scripts\setup_database.ps1
#
# Le mot de passe du superutilisateur « postgres » est demandé par le script
# (saisie masquée) : il est saisi par vous et n'est jamais enregistré.
# Le mot de passe du rôle « mindai » est lu depuis backend\.env.

$ErrorActionPreference = "Stop"
$backend = Split-Path -Parent $PSScriptRoot
$psql = "C:\Program Files\PostgreSQL\17\bin\psql.exe"
if (-not (Test-Path $psql)) { throw "psql introuvable : $psql" }

$envFile = Join-Path $backend ".env"
if (-not (Test-Path $envFile)) { throw "Fichier .env manquant : copiez .env.example en .env" }
$line = Get-Content $envFile | Where-Object { $_ -match '^DATABASE_URL=' } | Select-Object -First 1
if ($line -notmatch 'postgresql\+psycopg://([^:]+):([^@]+)@([^:/]+):?(\d*)/(\w+)') { throw "DATABASE_URL illisible dans .env" }
$dbUser, $dbPass, $dbHost, $dbName = $Matches[1], $Matches[2], $Matches[3], $Matches[5]
$dbPort = if ($Matches[4]) { $Matches[4] } else { "5432" }

Write-Host "1/3  Création du rôle '$dbUser' et de la base '$dbName' (mot de passe postgres demandé)..." -ForegroundColor Cyan
$sql = @"
DO `$`$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '$dbUser') THEN
    CREATE ROLE $dbUser LOGIN PASSWORD '$dbPass';
  ELSE
    ALTER ROLE $dbUser WITH LOGIN PASSWORD '$dbPass';
  END IF;
END
`$`$;
SELECT 'CREATE DATABASE $dbName OWNER $dbUser ENCODING ''UTF8'' TEMPLATE template0'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = '$dbName')\gexec
"@
# Le mot de passe est demandé par PowerShell (saisie masquée), transmis à psql
# par la variable PGPASSWORD le temps de la commande, puis effacé. Il n'est
# jamais écrit sur disque ni dans l'historique.
$secure = Read-Host "Mot de passe du superutilisateur postgres" -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
# [IO.Path]::GetTempFileName fonctionne dans Windows PowerShell 5.1 comme dans PowerShell 7
$tmp = [IO.Path]::GetTempFileName()
try {
  $env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
  [IO.File]::WriteAllText($tmp, $sql)
  & $psql -h $dbHost -p $dbPort -U postgres -d postgres -w -v ON_ERROR_STOP=1 -q -f $tmp
  if ($LASTEXITCODE -ne 0) { throw "Échec de la création du rôle ou de la base (mot de passe postgres incorrect ?)." }
} finally {
  Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  Remove-Item $tmp -ErrorAction SilentlyContinue
}

Push-Location $backend
try {
  Write-Host "2/3  Application des migrations Alembic..." -ForegroundColor Cyan
  & .venv\Scripts\alembic.exe upgrade head
  if ($LASTEXITCODE -ne 0) { throw "Échec des migrations." }

  Write-Host "3/3  Ajout des questionnaires d'exemple..." -ForegroundColor Cyan
  & .venv\Scripts\python.exe -m app.seed
  if ($LASTEXITCODE -ne 0) { throw "Échec de l'initialisation des données." }
} finally { Pop-Location }

Write-Host "Base MindAI prête." -ForegroundColor Green
