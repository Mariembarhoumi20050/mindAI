"""Point d'entrée FastAPI de MindAI."""

import logging

from fastapi import APIRouter, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from sqlalchemy import text

from app.api import analytics, assessments, auth, coach, conversations, questionnaires, users
from app.core.config import get_settings
from app.core.deps import DbSession
from app.core.rate_limit import limiter
from app.mindbot.service import ChatError

logger = logging.getLogger("mindai")


def create_app() -> FastAPI:
    s = get_settings()
    app = FastAPI(
        title=s.app_name,
        version="0.1.0",
        # Documentation interactive uniquement en développement
        docs_url="/api/docs" if s.environment == "development" else None,
        redoc_url=None,
        openapi_url="/api/openapi.json" if s.environment == "development" else None,
    )

    app.state.limiter = limiter
    app.add_middleware(SlowAPIMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=s.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE"],
        allow_headers=["Content-Type"],
    )

    @app.middleware("http")
    async def security_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Cache-Control"] = "no-store"
        return response

    @app.exception_handler(RateLimitExceeded)
    async def rate_limited(request: Request, exc: RateLimitExceeded) -> JSONResponse:
        return JSONResponse(
            status_code=429,
            content={"detail": "Trop de requêtes. Réessaie dans un instant."},
            headers={"Retry-After": "60"},
        )

    @app.exception_handler(ChatError)
    async def chat_error(request: Request, exc: ChatError) -> JSONResponse:
        headers = {"Retry-After": str(exc.retry_after)} if exc.retry_after else None
        return JSONResponse(status_code=exc.status, content={"detail": exc.message, "code": exc.code}, headers=headers)

    @app.exception_handler(RequestValidationError)
    async def validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
        # Ne renvoie jamais les valeurs saisies (mots de passe, textes privés)
        errors = [{"champ": ".".join(str(p) for p in e["loc"][1:]), "message": e["msg"]} for e in exc.errors()]
        return JSONResponse(status_code=422, content={"detail": "Données invalides.", "erreurs": errors})

    @app.exception_handler(Exception)
    async def unexpected_error(request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Erreur inattendue sur %s %s", request.method, request.url.path)
        return JSONResponse(status_code=500, content={"detail": "Une erreur inattendue est survenue."})

    api = APIRouter(prefix="/api/v1")

    @api.get("/health", tags=["technique"])
    def health(db: DbSession) -> dict:
        db.execute(text("SELECT 1"))
        return {"status": "ok"}

    api.include_router(auth.router)
    api.include_router(users.router)
    api.include_router(conversations.router)
    api.include_router(conversations.chat_router)
    api.include_router(questionnaires.router)
    api.include_router(assessments.router)
    api.include_router(coach.router)
    api.include_router(analytics.router)
    app.include_router(api)
    return app


app = create_app()
