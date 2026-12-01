# SAFE LINK SENTINEL

A fully free, open-source, Python-only phishing & threat detection platform,
with an optional React + Vite dashboard. No paid APIs or external services
required — everything runs on deterministic rule engines, local machine
learning, and free Python packages.

## Features

1. **AI Security Copilot** — explains *why* a URL, email/message, or QR code
   is risky, with a Risk Score + Confidence Score (`modules/ai_copilot.py`).
2. **AI Incident Report Generator** — auto-generates a professional PDF after
   every scan (`modules/report_generator.py`, via `reportlab`).
3. **QR Code Phishing Detection** — decodes QR images (`pyzbar`) and analyzes
   any embedded URL with the same rule engine.
4. **Website Security Analyzer** — SSL certificate check, security header
   audit, domain reputation heuristic, composite security score.
5. **Password Strength Analyzer** — entropy-based strength scoring plus a
   cryptographically secure password generator (`secrets` stdlib).
   Passwords are never stored or logged.
6. **ML-assisted Classification** — a RandomForest classifier (scikit-learn)
   with calibrated probabilities that blends rule-based scores with ML
   predictions (`modules/ml_classifier.py`).
7. **Dashboard** — scan history, threat statistics, charts (Chart.js /
   Recharts), and a dark-mode responsive UI.
8. **Frontend options** — classic Jinja2 HTML templates or a modern React
   (Vite + Tailwind) single-page app.
9. **REST API** — machine-readable scan endpoints for external integration.

## Tech Stack

| Layer      | Technology |
|------------|-----------|
| Backend    | Python + Flask |
| Database   | SQLite (stdlib `sqlite3`, zero setup) |
| ML         | scikit-learn (RandomForest, isotonic calibration) |
| PDF Reports| reportlab |
| QR Decoding| pyzbar + Pillow |
| Web Crawl  | requests + beautifulsoup4 |
| Domain     | dnspython + tldextract |
| Frontend (Classic) | Jinja2 HTML + Chart.js |
| Frontend (React)   | React 18, Vite, Tailwind CSS, Recharts |

## Project Structure

```
SAFE_LINK_SENTINEL/
├── app.py                  # Flask app factory / entrypoint
├── config.py               # Central configuration (env-driven)
├── database.py             # SQLite data layer
├── generate_synopsis.py    # Academic synopsis PDF generator (ReportLab)
├── generate_project_documentation.py  # Project documentation PDF generator
├── requirements.txt
├── package.json            # Convenience scripts / project metadata
├── .env.example            # Sample env vars (SECRET_KEY, FLASK_DEBUG, PORT)
├── Procfile                # Heroku / Render style deployment
├── vercel.json             # Vercel serverless config
├── modules/                # Core detection & analysis engines
│   ├── url_analyzer.py     # URL & email/message rule engine
│   ├── ai_copilot.py       # Natural-language explanation layer
│   ├── ml_classifier.py    # RandomForest classifier + calibration
│   ├── qr_analyzer.py      # QR code decoding + analysis
│   ├── website_analyzer.py # SSL / headers / reputation / score
│   ├── password_analyzer.py# Strength scoring + secure generator
│   ├── report_generator.py # PDF incident reports (reportlab)
│   └── ml_model*.pkl       # Pretrained model artifacts (auto-loaded)
├── routes/
│   ├── main.py             # Page routes
│   ├── scan.py             # Scan API endpoints
│   └── dashboard.py        # Dashboard API endpoints
├── frontend/               # React SPA (Vite + Tailwind)
│   ├── src/
│   │   ├── api.js          # API client
│   │   ├── App.jsx         # App shell / routing
│   │   ├── main.jsx        # React entrypoint
│   │   ├── index.css       # Tailwind entry styles
│   │   └── components/     # Dashboard, ThreatScanner, WebsiteAnalyzer, ...
│   └── vite.config.js      # Dev proxy to Flask on :5000
├── templates/              # Jinja2 HTML (classic UI)
│   ├── index.html          # Home / scanner
│   ├── dashboard.html      # Stats + charts
│   ├── history.html        # Scan history
│   ├── website.html        # Website analyzer
│   ├── password.html       # Password analyzer
│   ├── reports.html        # Generated PDF list
│   ├── api.html            # API documentation
│   ├── alerts.html         # Threat alerts
│   ├── settings.html       # App settings
│   └── base.html           # Layout template
├── static/                 # Classic CSS/JS
├── static_uploads/         # Temp QR image uploads (auto-cleaned)
├── data/                   # SQLite DB (created automatically)
└── reports/                # Generated PDF reports
```

## Configuration

All settings are environment-driven and read from `config.py`. Copy
`.env.example` to `.env` and adjust as needed:

| Variable | Default | Purpose |
|----------|---------|---------|
| `SECRET_KEY` | `dev-secret-change-in-production` | Flask session signing key |
| `FLASK_DEBUG` | `0` | Set to `1` for debug mode |
| `PORT` | `5000` | Backend API port |
| `VITE_API_BASE_URL` | same origin (dev: `http://localhost:5000`) | Explicit frontend API base URL |
| `VITE_API_PORT` | `5000` | Backend port used by the React dev server |
| `VITE_API_TIMEOUT_MS` | `30000` | Frontend request timeout |

On Vercel (`VERCEL=1`) the writable paths (`DATABASE_PATH`, `REPORTS_DIR`,
`UPLOAD_DIR`) automatically fall back to `/tmp` because the serverless
filesystem is read-only — see the Deployment section below.

## Local Setup

### 1. Backend

```bash
python -m venv venv
# Windows: venv\Scripts\activate
source venv/bin/activate
pip install -r requirements.txt
```

**QR code decoding also needs the system `zbar` library** (pyzbar is a
Python wrapper around it):
- Debian/Ubuntu: `sudo apt-get install libzbar0`
- macOS: `brew install zbar`
- Windows: the zbar DLL ships inside the `pyzbar` wheel already.

Run the API and classic UI:

```bash
python app.py
# → http://localhost:5000
```

### 2. React Frontend (optional)

```bash
cd frontend
npm install
npm run dev
# → starts the Flask API on port 5000 and Vite on http://localhost:5173
# Use `npm run dev:vite` only when the backend is already running.
```

Production build for static hosting (serve `frontend/dist` from Flask or set
`VITE_API_BASE_URL` when hosting it on a separate origin):

```bash
cd frontend
npm run build   # outputs to frontend/dist
```

## Project Report

Two PDF generators create academic / submission-ready documentation:

```bash
python generate_synopsis.py
# produces Synopsis_SAFE_LINK_SENTINEL.pdf

python generate_project_documentation.py
# produces SAFE_LINK_SENTINEL_Project_Synopsis.pdf
```

Both use ReportLab and cover synopsis, existing vs proposed system, DFD
levels 0–3, modules, software/hardware requirements, limitations, and
advantages.

## Deployment

### Vercel
`vercel.json` is already configured for the Python serverless runtime. Just
run `vercel deploy`. Note: Vercel's filesystem is read-only except `/tmp`,
so the SQLite DB and generated files live in `/tmp` there — history will not
persist across cold starts on the free tier. For persistent history in
production, point `DATABASE_PATH` at a managed Postgres/SQLite-compatible
service (not required for the app to work).

### Any Python host (Render, Railway, Heroku, VPS)
Use the included `Procfile`:

```bash
gunicorn app:app
```

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/scan/url` | Scan a URL |
| POST | `/api/scan/message` | Scan email/message text |
| POST | `/api/scan/qr` | Scan an uploaded QR image |
| POST | `/api/scan/website` | Full website security analysis |
| POST | `/api/scan/password` | Password strength check |
| GET  | `/api/scan/password/generate` | Generate a secure password |
| GET  | `/api/scan/report/<id>` | Download a scan's PDF report |
| GET  | `/api/dashboard/stats` | Aggregate stats for charts |
| GET  | `/api/dashboard/history` | Recent scan history |

## Security Notes

- Passwords submitted to `/api/scan/password` are analyzed in-memory only
  and are never written to the database or disk.
- Uploaded QR images are deleted immediately after decoding.
- No third-party threat-intel or AI API keys are used or required.
- Works fully offline after initial setup — suitable for air-gapped and
  privacy-sensitive environments.