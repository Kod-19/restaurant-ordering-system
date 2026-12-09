# Restaurant Ordering System — Mama Esi's Kitchen

Online ordering system with Mobile Money / card checkout (Paystack) and a live admin dashboard.  
See [APP.md](./APP.md) for the full product specification, data model, and SDLC plan.

## Project Structure

```text
restaurant-ordering-system/
├─ backend/           # Django + Django REST Framework API
├─ frontend/          # React + Vite + Tailwind CSS app
├─ docker-compose.yml # Optional local PostgreSQL + Django setup
└─ APP.md             # Architecture & implementation plan
```

---

## Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **Python** (3.12+ — currently using `backend/.venv` with Python 3.15)
- **Docker** (optional, if you want to run PostgreSQL locally instead of the default SQLite fallback)

> **Windows PowerShell note:** If `npm` or `pip.exe` is blocked by execution/application control policies on your machine, use `npm.cmd` and `backend\.venv\Scripts\python.exe -m pip` instead.

---

## 1. Environment Setup

Create your local `.env` files from the provided examples (never commit `.env` files):

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

### `backend/.env`
- Leave `DATABASE_URL` commented out or unset for local SQLite (`backend/db.sqlite3`), or point it to PostgreSQL (`postgres://postgres:postgres@localhost:5432/restaurant_db`).
- Add your `PAYSTACK_SECRET_KEY` (test key) when testing Paystack payments.

### `frontend/.env`
- `VITE_API_BASE_URL=http://localhost:8000/api`
- `VITE_PAYSTACK_PUBLIC_KEY=` (add your Paystack test public key when testing payments)

---

## 2. Running the Backend (Django API)

Open **Terminal 1** in the repository root:

```powershell
# If setting up on a fresh machine, create the venv and install packages:
# python -m venv backend\.venv
# backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt

# Run database migrations
backend\.venv\Scripts\python.exe backend\manage.py migrate

# Create an admin user for the dashboard / Django admin
backend\.venv\Scripts\python.exe backend\manage.py createsuperuser

# Start the API server (http://localhost:8000)
backend\.venv\Scripts\python.exe backend\manage.py runserver
```

### Useful Backend Commands
```powershell
# System check
backend\.venv\Scripts\python.exe backend\manage.py check

# Run backend tests (from backend/)
Set-Location backend
.\.venv\Scripts\python.exe -m pytest
```

### Optional: PostgreSQL with Docker
```powershell
docker compose up -d db
```
Then set `DATABASE_URL=postgres://postgres:postgres@localhost:5432/restaurant_db` in `backend/.env` and run `migrate`.

---

## 3. Running the Frontend (React + Vite)

Open **Terminal 2** in the `frontend/` folder:

```powershell
Set-Location frontend

# Install dependencies (already installed; run on a fresh clone)
npm.cmd install

# Start the dev server (http://localhost:5173)
npm.cmd run dev
```

### Useful Frontend Commands
```powershell
# Production build check
npm.cmd run build

# Lint
npm.cmd run lint
```

---

## 4. Running the Full Project Together

1. Start the **backend** in Terminal 1 (`http://localhost:8000`).
2. Start the **frontend** in Terminal 2 (`http://localhost:5173`).
3. Open `http://localhost:5173` in your browser.
4. *(When testing Paystack webhooks locally)* Expose port `8000` with a tunnel such as `ngrok http 8000` and point your Paystack test webhook URL to `https://<your-ngrok-url>/api/paystack/webhook/`.
