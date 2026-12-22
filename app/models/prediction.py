"""ORM model: every prediction the API makes is stored for auditing, monitoring and retraining."""

from datetime import datetime, timezone

from sqlalchemy import JSON, Boolean, DateTime, Double, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.types import Integer

from app.db.session import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class Prediction(Base):
    __tablename__ = "predictions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    # Optional reference supplied by the caller (e.g. their own transaction id)
    transaction_ref: Mapped[str | None] = mapped_column(String(64), index=True)
    # Groups predictions made in one batch / CSV upload
    batch_id: Mapped[str | None] = mapped_column(String(36), index=True)
    source: Mapped[str] = mapped_column(String(16), default="single")  # single | batch | csv

    # Model input (Time, V1..V28, Amount) as a JSON object
    features: Mapped[dict] = mapped_column(JSON, nullable=False)
    amount: Mapped[float] = mapped_column(Double, nullable=False)  # duplicated for easy querying

    # Model output
    fraud_probability: Mapped[float] = mapped_column(Double, nullable=False)
    threshold: Mapped[float] = mapped_column(Double, nullable=False)
    is_fraud: Mapped[bool] = mapped_column(Boolean, nullable=False, index=True)
    model_version: Mapped[str] = mapped_column(String(32), nullable=False)
    latency_ms: Mapped[float] = mapped_column(Double, nullable=False)

    # Analyst feedback (ground truth), used to measure real-world performance
    actual_is_fraud: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    feedback_note: Mapped[str | None] = mapped_column(Text)
    feedback_at: Mapped[datetime | None] = mapped_column(DateTime)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False, index=True)

    __table_args__ = (Index("ix_predictions_is_fraud_created_at", "is_fraud", "created_at"),)

    @property
    def risk_level(self) -> str:
        """Human-friendly bucket of the probability (independent of the decision threshold)."""
        p = self.fraud_probability
        if p >= 0.7:
            return "high"
        if p >= 0.3:
            return "medium"
        return "low"
