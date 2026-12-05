"""Inscription, connexion, déconnexion. Session portée par un cookie httpOnly."""

from datetime import UTC, datetime

from fastapi import APIRouter, HTTPException, Request, Response, status
from sqlalchemy import select

from app.core.config import get_settings
from app.core.deps import CurrentUser, DbSession
from app.core.rate_limit import limiter
from app.core.security import create_access_token, hash_password, needs_rehash, verify_password
from app.models import User
from app.schemas.user import LoginIn, RegisterIn, UserOut
from app.services.accounts import create_student, normalize_email, to_user_out

router = APIRouter(prefix="/auth", tags=["auth"])

# Hachage factice : la vérification prend le même temps que l'e-mail existe ou non
_DUMMY_HASH = hash_password("mindai-dummy-password")


def _set_session_cookie(response: Response, user: User) -> None:
    s = get_settings()
    response.set_cookie(
        key=s.cookie_name,
        value=create_access_token(user.id, user.role),
        max_age=s.jwt_expire_minutes * 60,
        httponly=True,
        secure=s.cookie_secure,
        samesite="lax",
        path="/",
    )


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
@limiter.limit(lambda: get_settings().rate_limit_auth)
def register(request: Request, response: Response, data: RegisterIn, db: DbSession) -> UserOut:
    if db.scalar(select(User.id).where(User.email == normalize_email(data.email))):
        raise HTTPException(status.HTTP_409_CONFLICT, "Un compte existe déjà avec cette adresse e-mail.")
    user = create_student(db, data)
    db.commit()
    db.refresh(user)
    _set_session_cookie(response, user)
    return to_user_out(user)


@router.post("/login", response_model=UserOut)
@limiter.limit(lambda: get_settings().rate_limit_auth)
def login(request: Request, response: Response, data: LoginIn, db: DbSession) -> UserOut:
    user = db.scalar(select(User).where(User.email == normalize_email(data.email)))
    valid = verify_password(user.password_hash if user else _DUMMY_HASH, data.password)
    if not user or not valid or not user.is_active:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Adresse e-mail ou mot de passe incorrect.")
    if needs_rehash(user.password_hash):
        user.password_hash = hash_password(data.password)
    user.last_login_at = datetime.now(UTC)
    db.commit()
    _set_session_cookie(response, user)
    return to_user_out(user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response) -> None:
    response.delete_cookie(get_settings().cookie_name, path="/")


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser) -> UserOut:
    return to_user_out(user)
