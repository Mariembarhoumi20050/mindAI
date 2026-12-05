"""Conservation des données : la simulation ne supprime rien, --apply ne supprime que ce qui est trop ancien."""

from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select

from app import retention
from app.models import Assessment, ConsentRecord, Conversation, Message, Participant, User

NOW = datetime(2026, 12, 5, 12, tzinfo=timezone.utc)


def ago(days: int) -> datetime:
    return (NOW - timedelta(days=days)).replace(tzinfo=None)


def make_user(db, *, days_since_login: int, role: str = "student", research: bool = False) -> User:
    user = User(
        email=f"{role}{days_since_login}{research}@fictif.tn", password_hash="x", first_name="Fictif", role=role,
        last_login_at=ago(days_since_login), created_at=ago(days_since_login + 1),
    )
    db.add(user)
    db.flush()
    db.add(ConsentRecord(user_id=user.id, consent_type="research", version="2026-12", granted=research))
    db.add(Participant(user_id=user.id))
    db.flush()
    return user


def count(db, model) -> int:
    return db.scalar(select(func.count()).select_from(model))


def test_simulation_deletes_nothing_and_apply_only_old_data(db):
    active = make_user(db, days_since_login=5)
    old_conv = Conversation(user_id=active.id, title="ancienne", created_at=ago(400), updated_at=ago(200))
    new_conv = Conversation(user_id=active.id, title="récente", created_at=ago(10), updated_at=ago(10))
    db.add_all([old_conv, new_conv])
    db.flush()
    db.add(Message(conversation_id=old_conv.id, role="user", content="fictif"))
    db.add(Assessment(participant_id=active.participant.id, created_at=ago(45), completed_at=None))  # abandonnée
    db.add(Assessment(participant_id=active.participant.id, created_at=ago(5), completed_at=None))  # en cours
    db.commit()

    p = retention.plan(db, NOW)
    assert p.counts() == {
        "conversations inactives": 1,
        "évaluations jamais terminées": 1,
        "comptes étudiants inactifs": 0,
        "participants anonymes anciens": 0,
    }
    assert count(db, Conversation) == 2  # la simulation ne touche à rien

    retention.apply(db, p)
    db.commit()
    assert [c.title for c in db.scalars(select(Conversation))] == ["récente"]
    assert count(db, Message) == 0
    assert count(db, Assessment) == 1


def test_inactive_accounts_follow_the_research_consent(db):
    make_user(db, days_since_login=800, research=False)
    with_consent = make_user(db, days_since_login=800, research=True)
    db.add(Assessment(participant_id=with_consent.participant.id, created_at=ago(800), completed_at=ago(800)))
    make_user(db, days_since_login=800, role="admin")
    make_user(db, days_since_login=100)
    db.commit()

    p = retention.plan(db, NOW)
    assert len(p.inactive_users) == 2  # jamais l'admin, jamais le compte actif
    retention.apply(db, p)
    db.commit()

    assert sorted(u.role for u in db.scalars(select(User))) == ["admin", "student"]
    # avec consentement : résultats conservés anonymement ; sans : tout est supprimé
    anonymous = list(db.scalars(select(Participant).where(Participant.user_id.is_(None))))
    assert len(anonymous) == 1 and count(db, Assessment) == 1


def test_old_anonymous_participants_are_removed(db):
    old = Participant(user_id=None, created_at=ago(2500))
    recent = Participant(user_id=None, created_at=ago(2500))
    db.add_all([old, recent])
    db.flush()
    db.add(Assessment(participant_id=old.id, created_at=ago(2000), completed_at=ago(2000)))
    db.add(Assessment(participant_id=recent.id, created_at=ago(100), completed_at=ago(100)))
    db.commit()

    p = retention.plan(db, NOW)
    assert p.anonymous_participants == [old.id]
    retention.apply(db, p)
    db.commit()
    assert [x.id for x in db.scalars(select(Participant))] == [recent.id]
