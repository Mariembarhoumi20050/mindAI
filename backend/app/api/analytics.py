"""MindAnalytics : tableau de bord agrégé et export CSV, réservés aux administrateurs.

Aucune route ne renvoie de donnée individuelle, d'identifiant de participant ou de conversation.
"""

from dataclasses import asdict
from typing import Literal

from fastapi import APIRouter, Query
from fastapi.responses import Response

from app.core.deps import AdminUser, DbSession
from app.mindanalytics import service
from app.schemas.analytics import AnalyticsOut

router = APIRouter(prefix="/admin/analytics", tags=["mindanalytics"])

Period = Literal["30j", "90j", "12m"]


@router.get("", response_model=AnalyticsOut)
def read_analytics(admin: AdminUser, db: DbSession, period: Period = Query("90j")) -> dict:
    return asdict(service.report(db, period))


@router.get("/export.csv")
def export_csv(admin: AdminUser, db: DbSession, period: Period = Query("90j")) -> Response:
    content = service.to_csv(service.report(db, period))
    return Response(
        content=content.encode("utf-8"),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="mindanalytics-{period}.csv"'},
    )
