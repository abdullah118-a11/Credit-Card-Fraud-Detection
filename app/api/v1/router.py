from fastapi import APIRouter, Depends

from app.api.v1.endpoints import health, model, predictions
from app.core.security import require_api_key

api_router = APIRouter()
# Health checks stay public so monitoring tools can probe them without a key
api_router.include_router(health.router)
api_router.include_router(model.router, dependencies=[Depends(require_api_key)])
api_router.include_router(predictions.router, dependencies=[Depends(require_api_key)])
