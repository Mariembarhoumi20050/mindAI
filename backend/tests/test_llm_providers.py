"""Adaptateur Gemini : traduction des erreurs du SDK, sans appel réseau."""

from types import SimpleNamespace

import pytest
from google.genai import errors

from app.llm import ChatTurn, LLMError
from app.llm.gemini import GeminiProvider
from app.llm.groq import GroqProvider


def make_provider(monkeypatch, behaviour):
    p = GeminiProvider(api_key="cle-de-test", model="gemini-test", timeout_s=5)
    monkeypatch.setattr(p._client.models, "generate_content", behaviour)
    return p


def test_missing_key_is_config_error():
    with pytest.raises(LLMError) as exc:
        GeminiProvider(api_key="", model="m", timeout_s=5)
    assert exc.value.kind == "config"


@pytest.mark.parametrize(
    ("code", "kind"),
    [(429, "quota"), (403, "config"), (404, "config"), (500, "unavailable"), (503, "unavailable")],
)
def test_api_errors_are_normalised(monkeypatch, code, kind):
    def fail(**_):
        raise errors.APIError(code, {"error": {"message": "x", "status": "S"}})

    p = make_provider(monkeypatch, fail)
    with pytest.raises(LLMError) as exc:
        p.generate([ChatTurn("user", "Bonjour")], "système", 100)
    assert exc.value.kind == kind


def test_network_timeout_is_timeout(monkeypatch):
    class ReadTimeout(Exception):
        pass

    def fail(**_):
        raise ReadTimeout()

    p = make_provider(monkeypatch, fail)
    with pytest.raises(LLMError) as exc:
        p.generate([ChatTurn("user", "Bonjour")], "système", 100)
    assert exc.value.kind == "timeout" and exc.value.retryable


def test_success_maps_roles_and_usage(monkeypatch):
    seen = {}

    def ok(**kwargs):
        seen.update(kwargs)
        usage = SimpleNamespace(prompt_token_count=40, candidates_token_count=12)
        return SimpleNamespace(text="  Salut !  ", usage_metadata=usage)

    p = make_provider(monkeypatch, ok)
    result = p.generate([ChatTurn("user", "a"), ChatTurn("assistant", "b"), ChatTurn("user", "c")], "système", 100)
    assert result.text == "Salut !" and result.output_tokens == 12
    assert [c.role for c in seen["contents"]] == ["user", "model", "user"]
    assert seen["config"].system_instruction == "système"
    assert seen["config"].max_output_tokens == 100


def test_empty_answer_is_blocked(monkeypatch):
    p = make_provider(monkeypatch, lambda **_: SimpleNamespace(text=None, usage_metadata=None))
    with pytest.raises(LLMError) as exc:
        p.generate([ChatTurn("user", "a")], "s", 10)
    assert exc.value.kind == "blocked"


def test_groq_skeleton_is_not_usable():
    with pytest.raises(LLMError) as exc:
        GroqProvider("", "m", 5).generate([ChatTurn("user", "a")], "s", 10)
    assert exc.value.kind == "config"
