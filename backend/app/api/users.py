"""Compte de l'utilisateur connecté : profil, consentements, export, suppression."""

from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy import select

from app.core.config import get_settings
from app.core.deps import CurrentUser, DbSession
from app.models import ConsentRecord, Participant
from app.schemas.user import ConsentIn, ConsentOut, ConsentState, UserOut, UserUpdate
from app.services.accounts import current_consent, delete_account, export_user_data, to_user_out

router = APIRouter(tags=["compte"])


@router.get("/users/me", response_model=UserOut)
def read_me(user: CurrentUser) -> UserOut:
    return to_user_out(user)


@router.patch("/users/me", response_model=UserOut)
def update_me(data: UserUpdate, user: CurrentUser, db: DbSession) -> UserOut:
    fields = data.model_dump(exclude_unset=True)
    if "first_name" in fields and fields["first_name"]:
        user.first_name = fields["first_name"]
    if "language" in fields and fields["language"]:
        user.language = fields["language"]
    if "faculty" in fields or "level" in fields:
        participant = user.participant or Participant(user_id=user.id)
        db.add(participant)
        if "faculty" in fields:
            participant.faculty = fields["faculty"] or None
        if "level" in fields:
            participant.level = fields["level"] or None
    db.commit()
    db.refresh(user)
    return to_user_out(user)


@router.get("/users/me/export")
def export_me(user: CurrentUser, db: DbSession) -> dict:
    return export_user_data(db, user)


@router.delete("/users/me", status_code=status.HTTP_204_NO_CONTENT)
def delete_me(response: Response, user: CurrentUser, db: DbSession) -> None:
    delete_account(db, user)
    db.commit()
    response.delete_cookie(get_settings().cookie_name, path="/")


@router.get("/consents", response_model=ConsentState)
def read_consents(user: CurrentUser, db: DbSession) -> ConsentState:
    history = db.scalars(
        select(ConsentRecord).where(ConsentRecord.user_id == user.id).order_by(ConsentRecord.created_at.desc())
    ).all()
    return ConsentState(
        terms=current_consent(db, user, "terms"),
        research=current_consent(db, user, "research"),
        history=[ConsentOut.model_validate(c) for c in history],
    )


@router.post("/consents", response_model=ConsentState, status_code=status.HTTP_201_CREATED)
def update_consent(data: ConsentIn, user: CurrentUser, db: DbSession) -> ConsentState:
    if data.consent_type == "terms" and not data.granted:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Ce consentement est nécessaire au fonctionnement de MindAI. Pour le retirer, supprime ton compte.",
        )
    s = get_settings()
    version =s.consent_terms_version if data.consent_type == "terms" else s.consent_research_version
    db.add(ConsentRecord(user_id=user.id, consent_type=data.consent_type, version=version, granted=data.granted))
    db.commit()
    return read_consents(user, db)
