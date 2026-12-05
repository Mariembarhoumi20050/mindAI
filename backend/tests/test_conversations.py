import uuid

from tests.conftest import register


def test_conversation_crud(student):
    assert student.get("/api/v1/conversations").json() == []

    created = student.post("/api/v1/conversations", json={"title": "  Examen   de lundi "})
    assert created.status_code == 201
    conv = created.json()
    assert conv["title"] == "Examen de lundi" and conv["messages"] == []

    default = student.post("/api/v1/conversations", json={}).json()
    assert default["title"] == "Nouvelle conversation"

    listed = student.get("/api/v1/conversations").json()
    assert {c["id"] for c in listed} == {conv["id"], default["id"]}

    assert student.get(f"/api/v1/conversations/{conv['id']}").status_code == 200
    assert student.delete(f"/api/v1/conversations/{conv['id']}").status_code == 204
    assert student.get(f"/api/v1/conversations/{conv['id']}").status_code == 404

    assert student.delete("/api/v1/conversations").status_code == 204
    assert student.get("/api/v1/conversations").json() == []


def test_students_cannot_see_each_other_conversations(client):
    register(client, email="a@test.tn")
    conv_id = client.post("/api/v1/conversations", json={"title": "Privée"}).json()["id"]
    client.post("/api/v1/auth/logout")

    register(client, email="b@test.tn", first_name="Bilel")
    assert client.get(f"/api/v1/conversations/{conv_id}").status_code == 404
    assert client.delete(f"/api/v1/conversations/{conv_id}").status_code == 404
    assert client.get("/api/v1/conversations").json() == []


def test_admin_has_no_access_to_conversations(admin_client):
    assert admin_client.get("/api/v1/conversations").status_code == 403
    assert admin_client.get(f"/api/v1/conversations/{uuid.uuid4()}").status_code == 403


def test_conversations_require_authentication(client):
    assert client.get("/api/v1/conversations").status_code == 401


def test_title_length_is_limited(student):
    assert student.post("/api/v1/conversations", json={"title": "x" * 121}).status_code == 422
