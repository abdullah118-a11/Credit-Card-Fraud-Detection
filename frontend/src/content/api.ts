/**
 * The API tab of /docs, summarised from docs/API_DOCUMENTATION.md.
 * Never put a real API key here: examples use the placeholder <your key>.
 */
import type { Block, DocSection } from './types'

interface Endpoint {
  n: number
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  path: string
  auth: boolean
  purpose: string
  example: string
}

const FRAUD_FEATURES = '"Time": 406, "V1": -2.3122, "V2": 1.952, … "V28": -0.1433, "Amount": 0.0'

const ENDPOINTS: Endpoint[] = [
  {
    n: 1,
    method: 'GET',
    path: '/health',
    auth: false,
    purpose: 'Is the server up?',
    example: '200 → { "status": "ok", "version": "1.0.0", "environment": "development" }',
  },
  {
    n: 2,
    method: 'GET',
    path: '/health/ready',
    auth: false,
    purpose:
      'Are the database and the model ready? This app uses it for the Online / Offline badge.',
    example:
      '200 → { "status": "ready", "database": "ok", "model_loaded": true }\n503 → { "status": "not_ready", "database": "ok", "model_loaded": false }',
  },
  {
    n: 3,
    method: 'GET',
    path: '/model/info',
    auth: true,
    purpose: 'Model details, feature list and training metrics.',
    example:
      '200 → {\n  "model_version": "1.0.0",\n  "framework": "TensorFlow / Keras 3 (saved with Keras 3.15.1)",\n  "n_features": 30,\n  "default_threshold": 0.5,\n  "trained_metrics": { "pr_auc": 0.7431, "roc_auc": 0.9213, … },\n  …\n}',
  },
  {
    n: 4,
    method: 'POST',
    path: '/model/reload',
    auth: true,
    purpose:
      'Admin action: reload the model and scaler files from disk. No body. Returns the same body as /model/info. Not used by this website.',
    example: '200 → (same as /model/info)\n500 → loading failed; the old model keeps working',
  },
  {
    n: 5,
    method: 'POST',
    path: '/predictions',
    auth: true,
    purpose:
      'Score one transaction and save the result. transaction_ref and threshold are optional.',
    example: `POST { "transaction_ref": "tx-1001", "threshold": 0.5,\n       "features": { ${FRAUD_FEATURES} } }\n\n201 → { "id": 1, "fraud_probability": 0.944, "threshold": 0.5, "is_fraud": true,\n        "risk_level": "high", "model_version": "1.0.0", "latency_ms": 8.7, … }`,
  },
  {
    n: 6,
    method: 'POST',
    path: '/predictions/batch',
    auth: true,
    purpose: 'Score 1 to 1000 transactions sent as JSON. Not used by this website.',
    example:
      'POST { "threshold": 0.5, "transactions": [ { "features": {…} }, … ] }\n\n201 → { "batch_id": "…", "count": 2, "fraud_count": 1, "predictions": [ … ] }',
  },
  {
    n: 7,
    method: 'POST',
    path: '/predictions/upload-csv',
    auth: true,
    purpose:
      'Score a CSV file (multipart field "file", UTF-8, at most 10 MB). Not used by this website.',
    example:
      'Time,V1,V2,...,V28,Amount,Class\n0,-1.3598,-0.0728,...,-0.0211,149.62,0\n\n201 → same shape as /predictions/batch',
  },
  {
    n: 8,
    method: 'GET',
    path: '/predictions',
    auth: true,
    purpose:
      'History, newest first. Optional filters: page, page_size (max 200), is_fraud, min_probability, batch_id, transaction_ref, has_feedback, date_from, date_to.',
    example:
      'GET /predictions?is_fraud=true&page=1&page_size=20\n\n200 → { "total": 14, "page": 1, "page_size": 20, "items": [ … ] }',
  },
  {
    n: 9,
    method: 'GET',
    path: '/predictions/stats',
    auth: true,
    purpose: 'Totals for the dashboard. Optional date_from and date_to.',
    example:
      '200 → { "total_predictions": 120, "flagged_fraud": 14, "flagged_fraud_rate": 0.1167,\n        "with_feedback": 40, "precision": 0.75, "recall": 0.8182, "accuracy": 0.875, … }',
  },
  {
    n: 10,
    method: 'GET',
    path: '/predictions/export',
    auth: true,
    purpose: 'Download the history as CSV (at most 50,000 rows). Not used by this website.',
    example:
      'GET /predictions/export?is_fraud=true\n\n200 → text/csv\nid,transaction_ref,batch_id,source,fraud_probability,threshold,is_fraud,…',
  },
  {
    n: 11,
    method: 'GET',
    path: '/predictions/{id}',
    auth: true,
    purpose: 'One prediction including its 30 input values.',
    example:
      '200 → { "id": 1, "fraud_probability": 0.944, …, "features": { "Time": 406, "V1": -2.3122, … } }\n404 → { "detail": "Prediction 99 not found" }',
  },
  {
    n: 12,
    method: 'PATCH',
    path: '/predictions/{id}/feedback',
    auth: true,
    purpose:
      'Record whether the prediction was really fraud. Calling it again overwrites the earlier answer.',
    example:
      'PATCH { "actual_is_fraud": true }\n\n200 → the updated prediction, with actual_is_fraud and feedback_at filled',
  },
  {
    n: 13,
    method: 'DELETE',
    path: '/predictions/{id}',
    auth: true,
    purpose: 'Delete a prediction. Not used by this website.',
    example: '204 → empty body\n404 → unknown id',
  },
]

const endpointBlocks: Block[] = [
  {
    type: 'p',
    text: 'All paths start with **/api/v1**. Endpoints marked "API key" need the **X-API-Key** header.',
  },
  {
    type: 'table',
    caption: 'All 13 endpoints',
    head: ['#', 'Method', 'Path', 'Auth', 'Purpose'],
    rows: ENDPOINTS.map((e) => [
      String(e.n),
      e.method,
      e.path,
      e.auth ? 'API key' : 'None',
      e.purpose,
    ]),
  },
  ...ENDPOINTS.flatMap((e): Block[] => [
    { type: 'h', text: `${e.n}. ${e.method} ${e.path}` },
    { type: 'p', text: e.purpose },
    { type: 'code', text: e.example },
  ]),
]

export const API_SECTIONS: DocSection[] = [
  {
    id: 'api-overview',
    title: 'Overview',
    level: 1,
    blocks: [
      {
        type: 'list',
        items: [
          'The backend scores card transactions with a **pre-trained neural network** and returns the **probability of fraud** (0–1). It never retrains.',
          'Every prediction is **saved** in a local SQLite database, so past predictions can be listed, inspected and reviewed.',
          'A fraud analyst can record **feedback**: whether a prediction was really fraud.',
          '**risk_level** depends only on the probability (low below 0.3, medium from 0.3, high from 0.7). **is_fraud** depends on the threshold. They are shown separately.',
        ],
      },
      {
        type: 'table',
        caption: 'Connection',
        head: ['Item', 'Value'],
        rows: [
          ['Base URL (local)', 'http://localhost:8000'],
          ['API prefix', '/api/v1'],
          ['Content type', 'application/json (CSV upload: multipart/form-data)'],
          ['Auth header', 'X-API-Key: <your key> on every endpoint except /health'],
        ],
      },
      {
        type: 'p',
        text: 'This website never puts the key in the browser. The Vite development server forwards **/api** requests to the backend and adds the key on the server side.',
      },
    ],
  },
  {
    id: 'api-input',
    title: 'Input format',
    level: 1,
    blocks: [
      {
        type: 'p',
        text: 'Each transaction is **exactly 30 numbers** from the Kaggle "Credit Card Fraud" dataset. All 30 fields are required, and extra fields are rejected.',
      },
      {
        type: 'table',
        head: ['Field', 'Meaning', 'Rules'],
        rows: [
          ['Time', 'Seconds since the first transaction in the dataset', 'number, >= 0'],
          [
            'V1 … V28',
            'Anonymised PCA components (no business meaning)',
            'any number, usually between -30 and 30',
          ],
          ['Amount', 'Transaction amount', 'number, >= 0'],
        ],
      },
    ],
  },
  { id: 'api-endpoints', title: 'Endpoints', level: 1, blocks: endpointBlocks },
  {
    id: 'api-errors',
    title: 'Errors',
    level: 1,
    blocks: [
      { type: 'p', text: 'All errors are JSON with a **detail** field.' },
      {
        type: 'table',
        head: ['Status', 'When', 'detail'],
        rows: [
          ['400', 'CSV not UTF-8', 'string'],
          ['401', 'Missing or wrong X-API-Key', '"Invalid or missing API key"'],
          ['404', 'Prediction id not found', 'string'],
          ['413', 'Batch over 1000 items or file over 10 MB', 'string'],
          [
            '422',
            'Validation error (missing field, negative Amount, extra field, wrong type)',
            'array (FastAPI format), or string / object for CSV',
          ],
          ['500', 'Unexpected server error', '"Internal server error"'],
          ['503', 'Model not loaded', '"Model is not loaded"'],
        ],
      },
      {
        type: 'code',
        text: '422 → { "detail": [ { "type": "missing", "loc": ["body", "features", "V5"], "msg": "Field required" } ] }',
      },
      {
        type: 'p',
        text: 'The check page uses the last item of **loc** (for example "V5") to highlight the field.',
      },
    ],
  },
]
