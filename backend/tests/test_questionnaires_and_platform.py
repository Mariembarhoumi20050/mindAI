from app.core.rate_limit import limiter
from app.core.security import create_access_token, decode_access_token, hash_password, verify_password
from app.seed import seed_questionnaires
from tests.conftest import register


def test_questionnaires_list_and_detail(student, db):
    assert seed_questionnaires(db) == 4
    assert seed_questionnaires(db) == 0  # idempotent

    listed = student.get("/api/v1/questionnaires").json()
    assert {q["dimension"] for q in listed} == {"stress", "procrastination", "motivation", "organisation"}
    assert all(q["question_count"] == 3 for q in listed)

    detail = student.get("/api/v1/questionnaires/exemple-stress").json()
    assert [q["position"] for q in detail["questions"]] == [1, 2, 3]
    assert detail["scale_labels"][0] == "Jamais" and len(detail["scale_labels"]) == 5
    assert "exemple" in detail["source"].lower()
    assert "reverse_scored" not in detail["questions"][0]  # règle de calcul non exposée

    assert student.get("/api/v1/questionnaires/inconnu").status_code == 404


def test_questionnaires_require_authentication(client):
    assert client.get("/api/v1/questionnaires").status_code == 401


def test_password_hashing_and_tokens():
    h = hash_password("un-mot-de-passe")
    assert h.startswith("$argon2id$")
    assert verify_password(h, "un-mot-de-passe") and not verify_password(h, "autre")

    import uuid

    uid = uuid.uuid4()
    token = create_access_token(uid, "student")
    assert decode_access_token(token)["sub"] == str(uid)
    assert decode_access_token(token[:-2] + "xx") is None


def test_security_headers_and_health(client):
    r = client.get("/api/v1/health")
    assert r.status_code == 200 and r.json() == {"status": "ok"}
    assert r.headers["x-content-type-options"] == "nosniff"
    assert r.headers["x-frame-options"] == "DENY"


def test_login_is_rate_limited(client):
    register(client)
    limiter.enabled = True
    limiter.reset()
    codes = [
        client.post("/api/v1/auth/login", json={"email": "amine@test.tn", "password": "faux-mot-de-passe"}).status_code
        for _ in range(12)
    ]
    assert codes[:10] == [401] * 10
    assert codes[-1] == 429
