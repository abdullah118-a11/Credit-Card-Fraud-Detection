import csv
import io
from datetime import datetime

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import Response
from pydantic import ValidationError

from app.api.deps import DbDep, ModelDep
from app.core.config import Settings, get_settings
from app.schemas.prediction import (
    FEATURE_NAMES,
    BatchPredictionRequest,
    BatchPredictionResponse,
    FeedbackRequest,
    PaginatedPredictions,
    PredictionDetailResponse,
    PredictionRequest,
    PredictionResponse,
    StatsResponse,
    TransactionFeatures,
)
from app.services import prediction_service as svc

router = APIRouter(prefix="/predictions", tags=["Predictions"])

EXPORT_MAX_ROWS = 50_000
CSV_CHUNK = 1_000


def _get_or_404(db, prediction_id: int):
    pred = svc.get_prediction(db, prediction_id)
    if pred is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Prediction {prediction_id} not found")
    return pred


# ---------------------------------------------------------------- scoring
@router.post(
    "",
    response_model=PredictionResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Score one transaction",
)
def predict_one(
    body: PredictionRequest, db: DbDep, model: ModelDep, settings: Settings = Depends(get_settings)
) -> PredictionResponse:
    threshold = body.threshold if body.threshold is not None else settings.DEFAULT_THRESHOLD
    [record] = svc.score_and_store(
        db, model, [body.features.model_dump()], [threshold], [body.transaction_ref], source="single"
    )
    return record


@router.post(
    "/batch",
    response_model=BatchPredictionResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Score many transactions in one request (JSON)",
)
def predict_batch(
    body: BatchPredictionRequest, db: DbDep, model: ModelDep, settings: Settings = Depends(get_settings)
) -> BatchPredictionResponse:
    if len(body.transactions) > settings.MAX_BATCH_SIZE:
        raise HTTPException(
            status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            f"Batch size {len(body.transactions)} exceeds the limit of {settings.MAX_BATCH_SIZE}",
        )
    default_th = body.threshold if body.threshold is not None else settings.DEFAULT_THRESHOLD
    batch_id = svc.new_batch_id()
    records = svc.score_and_store(
        db,
        model,
        rows=[t.features.model_dump() for t in body.transactions],
        thresholds=[t.threshold if t.threshold is not None else default_th for t in body.transactions],
        refs=[t.transaction_ref for t in body.transactions],
        source="batch",
        batch_id=batch_id,
    )
    return BatchPredictionResponse(
        batch_id=batch_id,
        count=len(records),
        fraud_count=sum(r.is_fraud for r in records),
        predictions=records,
    )


@router.post(
    "/upload-csv",
    response_model=BatchPredictionResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Score a CSV file of transactions",
    description=(
        "CSV must have a header row with the 30 feature columns (`Time`, `V1`..`V28`, `Amount`). "
        "Optional columns: `transaction_ref`, and `Class` (0/1) which is stored as analyst feedback "
        "when `use_class_as_feedback=true` - handy for measuring real precision/recall on labelled data."
    ),
)
def predict_csv(  # sync on purpose: parsing + inference run in FastAPI's threadpool
    db: DbDep,
    model: ModelDep,
    file: UploadFile = File(...),
    threshold: float | None = Query(None, ge=0.0, le=1.0),
    use_class_as_feedback: bool = Query(False),
    settings: Settings = Depends(get_settings),
) -> BatchPredictionResponse:
    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    raw = file.file.read(max_bytes + 1)
    if len(raw) > max_bytes:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, f"File larger than {settings.MAX_UPLOAD_MB} MB")
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "File must be UTF-8 encoded CSV") from exc

    reader = csv.DictReader(io.StringIO(text))
    header = [h.strip() for h in (reader.fieldnames or [])]
    reader.fieldnames = header
    missing = [f for f in FEATURE_NAMES if f not in header]
    if missing:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, f"CSV is missing columns: {missing}")
    has_class = "Class" in header

    rows, refs, labels, errors = [], [], [], []
    for line_no, raw_row in enumerate(reader, start=2):
        try:
            feats = TransactionFeatures(**{f: raw_row[f] for f in FEATURE_NAMES}).model_dump()
        except (ValidationError, TypeError) as exc:
            errors.append({"line": line_no, "error": str(exc).splitlines()[0]})
            if len(errors) >= 20:
                break
            continue
        rows.append(feats)
        refs.append((raw_row.get("transaction_ref") or "").strip()[:64] or None)
        labels.append(raw_row.get("Class") if has_class else None)

    if errors:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, {"message": "Invalid rows in CSV", "errors": errors})
    if not rows:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "CSV contains no data rows")

    th = threshold if threshold is not None else settings.DEFAULT_THRESHOLD
    batch_id = svc.new_batch_id()
    records = []
    for i in range(0, len(rows), CSV_CHUNK):
        chunk = slice(i, i + CSV_CHUNK)
        records += svc.score_and_store(
            db, model, rows[chunk], [th] * len(rows[chunk]), refs[chunk], source="csv", batch_id=batch_id
        )

    if use_class_as_feedback and has_class:
        for rec, label in zip(records, labels, strict=True):
            if label is not None and str(label).strip() in {"0", "1", "0.0", "1.0"}:
                rec.actual_is_fraud = float(label) == 1.0
                rec.feedback_note = "From CSV 'Class' column"
                rec.feedback_at = rec.created_at
        db.commit()

    return BatchPredictionResponse(
        batch_id=batch_id,
        count=len(records),
        fraud_count=sum(r.is_fraud for r in records),
        predictions=records,
    )


# ---------------------------------------------------------------- reading
@router.get("", response_model=PaginatedPredictions, summary="List stored predictions (filter + paginate)")
def list_predictions(
    db: DbDep,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1),
    is_fraud: bool | None = None,
    min_probability: float | None = Query(None, ge=0.0, le=1.0),
    batch_id: str | None = None,
    transaction_ref: str | None = None,
    has_feedback: bool | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    settings: Settings = Depends(get_settings),
) -> PaginatedPredictions:
    page_size = min(page_size, settings.MAX_PAGE_SIZE)
    total, items = svc.list_predictions(
        db, page, page_size, is_fraud, min_probability, batch_id, transaction_ref, has_feedback, date_from, date_to
    )
    return PaginatedPredictions(total=total, page=page, page_size=page_size, items=items)


@router.get("/stats", response_model=StatsResponse, summary="Aggregate statistics and feedback-based accuracy")
def stats(db: DbDep, date_from: datetime | None = None, date_to: datetime | None = None) -> StatsResponse:
    return StatsResponse(**svc.compute_stats(db, date_from, date_to))


@router.get(
    "/export",
    summary="Download predictions as CSV",
    response_class=Response,
    responses={200: {"content": {"text/csv": {}}}},
)
def export_csv(
    db: DbDep,
    is_fraud: bool | None = None,
    batch_id: str | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
) -> Response:
    _, items = svc.list_predictions(
        db, 1, EXPORT_MAX_ROWS, is_fraud=is_fraud, batch_id=batch_id, date_from=date_from, date_to=date_to
    )
    buf = io.StringIO()
    cols = [
        "id", "transaction_ref", "batch_id", "source", "fraud_probability", "threshold", "is_fraud",
        "risk_level", "amount", "model_version", "actual_is_fraud", "created_at",
    ]
    writer = csv.writer(buf)
    writer.writerow(cols)
    for p in items:
        writer.writerow([getattr(p, c) for c in cols])
    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="predictions.csv"'},
    )


@router.get("/{prediction_id}", response_model=PredictionDetailResponse, summary="Get one prediction with its input")
def get_prediction(prediction_id: int, db: DbDep) -> PredictionDetailResponse:
    return _get_or_404(db, prediction_id)


# ---------------------------------------------------------------- writing
@router.patch(
    "/{prediction_id}/feedback",
    response_model=PredictionResponse,
    summary="Record the confirmed outcome (was it really fraud?)",
)
def add_feedback(prediction_id: int, body: FeedbackRequest, db: DbDep) -> PredictionResponse:
    pred = _get_or_404(db, prediction_id)
    return svc.add_feedback(db, pred, body.actual_is_fraud, body.note)


@router.delete("/{prediction_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete a prediction")
def delete_prediction(prediction_id: int, db: DbDep) -> Response:
    svc.delete_prediction(db, _get_or_404(db, prediction_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)
