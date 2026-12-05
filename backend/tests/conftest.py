"""Fixtures de test : base SQLite en mémoire (clés étrangères activées), client HTTP."""

import os

os.environ.setdefault("JWT_SECRET", "secret-de-test-uniquement-0123456789")
os.environ.setdefault("COOKIE_SECURE", "false")
# Les tests n'appellent jamais un vrai fournisseur de LLM
os.environ["LLM_PROVIDER"] = "fake"
os.environ["GEMINI_API_KEY"] = ""

from collections.abc import Iterator  # noqa: E402

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine, event  # noqa: E402
from sqlalchemy.orm import Session, sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

import app.models  # noqa: E402,F401
from app.core.rate_limit import limiter  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.db.base import Base  # noqa: E402
from app.db.session import get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Participant, User  # noqa: E402

PASSWORD = "motdepasse-test-1"


# MINDAI_TEST_ON_POSTGRES=1 : même suite sur PostgreSQL (DATABASE_URL du .env), dans un schéma
# temporaire « pytest_xxxxxxxx » créé puis supprimé ; les tables de l'application ne sont jamais touchées.
ON_POSTGRES = os.environ.get("MINDAI_TEST_ON_POSTGRES") == "1"


@pytest.fixture(scope="session")
def pg_schema():
    if not ON_POSTGRES:
        yield None
        return
    import uuid

    from sqlalchemy import text

    from app.core.config import get_settings

    schema = f"pytest_{uuid.uuid4().hex[:8]}"
    admin = create_engine(get_settings().database_url)
    with admin.begin() as conn:
        conn.execute(text(f'CREATE SCHEMA "{schema}"'))
    try:
        yield schema
    finally:
        with admin.begin() as conn:
            # Garde-fou : on ne supprime que le schéma de test créé ci-dessus
            assert schema.startswith("pytest_")
            conn.execute(text(f'DROP SCHEMA "{schema}" CASCADE'))
        admin.dispose()


@pytest.fixture
def engine(pg_schema):
    if pg_schema:
        from app.core.config import get_settings

        eng = create_engine(get_settings().database_url, connect_args={"options": f"-csearch_path={pg_schema}"})
        Base.metadata.create_all(eng)
        yield eng
        Base.metadata.drop_all(eng)
        eng.dispose()
        return

    eng = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)

    @event.listens_for(eng, "connect")
    def _fk_on(dbapi_conn, _):
        dbapi_conn.execute("PRAGMA foreign_keys=ON")

    Base.metadata.create_all(eng)
    yield eng
    eng.dispose()


@pytest.fixture
def db(engine) -> Iterator[Session]:
    factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    with factory() as session:
        yield session


@pytest.fixture
def fake_llm(monkeypatch):
    """Fournisseur fictif neuf pour chaque test ; relance sans attente."""
    from app.api import conversations
    from app.llm.fake import FakeProvider
    from app.mindbot import service

    provider = FakeProvider()
    monkeypatch.setattr(conversations, "get_llm_provider", lambda: provider)
    monkeypatch.setattr(service, "RETRY_DELAY_S", 0)
    return provider


@pytest.fixture
def client(engine) -> Iterator[TestClient]:
    factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

    def _get_db():
        with factory() as session:
            yield session

    app.dependency_overrides[get_db] = _get_db
    limiter.enabled = False
    limiter.reset()
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
    limiter.enabled = True


def register(client: TestClient, email: str = "amine@test.tn", research: bool = False, first_name: str = "Amine"):
    return client.post(
        "/api/v1/auth/register",
        json={
            "first_name": first_name,
            "email": email,
            "password": PASSWORD,
            "consent_terms": True,
            "consent_research": research,
        },
    )


@pytest.fixture
def student(client: TestClient) -> TestClient:
    """Client connecté en tant qu'étudiant."""
    assert register(client).status_code == 201
    return client


@pytest.fixture
def admin_client(client: TestClient, db: Session) -> TestClient:
    admin = User(email="admin@test.tn", password_hash=hash_password(PASSWORD), first_name="Salma", role="admin")
    db.add(admin)
    db.flush()
    db.add(Participant(user_id=admin.id))
    db.commit()
    r = client.post("/api/v1/auth/login", json={"email": "admin@test.tn", "password": PASSWORD})
    assert r.status_code == 200
    return client
