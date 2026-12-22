"""Loads the saved Keras model + StandardScaler once and serves predictions.

No retraining happens here: the artifacts in `artifacts/` are used as-is.
"""

import json
import logging
import os
import threading
from pathlib import Path

import numpy as np

from app.schemas.prediction import FEATURE_NAMES

logger = logging.getLogger(__name__)


class ModelNotLoadedError(RuntimeError):
    pass


class FraudModelService:
    def __init__(self, model_path: Path, scaler_path: Path, metadata_path: Path) -> None:
        self.model_path = Path(model_path)
        self.scaler_path = Path(scaler_path)
        self.metadata_path = Path(metadata_path)
        self._model = None
        self._scaler = None
        self.metadata: dict = {}
        self.feature_order: list[str] = list(FEATURE_NAMES)
        self._lock = threading.Lock()

    # ------------------------------------------------------------------ loading
    def load(self) -> None:
        for p in (self.model_path, self.scaler_path):
            if not p.exists():
                raise FileNotFoundError(f"Model artifact not found: {p}")

        os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")
        import joblib  # local imports keep app import fast / tests patchable
        from tensorflow import keras

        if self.metadata_path.exists():
            self.metadata = json.loads(self.metadata_path.read_text(encoding="utf-8"))
            self.feature_order = self.metadata.get("feature_order", self.feature_order)

        if sorted(self.feature_order) != sorted(FEATURE_NAMES):
            raise ValueError("feature_order in model metadata does not match the API schema")

        # NOTE: joblib uses pickle - only load artifacts from a trusted source.
        scaler = joblib.load(self.scaler_path)
        model = keras.models.load_model(self.model_path, compile=False)

        n_scaler = getattr(scaler, "n_features_in_", len(self.feature_order))
        n_model = model.input_shape[-1]
        if not (n_scaler == n_model == len(self.feature_order)):
            raise ValueError(
                f"Artifact mismatch: scaler expects {n_scaler} features, model {n_model}, "
                f"metadata {len(self.feature_order)}"
            )

        self._scaler, self._model = scaler, model
        # Warm-up so the first real request is not slow
        self.predict_proba(np.zeros((1, n_model), dtype=np.float32))
        logger.info("Fraud model loaded (%s features) from %s", n_model, self.model_path)

    @property
    def is_loaded(self) -> bool:
        return self._model is not None and self._scaler is not None

    @property
    def version(self) -> str:
        return str(self.metadata.get("model_version", "unknown"))

    # --------------------------------------------------------------- inference
    def to_matrix(self, rows: list[dict[str, float]]) -> np.ndarray:
        return np.array([[float(r[f]) for f in self.feature_order] for r in rows], dtype=np.float64)

    def predict_proba(self, x: np.ndarray) -> np.ndarray:
        if not self.is_loaded:
            raise ModelNotLoadedError("Model is not loaded")
        x_scaled = self._scaler.transform(x).astype(np.float32)
        with self._lock:
            probs = self._model(x_scaled, training=False).numpy().reshape(-1)
        return np.clip(probs, 0.0, 1.0)


_service: FraudModelService | None = None


def init_model_service(model_path: Path, scaler_path: Path, metadata_path: Path) -> FraudModelService:
    global _service
    svc = FraudModelService(model_path, scaler_path, metadata_path)
    svc.load()
    _service = svc
    return svc


def set_model_service(svc: FraudModelService | None) -> None:
    global _service
    _service = svc


def get_model_service() -> FraudModelService:
    if _service is None or not _service.is_loaded:
        raise ModelNotLoadedError("Model is not loaded")
    return _service
