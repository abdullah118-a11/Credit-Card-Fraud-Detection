# Demo script: Intelligent Credit Card Fraud Detection System

A 5-minute presentation plan with exact clicks, followed by short, honest answers to likely questions.

## Before the presentation (not timed)

1. Start the backend from the repository folder: `.venv\Scripts\activate`,
   `uvicorn app.main:app --reload`.
2. Start the frontend in a second terminal: `cd frontend`, `npm run dev`. (Full steps: docs/HOW_TO_RUN.md.)
3. Open http://localhost:5173 in a browser window at full width. Close other tabs.
4. Check that the top bar says **Online**.
5. Optional: run one fraud check beforehand, so the dashboard and history are not empty.
   Every check is saved, so the numbers you show are real.

## The 5 minutes

### 0:00–0:45: Home (`/`)

- Say: "This is a website for a neural network that scores credit card transactions for fraud.
  The backend is FastAPI, the model is a Keras neural network, and results are stored in SQLite."
- Point at **Example result** on the right: "This is the documented fraud sample from the API
  documentation. It is an example, not a live check; I will run a real one next."
- Scroll to **How it works** and read the four steps out loud.

### 0:45–2:15: Run a real check (`/check`)

1. Click **Try a check** in the hero.
2. Click **Load fraud sample**. The 30 input fields fill in.
3. Click **Check transaction**.
4. Point at the result: the probability gauge, the **Decision** badge and the **Risk** badge.
   Say: "Risk level depends only on the probability. The decision depends on the threshold.
   That is why they are shown separately."
5. Click **Load genuine sample**, then **Check transaction**. It is also marked as fraud (about 61.8%).
   Say: "This is a real limitation of the model, and I will come back to it."
6. Drag the **Threshold** slider to about 0.70 and click **Check transaction** again. The decision
   changes to genuine, while the risk level stays the same.

### 2:15–3:15: Dashboard (`/dashboard`)

1. Click **Dashboard** in the top menu.
2. Say: "Every number here comes from the backend's statistics endpoint. Nothing is hard-coded."
3. Point at the totals, **Last 7 days**, **Risk levels** and **Recent fraud**.
4. In **Latest checks**, click the newest row.

### 3:15–4:15: History and feedback (`/history`, `/history/:id`)

1. On the detail page, show the summary (threshold used, model version, time) and **Input values**.
2. Under **Was this prediction correct?**, click **It was genuine** for the genuine sample.
   Say: "An analyst can record the true outcome. It is saved with the prediction, and the
   backend's statistics endpoint uses it to calculate real precision and recall."
3. Click **Back to history**. Click the **Fraud** tab, then the **Genuine** tab, to show the filter.

### 4:15–5:00: Documentation (`/docs`)

1. Click **Docs**. Show the **SRS** tab and click one diagram to enlarge it, then press Escape.
2. Click **Project status**. Show the diagram of what is built and the **Model details**
   (architecture and training metrics, loaded from the backend).
3. Scroll to the **Planned in the SRS** table and say: "These items are planned in the SRS but not built yet.
   They are listed as future work."
4. Close with one sentence: "The core pipeline is working end to end. The table shows what comes next."

## Likely questions and honest answers

**Why SQLite and not Firestore, as the SRS planned?**
SQLite is a single file, needs no server or account, and runs the same on any laptop. That is the
right fit for a local prototype. Moving to Firestore or another hosted database is listed as future work.

**Why is there no login?**
Login and user roles were outside the scope of this version. The backend is protected with one
shared API key, which the development server adds to each request, so the key never reaches the
browser. User accounts and roles are future work.

**Why is the genuine sample flagged as fraud?**
The model gives it about 0.62, which is above the default threshold of 0.5. The model leans
towards fraud, partly because it was trained on a down-sampled set with about 11% fraud, far more
than in real life. Its risk level is medium, not high. Raising the threshold changes the decision,
which is why the threshold can be adjusted and risk and decision are shown separately.

**How accurate is the model?**
From training: ROC-AUC 0.9213 and PR-AUC 0.7431 on a down-sampled test set (shown under
**Project status**). Real-world precision will be lower, because real fraud is much rarer.
The backend can also report live precision and recall from recorded feedback, but this
website does not display them yet.

**What are V1 to V28?**
Anonymised PCA components from the Kaggle credit card dataset. The bank removed the original
features for privacy, so the model can only score transactions already in this format.

**Does the model learn from feedback?**
No. Feedback is stored and used to measure performance, but the backend never retrains.
Retraining is done offline with the training script and is listed as future work.

**Is it deployed online?**
No. It runs locally. Docker and Azure hosting are future work.

**Are any numbers on the website made up?**
No. Every figure comes from the backend or from the SRS. The only fixed example is the Home page
preview, which is labelled "Example result" and copied from the API documentation.
