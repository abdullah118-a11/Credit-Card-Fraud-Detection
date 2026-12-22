"""Business logic: run the model and persist / query predictions."""

import time
import uuid
from datetime import datetime

from sqlalchemy import and_, case, func, select
from sqlalchemy.orm import Session

from app.models.prediction import Prediction, utcnow
from app.services.model_service import FraudModelService


def score_and_store(
    db: Session,
    model: FraudModelService,
    rows: list[dict[str, float]],
    thresholds: list[float],
    refs: list[str | None],
    source: str = "single",
    batch_id: str | None = None,
) -> list[Prediction]:
    """Score `rows` in one vectorised model call and save one DB row per transaction."""
    start = time.perf_counter()
    probs = model.predict_proba(model.to_matrix(rows))
    latency_ms = (time.perf_counter() - start) * 1000 / len(rows)

    records = [
        Prediction(
            transaction_ref=ref,
            batch_id=batch_id,
            source=source,
            features=row,
            amount=float(row["Amount"]),
            fraud_probability=float(p),
            threshold=float(th),
            is_fraud=bool(p >= th),
            model_version=model.version,
            latency_ms=round(latency_ms, 3),
        )
        for row, p, th, ref in zip(rows, probs, thresholds, refs, strict=True)
    ]
    db.add_all(records)
    db.commit()
    return records


def new_batch_id() -> str:
    return str(uuid.uuid4())


def get_prediction(db: Session, prediction_id: int) -> Prediction | None:
    return db.get(Prediction, prediction_id)


def list_predictions(
    db: Session,
    page: int,
    page_size: int,
    is_fraud: bool | None = None,
    min_probability: float | None = None,
    batch_id: str | None = None,
    transaction_ref: str | None = None,
    has_feedback: bool | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
) -> tuple[int, list[Prediction]]:
    stmt = select(Prediction)
    if is_fraud is not None:
        stmt = stmt.where(Prediction.is_fraud == is_fraud)
    if min_probability is not None:
        stmt = stmt.where(Prediction.fraud_probability >= min_probability)
    if batch_id:
        stmt = stmt.where(Prediction.batch_id == batch_id)
    if transaction_ref:
        stmt = stmt.where(Prediction.transaction_ref == transaction_ref)
    if has_feedback is not None:
        cond = Prediction.actual_is_fraud.is_not(None)
        stmt = stmt.where(cond if has_feedback else ~cond)
    if date_from:
        stmt = stmt.where(Prediction.created_at >= date_from)
    if date_to:
        stmt = stmt.where(Prediction.created_at <= date_to)

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    items = db.scalars(
        stmt.order_by(Prediction.created_at.desc(), Prediction.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return total, list(items)


def add_feedback(db: Session, pred: Prediction, actual_is_fraud: bool, note: str | None) -> Prediction:
    pred.actual_is_fraud = actual_is_fraud
    pred.feedback_note = note
    pred.feedback_at = utcnow()
    db.commit()
    db.refresh(pred)
    return pred


def delete_prediction(db: Session, pred: Prediction) -> None:
    db.delete(pred)
    db.commit()


def _ratio(num: int, den: int) -> float | None:
    return round(num / den, 4) if den else None


def compute_stats(db: Session, date_from: datetime | None = None, date_to: datetime | None = None) -> dict:
    filters = []
    if date_from:
        filters.append(Prediction.created_at >= date_from)
    if date_to:
        filters.append(Prediction.created_at <= date_to)

    def count_where(*conds):
        return func.coalesce(func.sum(case((and_(*conds), 1), else_=0)), 0)

    fb = Prediction.actual_is_fraud.is_not(None)
    row = db.execute(
        select(
            func.count(Prediction.id),
            count_where(Prediction.is_fraud.is_(True)),
            func.avg(Prediction.fraud_probability),
            func.coalesce(func.sum(case((Prediction.is_fraud.is_(True), Prediction.amount), else_=0)), 0),
            count_where(fb),
            count_where(Prediction.is_fraud.is_(True), Prediction.actual_is_fraud.is_(True)),
            count_where(Prediction.is_fraud.is_(True), Prediction.actual_is_fraud.is_(False)),
            count_where(Prediction.is_fraud.is_(False), Prediction.actual_is_fraud.is_(False)),
            count_where(Prediction.is_fraud.is_(False), Prediction.actual_is_fraud.is_(True)),
        ).where(*filters)
    ).one()

    total, flagged, avg_p, amount_flagged, with_fb, tp, fp, tn, fn = row
    total, flagged, with_fb, tp, fp, tn, fn = (int(v or 0) for v in (total, flagged, with_fb, tp, fp, tn, fn))
    return {
        "total_predictions": total,
        "flagged_fraud": flagged,
        "flagged_fraud_rate": _ratio(flagged, total) or 0.0,
        "average_fraud_probability": round(float(avg_p), 4) if avg_p is not None else None,
        "total_amount_flagged": round(float(amount_flagged or 0), 2),
        "with_feedback": with_fb,
        "confusion": {"true_positive": tp, "false_positive": fp, "true_negative": tn, "false_negative": fn},
        "precision": _ratio(tp, tp + fp),
        "recall": _ratio(tp, tp + fn),
        "accuracy": _ratio(tp + tn, with_fb),
    }
