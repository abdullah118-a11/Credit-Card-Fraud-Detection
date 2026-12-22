"""Application settings, loaded from environment variables and the `.env` file."""

from functools import lru_cache
from pathlib import Path

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
        protected_namespaces=(),
    )

    # --- General ---
    APP_NAME: str = "Credit Card Fraud Detection API"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"  # development | production | test
    API_V1_PREFIX: str = "/api/v1"
    LOG_LEVEL: str = "INFO"

    # --- Security ---
    # Comma-separated list of accepted keys for the `X-API-Key` header.
    # Leave empty to disable auth (allowed only outside production).
    API_KEYS: str = ""
    CORS_ORIGINS: str = "http://localhost:3000,http://localhost:5173"

    # --- Database (SQLite file; created automatically on first start) ---
    DATABASE_URL: str = f"sqlite:///{(BASE_DIR / 'data' / 'fraud_detection.db').as_posix()}"
    DB_ECHO: bool = False  # log every SQL statement (debugging)

    # --- Model ---
    MODEL_PATH: Path = BASE_DIR / "artifacts" / "fraud_detection_model.keras"
    SCALER_PATH: Path = BASE_DIR / "artifacts" / "scaler.joblib"
    MODEL_METADATA_PATH: Path = BASE_DIR / "artifacts" / "model_metadata.json"
    DEFAULT_THRESHOLD: float = Field(0.5, ge=0.0, le=1.0)

    # --- Limits ---
    MAX_BATCH_SIZE: int = 1000
    MAX_UPLOAD_MB: int = 10
    MAX_PAGE_SIZE: int = 200

    @field_validator("ENVIRONMENT")
    @classmethod
    def _env(cls, v: str) -> str:
        v = v.lower()
        if v not in {"development", "production", "test"}:
            raise ValueError("ENVIRONMENT must be development, production or test")
        return v

    @property
    def api_keys(self) -> set[str]:
        return {k.strip() for k in self.API_KEYS.split(",") if k.strip()}

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    if settings.ENVIRONMENT == "production" and not settings.api_keys:
        raise RuntimeError("API_KEYS must be set when ENVIRONMENT=production")
    return settings
