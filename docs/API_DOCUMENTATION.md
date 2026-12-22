# Fraud Detection API: Frontend Integration Guide

This document describes the complete backend API. Use it to build a frontend.
The machine-readable OpenAPI 3 spec is in [`openapi.json`](openapi.json) in this folder. While the server runs, the same spec is at `http://localhost:8000/openapi.json` and interactive docs are at `http://localhost:8000/docs`.

---

## 1. What the backend does

- It scores card transactions with a **pre-trained neural network** and returns the **probability of fraud** (0–1). It never retrains.
- Every prediction is **saved** in a local SQLite database, so the frontend can list, filter, inspect, export and delete past predictions.
- A user (fraud analyst) can record **feedback**: whether a prediction was really fraud. `/predictions/stats` then reports real precision, recall and accuracy.

### Input data format (important for forms)

Each transaction is **exactly 30 numbers** from the Kaggle "Credit Card Fraud" dataset:

| Field | Meaning | Rules |
|---|---|---|
| `Time` | Seconds since the first transaction in the dataset | number, `>= 0` |
| `V1` … `V28` | Anonymised PCA components (no business meaning) | any number, usually between -30 and 30 |
| `Amount` | Transaction amount | number, `>= 0` |

All 30 fields are **required**. Extra fields are **rejected** (422 error). Because V1–V28 are anonymised, users can't type in real card details. A good UI offers:
1. a **"Load sample"** button (see the sample data in section 8),
2. a **"Paste 30 comma-separated values"** text box,
3. a **CSV upload** for many transactions.

---

## 2. Connection basics

| Item | Value |
|---|---|
| Base URL (local) | `http://localhost:8000` |
| API prefix | `/api/v1` (all endpoints below start with it) |
| Content type | `application/json` (except CSV upload: `multipart/form-data`) |
| Auth header | `X-API-Key: <key>` on every endpoint except `/health*` |
| CORS allowed origins | `http://localhost:3000`, `http://localhost:5173` (React/Next and Vite default ports) |

**Running the backend:**
```
cd Credit-Card-Fraud-Detection
.venv\Scripts\activate
uvicorn app.main:app --reload
```

### Authentication / API key

- The key is set in the backend's `.env` file: the `API_KEYS=` line. It can hold several keys separated by commas.
- The frontend sends it in the header `X-API-Key`. Store it in a frontend env variable, e.g. `VITE_API_KEY` or `NEXT_PUBLIC_API_KEY`. **Never hard-code it in source files.**
- Wrong or missing key → `401 {"detail": "Invalid or missing API key"}`.
- If `API_KEYS` is empty, auth is disabled (development only).
- ⚠️ A key used from browser code is visible to anyone using the page. This is fine for a local or demo app. For a public deployment, put a server-side proxy or real user login in front of the API.

### Frontend `.env` example
```
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_API_KEY=<copy the value of API_KEYS from the backend .env>
```
(Use `NEXT_PUBLIC_` instead of `VITE_` for Next.js. Use one value only, not the comma list.)

To use a different frontend port, add it to `CORS_ORIGINS` in the backend `.env` (comma-separated) and restart the backend.

---

## 3. Data types (TypeScript)

```ts
export type FeatureName =
  | "Time" | "V1" | "V2" | "V3" | "V4" | "V5" | "V6" | "V7" | "V8" | "V9" | "V10"
  | "V11" | "V12" | "V13" | "V14" | "V15" | "V16" | "V17" | "V18" | "V19" | "V20"
  | "V21" | "V22" | "V23" | "V24" | "V25" | "V26" | "V27" | "V28" | "Amount";

/** Exactly these 30 keys, in this order. */
export const FEATURE_NAMES: FeatureName[] = [
  "Time", ...Array.from({ length: 28 }, (_, i) => `V${i + 1}` as FeatureName), "Amount",
];

export type TransactionFeatures = Record<FeatureName, number>;

export type RiskLevel = "low" | "medium" | "high";      // low < 0.3 <= medium < 0.7 <= high
export type PredictionSource = "single" | "batch" | "csv";

export interface PredictionRequest {
  features: TransactionFeatures;
  transaction_ref?: string | null;  // your own id, max 64 chars
  threshold?: number | null;        // 0..1, overrides server default (0.5)
}

export interface BatchPredictionRequest {
  transactions: PredictionRequest[];  // 1..1000 items
  threshold?: number | null;          // used for items without their own threshold
}

export interface FeedbackRequest {
  actual_is_fraud: boolean;
  note?: string | null;               // max 2000 chars
}

export interface Prediction {
  id: number;
  transaction_ref: string | null;
  batch_id: string | null;            // UUID, set for batch / csv
  source: PredictionSource;
  fraud_probability: number;          // 0..1
  threshold: number;                  // threshold used for this decision
  is_fraud: boolean;                  // fraud_probability >= threshold
  risk_level: RiskLevel;              // based on probability only, not threshold
  model_version: string;
  latency_ms: number;                 // model time per transaction
  actual_is_fraud: boolean | null;    // analyst feedback (null = none yet)
  feedback_note: string | null;
  feedback_at: string | null;         // UTC datetime, see "Dates" below
  created_at: string;                 // UTC datetime
}

export interface PredictionDetail extends Prediction {
  features: TransactionFeatures;
}

export interface BatchPredictionResponse {
  batch_id: string;
  count: number;
  fraud_count: number;
  predictions: Prediction[];
}

export interface PaginatedPredictions {
  total: number;      // total matching rows (for page count)
  page: number;
  page_size: number;  // actual size used (max 200)
  items: Prediction[];
}

export interface StatsResponse {
  total_predictions: number;
  flagged_fraud: number;
  flagged_fraud_rate: number;           // 0..1
  average_fraud_probability: number | null;
  total_amount_flagged: number;
  with_feedback: number;
  confusion: {
    true_positive: number; false_positive: number;
    true_negative: number; false_negative: number;
  };
  precision: number | null;  // null until there is enough feedback
  recall: number | null;
  accuracy: number | null;
}

export interface ModelInfo {
  model_version: string;
  framework: string;
  input_features: FeatureName[];
  n_features: number;            // 30
  default_threshold: number;     // 0.5
  architecture: Record<string, unknown>[];
  trained_metrics: { pr_auc?: number; roc_auc?: number; source?: string };
  notes: string[];
}

export interface Health { status: "ok"; version: string; environment: string }
export interface Readiness { status: "ready" | "not_ready"; database: "ok" | "unavailable"; model_loaded: boolean }
```

**Dates:** `created_at` and `feedback_at` are **UTC without a timezone suffix**, e.g. `"2026-12-22T10:20:48.190425"`. Parse them as UTC: `new Date(value + "Z")`. When sending `date_from` / `date_to` filters, send UTC ISO strings without `Z`, e.g. `2026-12-22T00:00:00`.

---

## 4. Endpoints

All paths are relative to `http://localhost:8000/api/v1`. 🔒 means the `X-API-Key` header is required.

| # | Method | Path | Auth | Purpose |
|---|---|---|---|---|
| 1 | GET | `/health` | – | Is the server up? |
| 2 | GET | `/health/ready` | – | Database and model ready? |
| 3 | GET | `/model/info` | 🔒 | Model details, feature list, metrics |
| 4 | POST | `/model/reload` | 🔒 | Reload model files from disk (admin) |
| 5 | POST | `/predictions` | 🔒 | Score one transaction |
| 6 | POST | `/predictions/batch` | 🔒 | Score up to 1000 transactions (JSON) |
| 7 | POST | `/predictions/upload-csv` | 🔒 | Score a CSV file |
| 8 | GET | `/predictions` | 🔒 | List / filter / paginate history |
| 9 | GET | `/predictions/stats` | 🔒 | Dashboard numbers |
| 10 | GET | `/predictions/export` | 🔒 | Download history as CSV |
| 11 | GET | `/predictions/{id}` | 🔒 | One prediction including its 30 inputs |
| 12 | PATCH | `/predictions/{id}/feedback` | 🔒 | Mark as really fraud / genuine |
| 13 | DELETE | `/predictions/{id}` | 🔒 | Delete a prediction |

---

### 4.1 `GET /health`
Liveness check. No auth.
```json
200 → { "status": "ok", "version": "1.0.0", "environment": "development" }
```

### 4.2 `GET /health/ready`
Use it to show a "backend online / offline" badge. No auth.
```json
200 → { "status": "ready", "database": "ok", "model_loaded": true }
503 → { "status": "not_ready", "database": "ok", "model_loaded": false }
```

### 4.3 `GET /model/info` 🔒
For an "About the model" page. `input_features` gives the field order for forms.
```json
200 → {
  "model_version": "1.0.0",
  "framework": "TensorFlow / Keras 3 (saved with Keras 3.15.1)",
  "input_features": ["Time", "V1", "...", "V28", "Amount"],
  "n_features": 30,
  "default_threshold": 0.5,
  "architecture": [ { "layer": "Input", "shape": 30 }, { "layer": "Dense", "units": 64, "init": "he_normal" }, "..." ],
  "trained_metrics": { "pr_auc": 0.7431, "roc_auc": 0.9213, "source": "reports/evaluation_curves.png" },
  "notes": [ "Feature order assumed to match ...", "V1-V28 are anonymised ...", "Reported metrics come from ..." ]
}
```

### 4.4 `POST /model/reload` 🔒
Admin action: reloads the model and scaler files from disk. No body. Returns the same body as `/model/info`. `500` if loading fails; the old model keeps working.

### 4.5 `POST /predictions` 🔒: score one transaction
Request:
```json
{
  "transaction_ref": "tx-1001",
  "threshold": 0.5,
  "features": {
    "Time": 406, "V1": -2.3122, "V2": 1.952, "V3": -1.6099, "V4": 3.9979, "V5": -0.5222,
    "V6": -1.4265, "V7": -2.5374, "V8": 1.3917, "V9": -2.7701, "V10": -2.7723, "V11": 3.202,
    "V12": -2.8999, "V13": -0.5952, "V14": -4.2893, "V15": 0.3897, "V16": -1.1407, "V17": -2.8301,
    "V18": -0.0168, "V19": 0.417, "V20": 0.1269, "V21": 0.5172, "V22": -0.035, "V23": -0.4652,
    "V24": 0.3202, "V25": 0.0445, "V26": 0.1778, "V27": 0.2611, "V28": -0.1433, "Amount": 0.0
  }
}
```
`transaction_ref` and `threshold` are optional.

Response `201`: a `Prediction`:
```json
{
  "id": 1, "transaction_ref": "tx-1001", "batch_id": null, "source": "single",
  "fraud_probability": 0.944, "threshold": 0.5, "is_fraud": true, "risk_level": "high",
  "model_version": "1.0.0", "latency_ms": 8.7,
  "actual_is_fraud": null, "feedback_note": null, "feedback_at": null,
  "created_at": "2026-12-22T10:20:48.190425"
}
```

### 4.6 `POST /predictions/batch` 🔒: score many (JSON)
Request: `{ "threshold": 0.5, "transactions": [ { "features": {...}, "transaction_ref": "a" }, { "features": {...} } ] }`

- 1 to 1000 items. More than 1000 → `413`.
- Each item may have its own `threshold`.

Response `201`:
```json
{ "batch_id": "6f1c…-uuid", "count": 2, "fraud_count": 1, "predictions": [ Prediction, Prediction ] }
```

### 4.7 `POST /predictions/upload-csv` 🔒: score a CSV file
- Body: `multipart/form-data` with a field named **`file`** (a `.csv`, UTF-8, max **10 MB**).
- Query parameters (optional):
  - `threshold` (0–1);
  - `use_class_as_feedback` (`true`/`false`, default `false`).
- CSV rules:
  - It needs a header row with all 30 feature columns, in any order.
  - Optional column `transaction_ref`.
  - Optional column `Class` (0/1). When `use_class_as_feedback=true`, `Class` is saved as the true outcome, so `/stats` immediately shows real precision and recall. This is ideal for uploading labelled test data from the Kaggle CSV.

```
Time,V1,V2,...,V28,Amount,Class
0,-1.3598,-0.0728,...,-0.0211,149.62,0
406,-2.3122,1.952,...,-0.1433,0.0,1
```

```ts
const form = new FormData();
form.append("file", fileInput.files[0]);
await fetch(`${BASE}/predictions/upload-csv?use_class_as_feedback=true`, {
  method: "POST", headers: { "X-API-Key": KEY }, body: form,   // do NOT set Content-Type manually
});
```
Response `201`: same shape as batch (`BatchPredictionResponse`, `source: "csv"`).

Errors:
- `413`: the file is too large.
- `400`: the file is not UTF-8.
- `422`: missing columns (`detail` is a string), or invalid rows. For invalid rows, `detail` looks like this:
  ```json
  { "detail": { "message": "Invalid rows in CSV", "errors": [ { "line": 5, "error": "1 validation error for TransactionFeatures" } ] } }
  ```

### 4.8 `GET /predictions` 🔒: history list
Query parameters (all optional):

| Param | Type | Notes |
|---|---|---|
| `page` | int ≥ 1 | default 1 |
| `page_size` | int ≥ 1 | default 50, silently capped at 200 |
| `is_fraud` | bool | `true` / `false` |
| `min_probability` | float 0–1 | e.g. `0.7` for high-risk only |
| `batch_id` | string | rows from one batch / CSV upload |
| `transaction_ref` | string | exact match |
| `has_feedback` | bool | `false` = items still awaiting review |
| `date_from`, `date_to` | datetime | UTC ISO, inclusive |

Sorted newest first. Response `200`: `PaginatedPredictions`. Page count = `Math.ceil(total / page_size)`.

### 4.9 `GET /predictions/stats` 🔒: dashboard
Optional `date_from`, `date_to`.
```json
200 → {
  "total_predictions": 120, "flagged_fraud": 14, "flagged_fraud_rate": 0.1167,
  "average_fraud_probability": 0.1832, "total_amount_flagged": 2530.4,
  "with_feedback": 40,
  "confusion": { "true_positive": 9, "false_positive": 3, "true_negative": 26, "false_negative": 2 },
  "precision": 0.75, "recall": 0.8182, "accuracy": 0.875
}
```
`precision`, `recall` and `accuracy` are `null` until there is matching feedback. Show "—" in that case.

### 4.10 `GET /predictions/export` 🔒: CSV download
Optional filters: `is_fraud`, `batch_id`, `date_from`, `date_to`. Returns at most 50,000 rows, as `text/csv` with these columns:
`id, transaction_ref, batch_id, source, fraud_probability, threshold, is_fraud, risk_level, amount, model_version, actual_is_fraud, created_at`

A plain `<a href>` link can't send the API-key header, so download with fetch and a blob:
```ts
const res = await fetch(`${BASE}/predictions/export?is_fraud=true`, { headers: { "X-API-Key": KEY } });
const url = URL.createObjectURL(await res.blob());
Object.assign(document.createElement("a"), { href: url, download: "predictions.csv" }).click();
URL.revokeObjectURL(url);
```

### 4.11 `GET /predictions/{id}` 🔒: detail
Response `200`: `PredictionDetail` (a `Prediction` plus `features` with all 30 inputs). Unknown id → `404 {"detail": "Prediction 99 not found"}`.

### 4.12 `PATCH /predictions/{id}/feedback` 🔒: analyst review
Request: `{ "actual_is_fraud": true, "note": "Confirmed by cardholder" }`
Response `200`: the updated `Prediction` (`actual_is_fraud`, `feedback_note` and `feedback_at` are filled). Calling it again overwrites the previous feedback. `404` if the id is unknown.

### 4.13 `DELETE /predictions/{id}` 🔒
Response `204` with an empty body. `404` if the id is unknown.

---

## 5. Errors

All errors are JSON with a `detail` field.

| Status | When | `detail` shape |
|---|---|---|
| 400 | CSV not UTF-8 | string |
| 401 | Missing / wrong `X-API-Key` | `"Invalid or missing API key"` |
| 404 | Prediction id not found | string |
| 413 | Batch > 1000 items or file > 10 MB | string |
| 422 | Validation error (missing field, negative Amount, extra field, wrong type) | **array** (FastAPI format, below), or string / object for CSV |
| 500 | Unexpected server error | `"Internal server error"` |
| 503 | Model not loaded | `"Model is not loaded"` |

FastAPI validation format (`422`):
```json
{ "detail": [ { "type": "missing", "loc": ["body", "features", "V5"], "msg": "Field required", "input": {...} } ] }
```
To highlight a form field, use the last item of `loc` (e.g. `"V5"`). Because `detail` can be a string, an array or an object, write one helper that turns any of them into a readable message.

---

## 6. Minimal API client (TypeScript)

```ts
const BASE = import.meta.env.VITE_API_BASE_URL;   // http://localhost:8000/api/v1
const KEY  = import.meta.env.VITE_API_KEY;

export class ApiError extends Error {
  constructor(public status: number, public detail: unknown) { super(formatDetail(detail)); }
}

function formatDetail(d: unknown): string {
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((e: any) => `${e.loc?.at(-1)}: ${e.msg}`).join("; ");
  if (d && typeof d === "object" && "message" in d) return String((d as any).message);
  return "Request failed";
}

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isForm = init.body instanceof FormData;
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { "X-API-Key": KEY, ...(isForm ? {} : { "Content-Type": "application/json" }), ...init.headers },
  });
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body.detail);
  return body as T;
}

export const Api = {
  ready:      () => api<Readiness>("/health/ready"),
  modelInfo:  () => api<ModelInfo>("/model/info"),
  predict:    (req: PredictionRequest) => api<Prediction>("/predictions", { method: "POST", body: JSON.stringify(req) }),
  batch:      (req: BatchPredictionRequest) => api<BatchPredictionResponse>("/predictions/batch", { method: "POST", body: JSON.stringify(req) }),
  uploadCsv:  (file: File, useClass = false, threshold?: number) => {
    const f = new FormData(); f.append("file", file);
    const q = new URLSearchParams({ use_class_as_feedback: String(useClass), ...(threshold != null ? { threshold: String(threshold) } : {}) });
    return api<BatchPredictionResponse>(`/predictions/upload-csv?${q}`, { method: "POST", body: f });
  },
  list:       (params: Record<string, string | number | boolean> = {}) =>
                api<PaginatedPredictions>(`/predictions?${new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]))}`),
  get:        (id: number) => api<PredictionDetail>(`/predictions/${id}`),
  stats:      () => api<StatsResponse>("/predictions/stats"),
  feedback:   (id: number, body: FeedbackRequest) => api<Prediction>(`/predictions/${id}/feedback`, { method: "PATCH", body: JSON.stringify(body) }),
  remove:     (id: number) => api<void>(`/predictions/${id}`, { method: "DELETE" }),
};
```

---

## 7. Suggested frontend screens

1. **Dashboard:** cards from `/predictions/stats`: total, flagged, fraud rate, amount flagged, precision, recall. Add a backend status badge from `/health/ready` and a table of the latest 10 predictions (`/predictions?page_size=10`).
2. **New check:**
   - Inputs: the 30-field form (grouped `Time`, `Amount`, then V1–V28 in a collapsible grid), a "Load genuine sample" / "Load fraud sample" button, a paste-30-values box, and a threshold slider (0–1, default 0.5).
   - Result: the probability as a gauge or bar, a risk badge (low = green, medium = amber, high = red) and a FRAUD / GENUINE label.
3. **Batch / CSV upload:** drag-and-drop a CSV, a "use Class column as feedback" checkbox, and a results table with a fraud count. Link to the history page filtered by `batch_id`.
4. **History:** a paginated table with filters (fraud only, minimum probability, awaiting review, date range) and an export button.
5. **Prediction detail / review:** all 30 inputs, the result, "Mark as fraud" / "Mark as genuine" buttons plus a note (PATCH feedback), and a delete button with confirmation.
6. **Model info:** version, architecture list, training metrics and notes from `/model/info`.

---

## 8. Sample data (for "Load sample" buttons and testing)

Genuine transaction (dataset row 1, `Class = 0`):
```json
{"Time":0,"V1":-1.3598,"V2":-0.0728,"V3":2.5363,"V4":1.3782,"V5":-0.3383,"V6":0.4624,"V7":0.2396,"V8":0.0987,"V9":0.3638,"V10":0.0908,"V11":-0.5516,"V12":-0.6178,"V13":-0.9914,"V14":-0.3112,"V15":1.4682,"V16":-0.4704,"V17":0.208,"V18":0.0258,"V19":0.404,"V20":0.2514,"V21":-0.0183,"V22":0.2778,"V23":-0.1105,"V24":0.0669,"V25":0.1285,"V26":-0.1891,"V27":0.1336,"V28":-0.0211,"Amount":149.62}
```
Fraud transaction (`Class = 1`):
```json
{"Time":406,"V1":-2.3122,"V2":1.952,"V3":-1.6099,"V4":3.9979,"V5":-0.5222,"V6":-1.4265,"V7":-2.5374,"V8":1.3917,"V9":-2.7701,"V10":-2.7723,"V11":3.202,"V12":-2.8999,"V13":-0.5952,"V14":-4.2893,"V15":0.3897,"V16":-1.1407,"V17":-2.8301,"V18":-0.0168,"V19":0.417,"V20":0.1269,"V21":0.5172,"V22":-0.035,"V23":-0.4652,"V24":0.3202,"V25":0.0445,"V26":0.1778,"V27":0.2611,"V28":-0.1433,"Amount":0.0}
```
Observed scores: the fraud sample ≈ **0.94** (high). The genuine sample ≈ **0.62** (medium, and flagged at threshold 0.5). The model leans towards fraud, so the UI should make the threshold easy to adjust.

---

## 9. Notes for the frontend

- Numbers: show `fraud_probability` as a percentage (`(p * 100).toFixed(1) + "%"`).
- `risk_level` depends only on the probability. `is_fraud` depends on the threshold. Show both.
- The backend has **no user accounts**: one shared API key. Add login only if the backend gets it later.
- The response headers `X-Request-ID` and `X-Process-Time-Ms` exist but browsers can't read them (CORS doesn't expose them). Don't rely on them.
- There is no streaming and no WebSocket. Refresh dashboards by polling (e.g. every 10–30 s) or after each action.
