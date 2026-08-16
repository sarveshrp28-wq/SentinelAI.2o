# SAFE LINK SENTINEL (Python Edition)

A fully free, open-source, Python-only phishing & threat detection platform.
No paid APIs, no external services required — everything runs on
deterministic rule engines and the Python standard library / free packages.

## Features

1. **AI Security Copilot** — explains *why* a URL, email/message, or QR
   code is risky, with Risk Score + Confidence Score (`modules/ai_copilot.py`).
2. **AI Incident Report Generator** — auto-generates a professional PDF
   after every scan (`modules/report_generator.py`, via `reportlab`).
3. **QR Code Phishing Detection** — decodes QR images (`pyzbar`) and
   analyzes any embedded URL with the same rule engine.
4. **Website Security Analyzer** — SSL certificate check, security
   header audit, domain reputation heuristic, composite security score.
5. **Password Strength Analyzer** — entropy-based strength scoring +
   cryptographically secure password generator (`secrets` stdlib).
   Passwords are never stored or logged.
6. **Dashboard** — scan history, threat statistics, and charts
   (Chart.js on the frontend, data served from SQLite).
7. **Modern dark-mode UI** — responsive, sidebar navigation, no
   external UI framework required.

## Tech Stack

- **Backend:** Flask
- **Database:** SQLite (stdlib `sqlite3`, zero setup)
- **PDF Reports:** reportlab
- **QR Decoding:** pyzbar + Pillow
- **Charts:** Chart.js (CDN, free)
- **All detection logic:** rule-based, deterministic Python — no paid AI API

## Project Structure

```
SAFE_LINK_SENTINEL/
├── app.py                  # Flask app factory / entrypoint
├── config.py                # Central configuration
├── database.py               # SQLite data layer
├── modules/
│   ├── url_analyzer.py       # URL & email/message rule engine
│   ├── ai_copilot.py          # Natural-language explanation layer
│   ├── qr_analyzer.py         # QR code decoding + analysis
│   ├── website_analyzer.py    # SSL / headers / reputation / score
│   ├── password_analyzer.py   # Strength scoring + secure generator
│   └── report_generator.py    # PDF incident reports (reportlab)
├── routes/
│   ├── main.py                # Page routes
│   ├── scan.py                 # Scan API endpoints
│   └── dashboard.py            # Dashboard API endpoints
├── templates/                 # Jinja2 HTML (dark cybersecurity theme)
├── static/                    # CSS/JS
├── data/                       # SQLite DB file (created automatically)
├── reports/                    # Generated PDF reports
├── requirements.txt
├── vercel.json                  # Vercel serverless config
└── Procfile                     # Heroku/Render style deployment
```

## Local Setup

```bash
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

**QR code decoding also needs the system `zbar` library** (pyzbar is a
Python wrapper around it):
- Debian/Ubuntu: `sudo apt-get install libzbar0`
- macOS: `brew install zbar`
- Windows: the zbar DLL ships inside the `pyzbar` wheel already.

Run the app:

```bash
python app.py
# → http://localhost:5000
```

## Project Report

This repository includes two PDF generators for academic or submission-ready documentation:

```bash
python generate_synopsis.py
# produces Synopsis_SAFE_LINK_SENTINEL.pdf

python generate_project_documentation.py
# produces SAFE_LINK_SENTINEL_Project_Documentation.pdf
```

Both scripts use ReportLab to create a ready-to-submit project synopsis and full documentation report.

## Deployment

### Vercel
`vercel.json` is already configured for the Python serverless runtime.
Just run `vercel deploy`. Note: Vercel's filesystem is read-only except
`/tmp`, so the SQLite DB and generated files live in `/tmp` there —
history will not persist across cold starts on the free tier. For
persistent history in production, point `DATABASE_PATH` at a managed
Postgres/SQLite-compatible service (not required for the app to work).

### Any Python host (Render, Railway, Heroku, a VPS)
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

- Passwords submitted to `/api/scan/password` are analyzed in-memory
  only and are never written to the database or disk.
- Uploaded QR images are deleted immediately after decoding.
- No third-party threat-intel or AI API keys are used or required.
