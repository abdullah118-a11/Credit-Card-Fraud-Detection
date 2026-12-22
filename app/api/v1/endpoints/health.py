import logging

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.session import get_db
from app.schemas.prediction import HealthResponse, ReadinessResponse
from app.services import model_service

router = APIRouter(tags=["Health"])
logger = logging.getLogger(__name__)


@router.get("/health", response_model=HealthResponse, summary="Liveness probe")
def health(settings: Settings = Depends(get_settings)) -> HealthResponse:
    return HealthResponse(status="ok", version=settings.APP_VERSION, environment=settings.ENVIRONMENT)


@router.get(
    "/health/ready",
    response_model=ReadinessResponse,
    summary="Readiness probe (database reachable and model loaded)",
    responses={503: {"model": ReadinessResponse}},
)
def readiness(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        db_status = "ok"
    except Exception:  # noqa: BLE001 - report any DB failure as not ready
        logger.exception("Database readiness check failed")
        db_status = "unavailable"

    try:
        loaded = model_service.get_model_service().is_loaded
    except model_service.ModelNotLoadedError:
        loaded = False

    ready = db_status == "ok" and loaded
    body = ReadinessResponse(status="ready" if ready else "not_ready", database=db_status, model_loaded=loaded)
    return JSONResponse(status_code=200 if ready else 503, content=body.model_dump())
