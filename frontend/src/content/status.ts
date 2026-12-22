/**
 * The "Project status" tab of /docs: what is really built, checked against the project
 * files on 22 Dec 2026. Live model details come from GET /model/info, not from here.
 */
import type { DocSection } from './types'

/** Boxes of the "What is built" diagram, left to right. */
export const BUILT_DIAGRAM = [
  {
    title: 'React website',
    detail: 'React, TypeScript and Vite. The pages you are using now.',
  },
  {
    title: 'Vite proxy',
    detail: 'Forwards /api requests and adds the API key on the server side.',
  },
  {
    title: 'FastAPI backend',
    detail: 'Python REST API with 13 endpoints under /api/v1.',
  },
] as const

/** The two parts the backend uses, shown under the backend box. */
export const BUILT_DIAGRAM_BACKEND = [
  {
    title: 'Neural network',
    detail: 'Pre-trained TensorFlow / Keras model with a StandardScaler, loaded once at startup.',
  },
  {
    title: 'SQLite database',
    detail: 'One local file (data/fraud_detection.db) that stores every prediction.',
  },
] as const

export const STATUS_INTRO: DocSection = {
  id: 'status-built',
  title: 'What is built',
  level: 1,
  blocks: [
    {
      type: 'p',
      text: 'This version runs on one computer. The **React** website sends each transaction to a **FastAPI** backend. The backend scales the 30 values, scores them with a pre-trained **neural network** and saves the result in a **SQLite** database. The dashboard, history and feedback pages read those saved results.',
    },
  ],
}

/** "Planned in the SRS" against "Current version". Unbuilt items are marked Future work. */
export const STATUS_ROWS: { item: string; planned: string; current: string; status: string }[] = [
  {
    item: 'Login',
    planned:
      'Firebase Authentication with email and password, JWT sessions and MFA (3.2.2, S-1, S-6).',
    current:
      'No user accounts. The backend checks one shared API key (X-API-Key), which the development server adds to each request.',
    status: 'Future work',
  },
  {
    item: 'Roles',
    planned: 'Role-based access: analysts submit and view, admins see system-wide metrics (S-2).',
    current: 'No roles. Everyone who can open the website sees every page.',
    status: 'Future work',
  },
  {
    item: 'Firestore',
    planned: 'Firebase Firestore stores transactions and flagged results (3.1.3, 3.2.3).',
    current:
      'A local SQLite file (data/fraud_detection.db) stores every prediction and its feedback.',
    status: 'Future work',
  },
  {
    item: 'Retraining',
    planned: 'Administrators retrain the model; continuous retraining (2.3, 3.6).',
    current:
      'The backend never retrains. An offline script (training/train.py) can produce new model files by hand.',
    status: 'Future work',
  },
  {
    item: 'Email alerts',
    planned: 'An alert system that sends emails and pushes alerts to the dashboard (3.2.5, 3.4).',
    current:
      'No emails or notifications. Transactions marked as fraud appear in "Recent fraud" on the dashboard.',
    status: 'Future work',
  },
  {
    item: 'Docker',
    planned: 'The whole system packaged in Docker containers (M-3, PO-2).',
    current: 'No Docker files. The backend and the website are started directly on Windows.',
    status: 'Future work',
  },
  {
    item: 'Azure',
    planned: 'Hosting, auto-scaling and monitoring on Microsoft Azure (2.4, P-5, M-4).',
    current: 'Runs locally on localhost. Nothing is deployed to Azure.',
    status: 'Future work',
  },
  {
    item: 'ROC curve report',
    planned:
      'A "Generate Model Report" action showing the confusion matrix and ROC curve (3.2.4, UC-02).',
    current:
      'Not in the website. The ROC-AUC and PR-AUC from training are shown in "Model details" above; the curves exist only as an image from training (reports/evaluation_curves.png).',
    status: 'Future work',
  },
]
