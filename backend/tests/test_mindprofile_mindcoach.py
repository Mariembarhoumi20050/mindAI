"""MindProfile (passation, calcul) et MindCoach (règles, objectifs, retours)."""

import pytest
from sqlalchemy import func, select

from app.mindcoach.rules import CatalogueItem, select_recommendations
from app.mindprofile.scoring import Item, level_for, needs_support, score_dimension
from app.models import AssessmentResult, Participant, UserRecommendation
from app.seed import seed_questionnaires, seed_recommendations
from tests.conftest import ON_POSTGRES, register

API = "/api/v1"


@pytest.fixture
def seeded(db):
    seed_questionnaires(db)
    seed_recommendations(db)
    return db


def start(client):
    r = client.post(f"{API}/assessments")
    assert r.status_code == 201
    return r.json()


def answer_all(client, started, value_for):
    """value_for(dimension, question) -> valeur 0..4"""
    responses = [
        {"question_id": q["id"], "value": value_for(qn["dimension"], q)}
        for qn in started["questionnaires"]
        for q in qn["questions"]
    ]
    r = client.put(f"{API}/assessments/{started['id']}/responses", json={"responses": responses})
    assert r.status_code == 204
    return responses


def complete(client, value_for):
    started = start(client)
    answer_all(client, started, value_for)
    r = client.post(f"{API}/assessments/{started['id']}/submit")
    assert r.status_code == 200, r.text
    return r.json()


@pytest.mark.skipif(not ON_POSTGRES, reason="verrou de ligne : PostgreSQL uniquement (MINDAI_TEST_ON_POSTGRES=1)")
def test_concurrent_starts_share_one_draft(engine):
    """Deux ouvertures simultanées (double clic, deux onglets) ne créent qu'une passation."""
    import threading

    from sqlalchemy.orm import sessionmaker

    from app.mindprofile.service import open_or_create

    factory = sessionmaker(bind=engine, expire_on_commit=False)
    with factory() as setup:
        p = Participant(user_id=None)
        setup.add(p)
        setup.commit()

    first, second = factory(), factory()
    try:
        a = open_or_create(first, first.get(Participant, p.id))  # verrou pris, pas encore validé
        result = {}
        t = threading.Thread(target=lambda: result.setdefault("b", open_or_create(second, second.get(Participant, p.id)).id))
        t.start()
        t.join(timeout=1)
        assert t.is_alive(), "la seconde requête doit attendre la fin de la première"
        first.commit()
        t.join(timeout=10)
        second.commit()
        assert result["b"] == a.id
    finally:
        first.close()
        second.close()


# --- Calcul (unitaire) ------------------------------------------------------


def test_score_mean_on_0_100_scale():
    assert score_dimension([Item(4, False), Item(4, False), Item(4, False)], 0, 4).score == 100
    assert score_dimension([Item(0, False), Item(2, False), Item(4, False)], 0, 4).score == 50
    assert score_dimension([Item(1, False), Item(1, False), Item(2, False)], 0, 4).score == 33


def test_reverse_scored_item_is_flipped():
    # 4 sur une question inversée compte comme 0
    assert score_dimension([Item(4, True)], 0, 4).score == 0
    assert score_dimension([Item(4, False), Item(0, True)], 0, 4).score == 100


def test_levels_thresholds():
    assert [level_for(s) for s in (0, 33, 34, 66, 67, 100)] == ["Faible", "Faible", "Modéré", "Modéré", "Élevé", "Élevé"]


def test_out_of_scale_value_rejected():
    with pytest.raises(ValueError):
        score_dimension([Item(5, False)], 0, 4)


def test_support_priority_depends_on_dimension_direction():
    assert needs_support("stress", "Élevé") == 2
    assert needs_support("stress", "Faible") == 0
    assert needs_support("motivation", "Faible") == 2
    assert needs_support("motivation", "Élevé") == 0


# --- Passation (API) --------------------------------------------------------


def test_full_assessment_flow(student, seeded):
    started = start(student)
    assert len(started["questionnaires"]) == 4
    assert all("reverse_scored" not in q for qn in started["questionnaires"] for q in qn["questions"])

    def high_stress(dim, q):
        # stress : 4 partout, y compris la question inversée → score 67 (2 items à 4, 1 inversé à 0)
        return 4 if dim in ("stress", "procrastination") else 0

    answer_all(student, started, high_stress)
    r = student.post(f"{API}/assessments/{started['id']}/submit")
    assert r.status_code == 200
    by_dim = {x["dimension"]: x for x in r.json()["results"]}
    assert by_dim["stress"] == {"dimension": "stress", "score": 67, "level": "Élevé"}
    assert by_dim["procrastination"]["score"] == 100
    assert by_dim["motivation"] == {"dimension": "motivation", "score": 0, "level": "Faible"}
    assert r.json()["scoring_version"] == "1.0-exemple"

    history = student.get(f"{API}/assessments").json()
    assert len(history) == 1
    assert student.get(f"{API}/assessments/{started['id']}/results").status_code == 200


def test_submit_requires_every_answer(student, seeded):
    started = start(student)
    first = started["questionnaires"][0]["questions"][0]["id"]
    student.put(f"{API}/assessments/{started['id']}/responses", json={"responses": [{"question_id": first, "value": 2}]})
    r = student.post(f"{API}/assessments/{started['id']}/submit")
    assert r.status_code == 422
    assert "11 question" in r.json()["detail"]


def test_out_of_scale_and_unknown_questions_rejected(student, seeded):
    started = start(student)
    qid = started["questionnaires"][0]["questions"][0]["id"]
    bad = student.put(f"{API}/assessments/{started['id']}/responses", json={"responses": [{"question_id": qid, "value": 7}]})
    assert bad.status_code == 422
    unknown = student.put(
        f"{API}/assessments/{started['id']}/responses",
        json={"responses": [{"question_id": "00000000-0000-0000-0000-000000000000", "value": 1}]},
    )
    assert unknown.status_code == 422


def test_cannot_submit_twice_and_draft_is_reused(student, seeded):
    first = start(student)
    assert start(student)["id"] == first["id"]  # passation en cours reprise
    answer_all(student, first, lambda d, q: 2)
    assert student.post(f"{API}/assessments/{first['id']}/submit").status_code == 200
    assert student.post(f"{API}/assessments/{first['id']}/submit").status_code == 409
    assert start(student)["id"] != first["id"]  # nouvelle passation ensuite


def test_assessments_are_private(client, seeded):
    register(client, "a@test.tn")
    result = complete(client, lambda d, q: 2)
    client.post(f"{API}/auth/logout")
    register(client, "b@test.tn")
    assert client.get(f"{API}/assessments/{result['id']}/results").status_code == 404
    assert client.get(f"{API}/assessments").json() == []


def test_admin_has_no_mindprofile(admin_client, seeded):
    assert admin_client.post(f"{API}/assessments").status_code == 403
    assert admin_client.get(f"{API}/recommendations").status_code == 403


def test_delete_history(student, seeded, db):
    complete(student, lambda d, q: 3)
    assert student.delete(f"{API}/assessments").status_code == 204
    assert student.get(f"{API}/assessments").json() == []
    assert student.get(f"{API}/recommendations").json() == []
    assert db.scalar(select(func.count(AssessmentResult.id))) == 0
    assert db.scalar(select(func.count(UserRecommendation.id))) == 0


# --- MindCoach --------------------------------------------------------------


def test_submit_assigns_recommendations_matching_scores(student, seeded):
    complete(student, lambda d, q: 4 if d == "procrastination" else (0 if d == "stress" and not q["position"] == 3 else 2))
    recos = student.get(f"{API}/recommendations").json()
    codes = [r["code"] for r in recos]
    assert codes[0] == "pomodoro"  # procrastination élevée : priorité la plus forte
    assert "reduire-distractions" in codes  # réservé aux niveaux élevés
    assert all(r["dimension"] != "stress" for r in recos)  # stress faible : aucun conseil stress
    assert recos[0]["reason"] == "Procrastination élevée"
    assert len(recos) <= 6


def test_no_recommendations_before_assessment(student, seeded):
    assert student.get(f"{API}/recommendations").json() == []
    assert student.post(f"{API}/recommendations/generate").status_code == 409


def test_feedback_and_exclusion_on_regeneration(student, seeded):
    complete(student, lambda d, q: 4 if d == "procrastination" else 2)
    recos = student.get(f"{API}/recommendations").json()
    pomodoro = next(r for r in recos if r["code"] == "pomodoro")
    other = next(r for r in recos if r["code"] != "pomodoro")

    assert student.post(f"{API}/recommendations/{pomodoro['id']}/feedback", json={"value": "not_useful"}).status_code == 204
    assert student.post(f"{API}/recommendations/{other['id']}/feedback", json={"value": "useful"}).status_code == 204

    # Nouvelle évaluation : le conseil rejeté n'est plus proposé
    complete(student, lambda d, q: 4 if d == "procrastination" else 2)
    codes = [r["code"] for r in student.get(f"{API}/recommendations").json()]
    assert "pomodoro" not in codes

    # Retirer un avis
    assert student.post(f"{API}/recommendations/{other['id']}/feedback", json={"value": None}).status_code == 204


def test_feedback_on_someone_elses_recommendation(client, seeded):
    register(client, "a@test.tn")
    complete(client, lambda d, q: 4)
    reco_id = client.get(f"{API}/recommendations").json()[0]["id"]
    client.post(f"{API}/auth/logout")
    register(client, "b@test.tn")
    assert client.post(f"{API}/recommendations/{reco_id}/feedback", json={"value": "useful"}).status_code == 404


def test_goals_crud_and_limits(student, seeded):
    r = student.put(f"{API}/goals", json={"goals": ["  Valider mes examens ", "valider mes examens", "Dormir plus"]})
    assert r.status_code == 200
    assert r.json()["goals"] == ["Valider mes examens", "Dormir plus"]
    assert student.get(f"{API}/goals").json()["goals"] == ["Valider mes examens", "Dormir plus"]
    assert student.put(f"{API}/goals", json={"goals": ["x"] * 6}).status_code == 422
    assert student.put(f"{API}/goals", json={"goals": ["a" * 121]}).status_code == 422


def test_goal_keywords_add_recommendation_without_copying_text(student, seeded, db):
    student.put(f"{API}/goals", json={"goals": ["Mieux dormir avant les partiels"]})
    # Aucun besoin selon les scores : seuls les mots-clés des objectifs comptent
    complete(student, lambda d, q: (0 if q["position"] != 3 else 4) if d in ("stress", "procrastination") else 4)
    recos = student.get(f"{API}/recommendations").json()
    codes = {r["code"] for r in recos}
    assert {"sommeil-revisions", "respiration-4-6"} <= codes
    assert all("dormir" not in r["reason"].lower() for r in recos)


def test_rules_engine_limits_per_dimension():
    catalogue = [CatalogueItem(f"p{i}", "procrastination", {"dimension": "procrastination", "min_priority": 1, "weight": i}) for i in range(5)]
    chosen = select_recommendations(catalogue, {"procrastination": "Élevé"}, [])
    assert [c.code for c in chosen] == ["p4", "p3", "p2"]


def test_account_deletion_without_research_consent_removes_coaching(student, seeded, db):
    complete(student, lambda d, q: 4)
    student.put(f"{API}/goals", json={"goals": ["Objectif fictif"]})
    assert student.delete(f"{API}/users/me").status_code == 204
    assert db.scalar(select(func.count(UserRecommendation.id))) == 0
    assert db.scalar(select(func.count(Participant.id))) == 0


def test_export_contains_assessments_goals_and_recommendations(student, seeded):
    complete(student, lambda d, q: 4)
    student.put(f"{API}/goals", json={"goals": ["Objectif fictif"]})
    data = student.get(f"{API}/users/me/export").json()
    assert len(data["evaluations"]) == 1
    assert data["objectifs"] == [{"type": "goal", "texte": "Objectif fictif"}]
    assert len(data["conseils"]) > 0
