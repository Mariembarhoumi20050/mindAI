from tests.conftest import PASSWORD, register


def test_register_creates_session_and_consents(client):
    r = register(client, email="  Amine@Test.TN ")
    assert r.status_code == 201
    body = r.json()
    assert body["email"] == "amine@test.tn"  # adresse normalisée
    assert body["role"] == "student"
    assert "password" not in str(body) and "hash" not in str(body)

    cookie = r.headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=lax" in cookie

    me = client.get("/api/v1/auth/me")
    assert me.status_code == 200 and me.json()["first_name"] == "Amine"

    consents = client.get("/api/v1/consents").json()
    assert consents["terms"] is True and consents["research"] is False


def test_register_requires_terms_consent(client):
    r = client.post(
        "/api/v1/auth/register",
        json={"first_name": "Amine", "email": "a@test.tn", "password": PASSWORD, "consent_terms": False},
    )
    assert r.status_code == 422


def test_register_rejects_duplicate_email(client):
    assert register(client).status_code == 201
    assert register(client, email="AMINE@test.tn").status_code == 409


def test_register_validates_password_length(client):
    r = client.post(
        "/api/v1/auth/register",
        json={"first_name": "Amine", "email": "a@test.tn", "password": "court", "consent_terms": True},
    )
    assert r.status_code == 422
    assert "court" not in r.text  # la valeur saisie n'est jamais renvoyée


def test_login_and_logout(client):
    register(client)
    client.post("/api/v1/auth/logout")
    assert client.get("/api/v1/auth/me").status_code == 401

    bad = client.post("/api/v1/auth/login", json={"email": "amine@test.tn", "password": "mauvais-mdp"})
    assert bad.status_code == 401
    unknown = client.post("/api/v1/auth/login", json={"email": "inconnu@test.tn", "password": PASSWORD})
    assert unknown.status_code == 401
    assert bad.json() == unknown.json()  # même message : pas d'énumération des comptes

    ok = client.post("/api/v1/auth/login", json={"email": "AMINE@test.tn", "password": PASSWORD})
    assert ok.status_code == 200
    assert client.get("/api/v1/auth/me").status_code == 200


def test_tampered_cookie_is_rejected(client):
    register(client)
    # On retire le vrai cookie : selon le client HTTP, un cookie ajouté sans domaine
    # coexiste avec celui posé par le serveur au lieu de le remplacer
    client.cookies.clear()
    client.cookies.set("mindai_session", "faux.jeton.signature")
    assert client.get("/api/v1/auth/me").status_code == 401
