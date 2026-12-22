# How to run the project

This guide takes you from an empty computer to the running website, one command at a time.
Run the commands in the order shown. Windows commands are given first. Where macOS or Linux is
different, the command is shown underneath.

The project has two parts, and both must be running at the same time:

| Part | Folder | What it is | Address |
| --- | --- | --- | --- |
| Backend | repository root | FastAPI server with the neural network and a SQLite database | http://localhost:8000 |
| Frontend | `frontend/` | React website | http://localhost:5173 |

You open only the website. It sends its requests to the backend for you.

---

## Step 1: Install the tools (once per computer)

Install these three programs. If you already have them, check the versions in step 2.

| Tool | Version | Download |
| --- | --- | --- |
| Git | any recent version | https://git-scm.com/downloads |
| Python | **3.11, 3.12 or 3.13** (tested with 3.13) | https://www.python.org/downloads/ |
| Node.js | **22 LTS** (or 20.19 or newer) | https://nodejs.org/ |

When you install Python on Windows, tick **"Add python.exe to PATH"** on the first screen.

After installing, **close and reopen** your terminal so it can find the new programs.

## Step 2: Check the tools

Open **PowerShell** on Windows, or **Terminal** on macOS and Linux. Run:

```powershell
git --version
python --version
node --version
npm --version
```

On macOS and Linux, use `python3 --version` instead of `python --version`.

Each command must print a version number. Python must be 3.11 to 3.13, and Node must be 20.19 or newer.

If `python` prints a different version or opens the Microsoft Store, use the Python launcher
instead: `py -3.13 --version`. Then, in step 4, use `py -3.13 -m venv .venv` instead of `python -m venv .venv`.

## Step 3: Download the project

Go to the folder where you want the project, for example your Documents folder:

```powershell
cd ~\Documents
```

macOS / Linux: `cd ~/Documents`

Clone the repository and go into it:

```powershell
git clone https://github.com/abdullah118-a11/Credit-Card-Fraud-Detection.git
cd Credit-Card-Fraud-Detection
```

From now on, this folder is called **the project folder**.

## Step 4: Set up the backend (once)

Run these commands in the project folder.

**4.1 Create a virtual environment.** This keeps the project's Python packages separate from the rest of your computer:

```powershell
python -m venv .venv
```

macOS / Linux: `python3 -m venv .venv`

**4.2 Activate it:**

```powershell
.venv\Scripts\activate
```

macOS / Linux: `source .venv/bin/activate`

Your prompt now starts with `(.venv)`. If Windows says *"running scripts is disabled on this system"*,
run this once, answer `Y`, and then try 4.2 again:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

**4.3 Install the Python packages.** This downloads TensorFlow and other packages, about 1 GB in total,
so it can take 5 to 15 minutes:

```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
```

It has finished when it prints `Successfully installed ...` and you get your prompt back.

**4.4 Create the backend settings file:**

```powershell
copy .env.example .env
```

macOS / Linux: `cp .env.example .env`

## Step 5: Set up the frontend (once)

**5.1 Install the website packages.** Still in the same terminal:

```powershell
cd frontend
npm ci
```

This takes 1 to 3 minutes. It installs exactly the versions listed in `package-lock.json`.
Warnings are normal; only a line starting with `npm error` means something went wrong.

**5.2 Create the frontend settings file:**

```powershell
copy .env.example .env
```

macOS / Linux: `cp .env.example .env`

**5.3 Go back to the project folder:**

```powershell
cd ..
```

## Step 6: Create the API key (once)

The backend only answers requests that carry a secret key. You make up the key once and put the
**same** key in both `.env` files. The website server adds the key to every request, so it never
reaches the browser.

**Windows (PowerShell).** Run these three lines in the project folder, with `(.venv)` still active:

```powershell
$key = python -c "import secrets; print(secrets.token_urlsafe(32))"
(Get-Content .env) -replace '^API_KEYS=.*', "API_KEYS=$key" | Set-Content .env
(Get-Content frontend\.env) -replace '^API_KEY=.*', "API_KEY=$key" | Set-Content frontend\.env
```

**macOS / Linux:**

```bash
key=$(python3 -c "import secrets; print(secrets.token_urlsafe(32))")
sed -i.bak "s|^API_KEYS=.*|API_KEYS=$key|" .env
sed -i.bak "s|^API_KEY=.*|API_KEY=$key|" frontend/.env
```

**Check it worked.** Both lines must show the same long random value:

```powershell
Select-String -Path .env -Pattern '^API_KEYS='
Select-String -Path frontend\.env -Pattern '^API_KEY='
```

macOS / Linux: `grep '^API_KEYS=' .env; grep '^API_KEY=' frontend/.env`

If you prefer, open the two files in a text editor (`notepad .env` and `notepad frontend\.env`) and
type the same key after `API_KEYS=` and `API_KEY=`.

Never share these `.env` files or commit them to Git. Git is already set up to ignore them.

The setup is now complete. You never need to repeat steps 1 to 6 on this computer.

## Step 7: Start the backend (terminal 1)

In the project folder, with `(.venv)` active:

```powershell
uvicorn app.main:app --reload
```

Wait until you see:

```
INFO:     Application startup complete.
```

The first start can take up to a minute while TensorFlow loads. **Leave this terminal open.**
On the first start, the backend also creates the empty database file `data/fraud_detection.db`.

To check the backend, open http://localhost:8000/api/v1/health in your browser. It should show
`{"status":"ok", ...}`.

## Step 8: Start the website (terminal 2)

Open a **second** terminal window and go to the project's `frontend` folder:

```powershell
cd ~\Documents\Credit-Card-Fraud-Detection\frontend
npm run dev
```

macOS / Linux: `cd ~/Documents/Credit-Card-Fraud-Detection/frontend`, then `npm run dev`.

Wait until you see:

```
VITE ...  ready in ... ms
➜  Local:   http://localhost:5173/
```

**Leave this terminal open too.**

## Step 9: Open the website

Open **http://localhost:5173** in your browser.

The top bar should show a green **Online**. If it shows **Offline**, see "Common problems" below.

## Step 10: Try it

1. Click **Check** in the top menu.
2. Click **Load fraud sample**, then **Check transaction**.
   You should see about **94.5%**, **Fraud** and **High risk**.
3. Click **Load genuine sample**, then **Check transaction**.
   You should see about **61.8%**, **Fraud** and **Medium risk**. This is the model's real output; see the note below.
4. Click **Dashboard** and **History**. Both checks are there, because every check is saved.
5. Click a row in **History** and answer **"Was this prediction correct?"**.
6. Click **Docs** to read the SRS, the API description and the project status.

**About the genuine sample:** the model gives it about 0.62, which is above the default threshold of 0.5,
so it is marked as fraud. Move the **Threshold** slider on the Check page above 0.62 and check it again:
the decision changes to Genuine, while the risk level stays Medium.

## Stopping and starting again later

**To stop:** press `Ctrl + C` in each of the two terminals.

**To start again another day**, open two terminals:

Terminal 1 (backend):

```powershell
cd ~\Documents\Credit-Card-Fraud-Detection
.venv\Scripts\activate
uvicorn app.main:app --reload
```

macOS / Linux: use `source .venv/bin/activate` for the second line.

Terminal 2 (website):

```powershell
cd ~\Documents\Credit-Card-Fraud-Detection\frontend
npm run dev
```

Then open http://localhost:5173.

## Getting the latest changes

If the repository has been updated, stop both servers, then run this in the project folder:

```powershell
git pull
.venv\Scripts\activate
pip install -r requirements.txt
cd frontend
npm ci
cd ..
```

macOS / Linux: use `source .venv/bin/activate` for the second line.

Your `.env` files and the database are not touched by `git pull`.

## Starting with an empty database

Every check is saved in `data/fraud_detection.db`. To start again from zero, stop the backend and delete
the database files:

```powershell
Remove-Item data\fraud_detection.db*
```

macOS / Linux: `rm data/fraud_detection.db*`

The backend creates a new, empty database the next time it starts.

## Optional: run the automated tests

Backend, in the project folder with `(.venv)` active:

```powershell
pip install -r requirements-dev.txt
pytest
```

The backend tests use a temporary in-memory database, so your data is not touched.

Frontend, in the `frontend` folder:

```powershell
npm run typecheck
npm run lint
npm test
npm run build
```

On Windows, run `npm test` from **PowerShell**, not from Git Bash.

## Common problems

| What you see | What to do |
| --- | --- |
| `git`, `python`, `node` or `npm` is "not recognized" | The tool is not installed, or the terminal was opened before installing. Install it (step 1), then close and reopen the terminal. |
| `python` opens the Microsoft Store | Use the Python launcher instead: `py -3.13 -m venv .venv` in step 4.1. |
| "running scripts is disabled on this system" | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, then activate again. |
| `pip install` fails on `tensorflow` | Your Python version is not supported. Check with `python --version` and use 3.11, 3.12 or 3.13. Delete the `.venv` folder and repeat step 4. |
| `uvicorn` is "not recognized" | The virtual environment is not active. Run `.venv\Scripts\activate` first (macOS / Linux: `source .venv/bin/activate`). |
| The website shows **Offline** or "Backend is offline" | The backend is not running. Start it (step 7) and click **Try again**. |
| The website shows "Invalid or missing API key" | The keys in `.env` and `frontend\.env` are different. Repeat step 6, then restart both servers, because `.env` is only read at start. |
| `Port 5173 is already in use` or `address already in use` on port 8000 | An old server is still running. Close its terminal, or restart the computer. |
| `npm ci` fails with "Unsupported engine" or Vite will not start | Your Node.js is too old. Install Node 22 LTS. |
| The page reloads once the first time you open it | Normal: the website server prepares its files on first use. |
| The Dashboard and History are empty | Nothing has been checked yet. Run a check on the **Check** page. |

## Where to find more

- `README.md`: backend overview, endpoints and configuration
- `frontend/README.md`: website commands and how the API key is kept out of the browser
- `docs/API_DOCUMENTATION.md`: full API reference
- `docs/demo-script.md`: a 5-minute presentation plan
- `docs/SRS.docx`: the Software Requirements Specification
