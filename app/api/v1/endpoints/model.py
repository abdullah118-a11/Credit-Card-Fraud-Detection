import logging

from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import ModelDep
from app.core.config import Settings, get_settings
from app.schemas.prediction import ModelInfoResponse
from app.services import model_service

router = APIRouter(prefix="/model", tags=["Model"])
logger = logging.getLogger(__name__)


@router.get("/info", response_model=ModelInfoResponse, summary="Model metadata, input features and metrics")
def model_info(model: ModelDep, settings: Settings = Depends(get_settings)) -> ModelInfoResponse:
    meta = model.metadata
    return ModelInfoResponse(
        model_version=model.version,
        framework=meta.get("framework", "TensorFlow / Keras"),
        input_features=model.feature_order,
        n_features=len(model.feature_order),
        default_threshold=settings.DEFAULT_THRESHOLD,
        architecture=meta.get("architecture", []),
        trained_metrics=meta.get("trained_metrics", {}),
        notes=meta.get("notes", []),
    )


@router.post(
    "/reload",
    response_model=ModelInfoResponse,
    summary="Reload the model and scaler from disk (after replacing the artifacts)",
)
def reload_model(settings: Settings = Depends(get_settings)) -> ModelInfoResponse:
    try:
        model_service.init_model_service(settings.MODEL_PATH, settings.SCALER_PATH, settings.MODEL_METADATA_PATH)
    except Exception as exc:  # noqa: BLE001 - keep serving the old model on failure
        logger.exception("Model reload failed")
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, f"Model reload failed: {exc}") from exc
    return model_info(model_service.get_model_service(), settings)
