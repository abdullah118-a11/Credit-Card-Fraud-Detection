import io

from app.schemas.prediction import FEATURE_NAMES
from tests.conftest import API_KEY, FRAUD, GENUINE


def predict(client, features, **extra):
    return client.post("/api/v1/predictions", json={"features": features, **extra}, headers=API_KEY)


# ------------------------------------------------------------------ health / auth
def test_health_is_public(client):
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_readiness_reports_model_loaded(client):
    r = client.get("/api/v1/health/ready")
    assert r.json()["model_loaded"] is True


def test_missing_api_key_rejected(client):
    assert client.get("/api/v1/model/info").status_code == 401
    assert client.get("/api/v1/model/info", headers={"X-API-Key": "wrong"}).status_code == 401


def test_model_info(client):
    r = client.get("/api/v1/model/info", headers=API_KEY)
    assert r.status_code == 200
    body = r.json()
    assert body["n_features"] == 30
    assert body["input_features"] == FEATURE_NAMES


# ------------------------------------------------------------------ predictions
def test_predict_single_and_stored(client):
    r = predict(client, GENUINE, transaction_ref="tx-1")
    assert r.status_code == 201, r.text
    body = r.json()
    assert 0.0 <= body["fraud_probability"] <= 1.0
    assert body["transaction_ref"] == "tx-1"
    assert body["risk_level"] in {"low", "medium", "high"}

    detail = client.get(f"/api/v1/predictions/{body['id']}", headers=API_KEY).json()
    assert detail["features"]["Amount"] == GENUINE["Amount"]


def test_model_separates_known_examples(client):
    genuine = predict(client, GENUINE).json()["fraud_probability"]
    fraud = predict(client, FRAUD).json()["fraud_probability"]
    assert fraud > genuine


def test_custom_threshold(client):
    r = predict(client, GENUINE, threshold=0.0).json()
    assert r["threshold"] == 0.0 and r["is_fraud"] is True


def test_validation_errors(client):
    bad = dict(GENUINE)
    bad.pop("V5")
    assert predict(client, bad).status_code == 422
    assert predict(client, {**GENUINE, "extra": 1}).status_code == 422
    assert predict(client, {**GENUINE, "Amount": -5}).status_code == 422


def test_batch(client):
    payload = {"transactions": [{"features": GENUINE}, {"features": FRAUD, "transaction_ref": "f"}]}
    r = client.post("/api/v1/predictions/batch", json=payload, headers=API_KEY)
    assert r.status_code == 201
    body = r.json()
    assert body["count"] == 2
    listed = client.get(f"/api/v1/predictions?batch_id={body['batch_id']}", headers=API_KEY).json()
    assert listed["total"] == 2


def test_csv_upload_with_class_feedback(client):
    header = ",".join(FEATURE_NAMES + ["Class"])
    lines = [header,
             ",".join(str(GENUINE[f]) for f in FEATURE_NAMES) + ",0",
             ",".join(str(FRAUD[f]) for f in FEATURE_NAMES) + ",1"]
    files = {"file": ("tx.csv", io.BytesIO("\n".join(lines).encode()), "text/csv")}
    r = client.post("/api/v1/predictions/upload-csv?use_class_as_feedback=true", files=files, headers=API_KEY)
    assert r.status_code == 201, r.text
    assert r.json()["count"] == 2

    stats = client.get("/api/v1/predictions/stats", headers=API_KEY).json()
    assert stats["total_predictions"] == 2
    assert stats["with_feedback"] == 2


def test_csv_missing_columns(client):
    files = {"file": ("tx.csv", io.BytesIO(b"Time,V1\n1,2\n"), "text/csv")}
    r = client.post("/api/v1/predictions/upload-csv", files=files, headers=API_KEY)
    assert r.status_code == 422


# ------------------------------------------------------------------ feedback / list / delete
def test_feedback_and_stats(client):
    pid = predict(client, FRAUD, threshold=0.0).json()["id"]
    r = client.patch(f"/api/v1/predictions/{pid}/feedback", json={"actual_is_fraud": True}, headers=API_KEY)
    assert r.status_code == 200
    assert r.json()["actual_is_fraud"] is True

    stats = client.get("/api/v1/predictions/stats", headers=API_KEY).json()
    assert stats["confusion"]["true_positive"] == 1
    assert stats["precision"] == 1.0


def test_list_filters_and_pagination(client):
    for _ in range(3):
        predict(client, GENUINE, threshold=1.0)  # never fraud
    predict(client, GENUINE, threshold=0.0)      # always fraud
    r = client.get("/api/v1/predictions?is_fraud=false&page_size=2", headers=API_KEY).json()
    assert r["total"] == 3 and len(r["items"]) == 2


def test_export_csv(client):
    predict(client, GENUINE)
    r = client.get("/api/v1/predictions/export", headers=API_KEY)
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("text/csv")
    assert len(r.text.strip().splitlines()) == 2


def test_delete_and_404(client):
    pid = predict(client, GENUINE).json()["id"]
    assert client.delete(f"/api/v1/predictions/{pid}", headers=API_KEY).status_code == 204
    assert client.get(f"/api/v1/predictions/{pid}", headers=API_KEY).status_code == 404
