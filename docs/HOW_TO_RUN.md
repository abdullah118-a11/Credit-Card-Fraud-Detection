# How to run the project (Windows)

Follow the parts in order. Type or paste each command into **PowerShell**, one line at a time,
and press **Enter** after each line. Wait for a command to finish before typing the next one.

**How to open PowerShell:** click **Start**, type `PowerShell`, and click **Windows PowerShell**.

---

## Part 1: Install three programs (first time only)

Download and install each one. Keep the default options unless written below.

1. **Git:** https://git-scm.com/download/win
2. **Python 3.13:** https://www.python.org/downloads/
   On the first screen of the installer, **tick "Add python.exe to PATH"**, then click **Install Now**.
3. **Node.js (LTS version):** https://nodejs.org/

When all three are installed, **restart the computer**.

---

## Part 2: Set up the project (first time only)

Open **PowerShell** and run these commands one by one.

**1. Allow PowerShell to run the project's commands:**

```
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned -Force
```

**2. Make a folder for the project and go into it:**

```
mkdir C:\Projects
cd C:\Projects
```

**3. Download the project:**

```
git clone https://github.com/abdullah118-a11/Credit-Card-Fraud-Detection.git
cd Credit-Card-Fraud-Detection
```

**4. Install the backend.** The second command takes **5 to 15 minutes**. Wait until you see `Successfully installed`:

```
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
```

A message saying "A new release of pip is available" is normal. You can ignore it.

**5. Install the website.** This takes **1 to 3 minutes**:

```
cd frontend
npm ci
cd ..
```

**6. Create the settings files with a secret key:**

```
copy .env.example .env
copy frontend\.env.example frontend\.env
$key = .venv\Scripts\python -c "import secrets; print(secrets.token_urlsafe(32))"
(Get-Content .env) -replace '^API_KEYS=.*', "API_KEYS=$key" | Set-Content .env
(Get-Content frontend\.env) -replace '^API_KEY=.*', "API_KEY=$key" | Set-Content frontend\.env
```

The setup is done. You can close PowerShell.

---

## Part 3: Start the project (every time)

You need **two PowerShell windows**, and both must **stay open** while you use the website.

**Window 1: start the backend.** Open PowerShell and run:

```
cd C:\Projects\Credit-Card-Fraud-Detection
.venv\Scripts\python -m uvicorn app.main:app
```

Wait until it shows `Application startup complete` (up to 1 minute).

**Window 2: start the website.** Open a **second** PowerShell window and run:

```
cd C:\Projects\Credit-Card-Fraud-Detection\frontend
npm run dev
```

Wait until it shows `Local: http://localhost:5173/`.

**Open the website:** go to **http://localhost:5173** in Chrome or Edge.
The top bar should show a green **Online**.

**Quick test:** click **Check**, then **Load fraud sample**, then **Check transaction**.
You should see about **94.5%**, **Fraud** and **High risk**.

---

## Part 4: Stop the project

In each of the two PowerShell windows, press **Ctrl + C**, then close the window.

To use the project again later, repeat **Part 3** only.

---

## If something goes wrong

| Problem | Solution |
| --- | --- |
| `git`, `python` or `npm` "is not recognized" | The program is not installed, or the computer was not restarted. Install it (Part 1) and restart. |
| `python` opens the Microsoft Store | Reinstall Python and tick **"Add python.exe to PATH"**. Then restart the computer. |
| `mkdir` says the folder already exists | That is fine. Continue with the next command. |
| The website shows **Offline** | Window 1 is closed or still starting. Start it again (Part 3) and wait for `Application startup complete`. |
| The website shows "Invalid or missing API key" | Close both windows. In PowerShell, run `cd C:\Projects\Credit-Card-Fraud-Detection`, then the five commands in Part 2, step 6. Then start Part 3 again. |
| "address already in use" or "Port 5173 is already in use" | The project is already running in another window. Close all PowerShell windows and start Part 3 again. |

**Note:** the genuine sample on the Check page is marked as fraud (about 61.8%). This is the model's
real result, not an error.
