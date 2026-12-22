from typing import Annotated

from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.services.model_service import FraudModelService, ModelNotLoadedError, get_model_service


def model_dependency() -> FraudModelService:
    try:
        return get_model_service()
    except ModelNotLoadedError as exc:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Model is not loaded") from exc


DbDep = Annotated[Session, Depends(get_db)]
ModelDep = Annotated[FraudModelService, Depends(model_dependency)]
