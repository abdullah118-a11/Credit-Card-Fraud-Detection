"""Pydantic request/response schemas."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

FEATURE_NAMES: list[str] = ["Time", *[f"V{i}" for i in range(1, 29)], "Amount"]


class TransactionFeatures(BaseModel):
    """The 30 input features the model was trained on (Kaggle / ULB credit-card dataset layout).

    `V1`–`V28` are anonymised PCA components; `Time` is seconds since the first transaction
    in the dataset; `Amount` is the transaction amount.
    """

    model_config = ConfigDict(extra="forbid")

    Time: float = Field(..., ge=0)
    V1: float
    V2: float
    V3: float
    V4: float
    V5: float
    V6: float
    V7: float
    V8: float
    V9: float
    V10: float
    V11: float
    V12: float
    V13: float
    V14: float
    V15: float
    V16: float
    V17: float
    V18: float
    V19: float
    V20: float
    V21: float
    V22: float
    V23: float
    V24: float
    V25: float
    V26: float
    V27: float
    V28: float
    Amount: float = Field(..., ge=0)


class PredictionRequest(BaseModel):
    transaction_ref: str | None = Field(None, max_length=64, description="Your own id for this transaction")
    features: TransactionFeatures
    threshold: float | None = Field(None, ge=0.0, le=1.0, description="Override the default decision threshold")


class BatchPredictionRequest(BaseModel):
    transactions: list[PredictionRequest] = Field(..., min_length=1)
    threshold: float | None = Field(None, ge=0.0, le=1.0, description="Applied to items without their own threshold")


class FeedbackRequest(BaseModel):
    actual_is_fraud: bool = Field(..., description="Confirmed outcome from an analyst / chargeback")
    note: str | None = Field(None, max_length=2000)


class PredictionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    transaction_ref: str | None
    batch_id: str | None
    source: str
    fraud_probability: float
    threshold: float
    is_fraud: bool
    risk_level: str
    model_version: str
    latency_ms: float
    actual_is_fraud: bool | None
    feedback_note: str | None
    feedback_at: datetime | None
    created_at: datetime


class PredictionDetailResponse(PredictionResponse):
    features: dict[str, float]


class BatchPredictionResponse(BaseModel):
    batch_id: str
    count: int
    fraud_count: int
    predictions: list[PredictionResponse]


class PaginatedPredictions(BaseModel):
    total: int
    page: int
    page_size: int
    items: list[PredictionResponse]


class ConfusionCounts(BaseModel):
    true_positive: int
    false_positive: int
    true_negative: int
    false_negative: int


class StatsResponse(BaseModel):
    total_predictions: int
    flagged_fraud: int
    flagged_fraud_rate: float
    average_fraud_probability: float | None
    total_amount_flagged: float
    with_feedback: int
    confusion: ConfusionCounts
    precision: float | None = Field(None, description="Computed from analyst feedback only")
    recall: float | None = Field(None, description="Computed from analyst feedback only")
    accuracy: float | None = Field(None, description="Computed from analyst feedback only")


class ModelInfoResponse(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    model_version: str
    framework: str
    input_features: list[str]
    n_features: int
    default_threshold: float
    architecture: list[dict]
    trained_metrics: dict
    notes: list[str]


class HealthResponse(BaseModel):
    status: str
    version: str
    environment: str


class ReadinessResponse(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    status: str
    database: str
    model_loaded: bool
