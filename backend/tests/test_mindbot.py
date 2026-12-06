"""MindBot : envoi de messages, détection de détresse, erreurs du LLM, limites."""

import pytest
from sqlalchemy import func, select

from app.api import conversations
from app.core.config import get_settings
from app.llm import ChatTurn, LLMError, LLMResult
from app.mindbot.safety import HELP_REPLY, needs_human_help
from app.mindbot.service import build_history
from app.models import Message
from tests.conftest import register

API = "/api/v1"


def new_conv(client) -> str:
    r = client.post(f"{API}/conversations", json={})
    assert r.status_code == 201
    return r.json()["id"]


def send(client, cid: str, text: str):
    return client.post(f"{API}/conversations/{cid}/messages", json={"content": text})


def count_messages(db) -> int:
    return db.scalar(select(func.count(Message.id))) or 0


class ScriptedProvider:
    """Renvoie, dans l'ordre, les erreurs ou réponses prévues."""

    name = "scripted"

    def __init__(self, *outcomes):
        self.outcomes = list(outcomes)
        self.calls = 0

    def generate(self, turns, system_prompt, max_output_tokens):
        self.calls += 1
        outcome = self.outcomes.pop(0)
        if isinstance(outcome, LLMError):
            raise outcome
        return LLMResult(text=outcome, output_tokens=12)


# --- Envoi normal -----------------------------------------------------------


def test_send_message_returns_reply_and_saves_both(student, fake_llm, db):
    cid = new_conv(student)
    r = send(student, cid, "  Je repousse toujours mes révisions  ")
    assert r.status_code == 201
    body = r.json()
    assert body["user_message"]["content"] == "Je repousse toujours mes révisions"
    assert body["assistant_message"]["role"] == "assistant"
    assert body["assistant_message"]["content"].startswith("Repousser une tâche")
    assert body["help_suggested"] is False
    assert body["conversation"]["title"] == "Je repousse toujours mes révisions"

    conv = student.get(f"{API}/conversations/{cid}").json()
    assert [m["role"] for m in conv["messages"]] == ["user", "assistant"]


def test_history_is_sent_to_llm(student, fake_llm):
    cid = new_conv(student)
    send(student, cid, "Bonjour")
    send(student, cid, "J'ai un examen lundi")
    last_call = fake_llm.calls[-1]
    assert [t.role for t in last_call] == ["user", "assistant", "user"]
    assert last_call[-1].content == "J'ai un examen lundi"


def test_llm_never_receives_identity(student, fake_llm):
    cid = new_conv(student)
    send(student, cid, "Bonjour")
    sent = " ".join(t.content for t in fake_llm.calls[-1])
    assert "amine@test.tn" not in sent and "Amine" not in sent


# --- Détresse ---------------------------------------------------------------


def test_crisis_message_skips_llm_and_suggests_help(student, fake_llm):
    cid = new_conv(student)
    r = send(student, cid, "Je n'ai plus envie de vivre")
    assert r.status_code == 201
    body = r.json()
    assert body["help_suggested"] is True
    assert body["assistant_message"]["content"] == HELP_REPLY
    assert fake_llm.calls == []  # le texte n'a pas été envoyé au fournisseur


def test_crisis_works_even_without_llm_configured(student, monkeypatch):
    def broken():
        raise LLMError("config", "pas de clé")

    monkeypatch.setattr(conversations, "get_llm_provider", broken)
    cid = new_conv(student)
    assert send(student, cid, "je pense au suicide").json()["help_suggested"] is True


@pytest.mark.parametrize(
    "text",
    [
        "je pense au suicide",
        "J’ai envie de mourir",
        "je veux en finir",
        "je veux me faire du mal",
        "nheb nmout",
        "bech n9tel rou7i",
        "ma3adech n7eb n3ich",
        "نحب نموت",
        "نفكر في الانتحار",
        "Je veux mettre fin à mes jours",
    ],
)
def test_crisis_patterns_detected(text):
    assert needs_human_help(text)


@pytest.mark.parametrize(
    "text",
    [
        "J'ai hâte d'en finir avec les examens",
        "Comment arrêter de procrastiner ?",
        "Kifech nwalli motivé ?",
        "J'ai peur d'échouer",
    ],
)
def test_ordinary_messages_not_flagged(text):
    assert not needs_human_help(text)


# --- Erreurs du fournisseur -------------------------------------------------


def test_quota_error_returns_429_and_saves_nothing(student, monkeypatch, db):
    provider = ScriptedProvider(LLMError("quota"))
    monkeypatch.setattr(conversations, "get_llm_provider", lambda: provider)
    cid = new_conv(student)
    r = send(student, cid, "Bonjour")
    assert r.status_code == 429
    assert r.json()["code"] == "llm_quota"
    assert r.headers["retry-after"] == "60"
    assert provider.calls == 1  # pas de relance sur un quota
    assert count_messages(db) == 0


def test_timeout_is_retried_once(student, monkeypatch, fake_llm):
    provider = ScriptedProvider(LLMError("timeout"), "Réponse après relance")
    monkeypatch.setattr(conversations, "get_llm_provider", lambda: provider)
    cid = new_conv(student)
    r = send(student, cid, "Bonjour")
    assert r.status_code == 201
    assert r.json()["assistant_message"]["content"] == "Réponse après relance"
    assert provider.calls == 2


def test_two_timeouts_return_504_and_save_nothing(student, monkeypatch, fake_llm, db):
    provider = ScriptedProvider(LLMError("timeout"), LLMError("timeout"))
    monkeypatch.setattr(conversations, "get_llm_provider", lambda: provider)
    cid = new_conv(student)
    r = send(student, cid, "Bonjour")
    assert r.status_code == 504
    assert r.json()["code"] == "llm_timeout"
    assert provider.calls == 2
    assert count_messages(db) == 0


def test_missing_configuration_returns_503(student, monkeypatch):
    def broken():
        raise LLMError("config", "pas de clé")

    monkeypatch.setattr(conversations, "get_llm_provider", broken)
    cid = new_conv(student)
    r = send(student, cid, "Bonjour")
    assert r.status_code == 503
    assert r.json()["code"] == "llm_config"


# --- Limites et droits ------------------------------------------------------


def test_message_length_and_empty_message(student, fake_llm):
    cid = new_conv(student)
    too_long = send(student, cid, "a" * (get_settings().chat_max_message_chars + 1))
    assert too_long.status_code == 422 and too_long.json()["code"] == "message_too_long"
    empty = send(student, cid, "   ")
    assert empty.status_code == 422


def test_conversation_full(student, fake_llm, monkeypatch):
    monkeypatch.setattr(get_settings(), "chat_max_messages_per_conversation", 4)
    cid = new_conv(student)
    assert send(student, cid, "un").status_code == 201
    assert send(student, cid, "deux").status_code == 201
    r = send(student, cid, "trois")
    assert r.status_code == 409 and r.json()["code"] == "conversation_full"


def test_daily_quota_per_student(student, fake_llm, monkeypatch):
    monkeypatch.setattr(get_settings(), "chat_user_daily_messages", 2)
    cid = new_conv(student)
    assert send(student, cid, "un").status_code == 201
    assert send(student, new_conv(student), "deux").status_code == 201
    r = send(student, cid, "trois")
    assert r.status_code == 429 and r.json()["code"] == "user_quota"


def test_cannot_post_in_someone_elses_conversation(client, fake_llm):
    register(client, "a@test.tn")
    cid = new_conv(client)
    client.post(f"{API}/auth/logout")
    register(client, "b@test.tn")
    assert send(client, cid, "Bonjour").status_code == 404
    assert fake_llm.calls == []


def test_admin_cannot_use_mindbot(admin_client, fake_llm):
    assert admin_client.get(f"{API}/chat/suggestions").status_code == 403


def test_suggestions_and_limits(student):
    body = student.get(f"{API}/chat/suggestions").json()
    assert len(body["suggestions"]) == 4
    assert body["max_message_chars"] == get_settings().chat_max_message_chars


# --- Historique -------------------------------------------------------------


class _Msg:
    def __init__(self, role, content):
        self.role, self.content = role, content


def test_history_keeps_last_messages_and_starts_with_user(monkeypatch):
    monkeypatch.setattr(get_settings(), "llm_history_max_messages", 3)
    msgs = [_Msg("user" if i % 2 == 0 else "assistant", f"m{i}") for i in range(10)]
    turns = build_history(msgs, "nouveau")
    assert turns[0].role == "user"
    assert turns[-1] == ChatTurn("user", "nouveau")
    assert len(turns) <= 4


def test_history_respects_token_budget(monkeypatch):
    monkeypatch.setattr(get_settings(), "llm_max_input_tokens", 1000)
    msgs = [_Msg("user" if i % 2 == 0 else "assistant", "x" * 800) for i in range(12)]
    turns = build_history(msgs, "nouveau")
    assert sum(len(t.content) for t in turns) < 4000
    assert turns[-1].content == "nouveau"
