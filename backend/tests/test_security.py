"""Revue de sécurité (Phase 7) : configuration de production, routes protégées, en-têtes."""

import re
import uuid

import pytest
from pydantic import ValidationError

from app.core.config import Settings
from app.main import app

PROD_OK = dict(
    environment="production",
    jwt_secret="s" * 48,
    cookie_secure=True,
    cors_origins=["https://mindai.exemple.tn"],
    llm_provider="gemini",
)


def test_valid_production_config_is_accepted():
    assert Settings(**PROD_OK).environment == "production"


@pytest.mark.parametrize(
    ("override", "message"),
    [
        ({"cookie_secure": False}, "COOKIE_SECURE"),
        ({"jwt_secret": "court-mais-plus-de-16"}, "32 caractères"),
        ({"cors_origins": ["http://localhost:5173"]}, "localhost"),
        ({"llm_provider": "fake"}, "fake"),
    ],
)
def test_dangerous_production_config_is_refused(override, message):
    with pytest.raises(ValidationError, match=message):
        Settings(**{**PROD_OK, **override})


def test_development_config_stays_permissive():
    assert Settings(environment="development", jwt_secret="x" * 20, cookie_secure=False).cookie_secure is False


PUBLIC = {("POST", "/api/v1/auth/register"), ("POST", "/api/v1/auth/login"), ("POST", "/api/v1/auth/logout"), ("GET", "/api/v1/health")}


def _routes():
    # FastAPI 0.165 n'aplatit plus les routeurs inclus : on lit la liste dans le schéma OpenAPI
    for path, methods in app.openapi()["paths"].items():
        for method in methods:
            if path.startswith("/api/v1") and (method.upper(), path) not in PUBLIC:
                yield method.upper(), path


def test_route_list_is_not_empty():
    assert len(list(_routes())) >= 25


@pytest.mark.parametrize(("method", "path"), sorted(_routes()))
def test_every_private_route_requires_a_session(client, method, path):
    url = re.sub(r"\{[^}]+\}", str(uuid.uuid4()), path)
    r = client.request(method, url, json={})
    assert r.status_code == 401, f"{method} {path} répond {r.status_code} sans session"


def test_security_headers_present(client):
    r = client.get("/api/v1/health")
    assert r.headers["x-content-type-options"] == "nosniff"
    assert r.headers["x-frame-options"] == "DENY"
    assert r.headers["cache-control"] == "no-store"


def test_session_cookie_flags(client):
    from tests.conftest import register

    r = register(client)
    cookie = r.headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=lax" in cookie
