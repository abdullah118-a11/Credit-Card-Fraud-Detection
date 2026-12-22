# Credit Card Fraud Detection API

A FastAPI backend that serves a **pre-trained Keras neural network** for credit-card fraud detection.
It does no retraining: the saved model and scaler in `artifacts/` are loaded once at startup. Every
prediction is stored in a local **SQLite** database file. That supports auditing, analyst feedback, statistics and future retraining.
There is no database server to install, and no Docker.

The repository also contains a React website in [`frontend/`](frontend/README.md) for checking
transactions, a dashboard, the prediction history and the project documentation.

> **New here? Follow [docs/HOW_TO_RUN.md](docs/HOW_TO_RUN.md).** It covers every step from
> `git clone` to the running website: tools, dependencies, API key, and starting both servers.

## Project structure

```
Credit-Card-Fraud-Detection/
├── app/                        # FastAPI application
│   ├── main.py                 # App setup, middleware, startup (creates DB tables, loads model)
│   ├── core/                   # Settings (.env), logging, API-key security
│   ├── db/session.py           # SQLAlchemy engine / session (SQLite)
│   ├── models/prediction.py    # ORM table `predictions`
│   ├── schemas/prediction.py   # Pydantic request / response models
│   ├── services/
│   │   ├── model_service.py    # Loads .keras model + scaler, runs inference
│   │   └── prediction_service.py  # Scoring + DB queries + statistics
│   └── api/v1/endpoints/       # health.py, model.py, predictions.py
├── artifacts/                  # Saved model, scaler, model_metadata.json
├── training/train.py           # Offline training script (not used by the API)
├── reports/evaluation_curves.png
├── data/                       # SQLite database file + datasets (git-ignored)
├── tests/                      # Pytest suite (in-memory SQLite, real model)
├── frontend/                   # React + TypeScript website (Vite, port 5173)
├── docs/                       # HOW_TO_RUN.md, API documentation, SRS, demo script
├── requirements.txt, requirements-dev.txt
└── .env.example
```

## Quick start (Windows)

Requires **Python 3.11–3.13**.

```bash
cd Credit-Card-Fraud-Detection

# 1. Virtual environment + dependencies (once)
python -m venv .venv
.venv\Scripts\activate            # Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt   # or requirements-dev.txt for tests + training

# 2. Configuration (once)
copy .env.example .env            # Linux/macOS: cp .env.example .env
#    then set API_KEYS=<your-secret-key> in .env

# 3. Run
uvicorn app.main:app --reload
```

Open **http://localhost:8000/docs** for interactive Swagger documentation. Click **Authorize** and enter your API key to try the endpoints.

On first start the database file `data/fraud_detection.db` and its table are created automatically.
To start from an empty database, stop the server and delete that file.
To browse the data, open the file with any SQLite viewer (for example *DB Browser for SQLite*).

## Endpoints

> Full frontend integration guide (types, examples, errors, client code): [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md). OpenAPI spec: [docs/openapi.json](docs/openapi.json).

All endpoints are under `/api/v1`. Every endpoint except health requires the `X-API-Key` header when `API_KEYS` is set.

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Liveness check |
| GET | `/health/ready` | Readiness: database reachable and model loaded (503 if not) |
| GET | `/model/info` | Model version, input features, architecture, training metrics |
| POST | `/model/reload` | Reload model and scaler from `artifacts/` without restarting |
| POST | `/predictions` | Score **one** transaction |
| POST | `/predictions/batch` | Score up to `MAX_BATCH_SIZE` transactions (JSON) |
| POST | `/predictions/upload-csv` | Score a CSV file. Optional `Class` column can be stored as ground truth |
| GET | `/predictions` | List with pagination and filters (`is_fraud`, `min_probability`, `batch_id`, `transaction_ref`, `has_feedback`, `date_from`, `date_to`) |
| GET | `/predictions/stats` | Totals, fraud rate, flagged amount, plus precision/recall from feedback |
| GET | `/predictions/export` | Download predictions as CSV |
| GET | `/predictions/{id}` | One prediction, including the input features |
| PATCH | `/predictions/{id}/feedback` | Record the confirmed outcome (`actual_is_fraud`) |
| DELETE | `/predictions/{id}` | Delete a prediction |

### Example request

```bash
curl -X POST http://localhost:8000/api/v1/predictions \
  -H "Content-Type: application/json" -H "X-API-Key: <your-key>" \
  -d '{
        "transaction_ref": "tx-1001",
        "threshold": 0.5,
        "features": {"Time": 406, "V1": -2.31, "V2": 1.95, "V3": -1.61, "V4": 3.99, "V5": -0.52,
                     "V6": -1.42, "V7": -2.53, "V8": 1.39, "V9": -2.77, "V10": -2.77, "V11": 3.20,
                     "V12": -2.89, "V13": -0.59, "V14": -4.28, "V15": 0.38, "V16": -1.14, "V17": -2.83,
                     "V18": -0.01, "V19": 0.41, "V20": 0.12, "V21": 0.51, "V22": -0.03, "V23": -0.46,
                     "V24": 0.32, "V25": 0.04, "V26": 0.17, "V27": 0.26, "V28": -0.14, "Amount": 0.0}
      }'
```

Response:

```json
{ "id": 1, "transaction_ref": "tx-1001", "fraud_probability": 0.944, "threshold": 0.5,
  "is_fraud": true, "risk_level": "high", "model_version": "1.0.0", "latency_ms": 8.7, "...": "..." }
```

## Configuration (`.env`)

| Variable | Default | Description |
|---|---|---|
| `ENVIRONMENT` | `development` | `production` refuses to start without `API_KEYS` |
| `API_KEYS` | *(empty)* | Comma-separated keys for `X-API-Key`. Empty disables auth |
| `DATABASE_URL` | `data/fraud_detection.db` | SQLite file location, e.g. `sqlite:///./data/fraud_detection.db` |
| `DEFAULT_THRESHOLD` | `0.5` | Probability at or above which a transaction is flagged as fraud |
| `MAX_BATCH_SIZE` / `MAX_UPLOAD_MB` | `1000` / `10` | Request size limits |
| `CORS_ORIGINS` | localhost:3000,5173 | Allowed frontend origins |

## Tests

```bash
pip install -r requirements-dev.txt
pytest
```
The tests use an in-memory SQLite database (your `data/` file is not touched) and the **real** saved model.

## Retraining (optional)

The API never retrains. To produce new artifacts, download the dataset into `data/` and run:

```bash
python training/train.py --data data/creditcard_short.csv
```
Then call `POST /api/v1/model/reload`, or restart the API.

## Important limitations

- **Input format:** the model needs the 30 features of the Kaggle/ULB dataset (`Time`, `V1`–`V28`, `Amount`). `V1`–`V28` are anonymised PCA components, so the API can only score transactions already in this format, not raw card data.
- **Feature order** is assumed to be the Kaggle column order. It is defined in `artifacts/model_metadata.json`.
- **Metrics:** the reported PR-AUC 0.74 / ROC-AUC 0.92 come from a down-sampled test set (about 11% fraud). Real-world precision will be lower. Use the feedback endpoint and `/predictions/stats` to measure live performance.
- **Security:** `scaler.joblib` is a pickle file. Only load artifacts from a trusted source.
