"""
Safe Link Sentinel - Central Configuration
All settings are environment-driven. No paid API keys are required —
the project works fully offline using rule-based detection engines.
"""

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-secret-change-in-production")
    DEBUG = os.environ.get("FLASK_DEBUG", "0") == "1"

    # Vercel's filesystem is read-only except /tmp, so writable paths
    # (DB, reports, uploads) fall back to /tmp automatically when deployed there.
    IS_SERVERLESS = os.environ.get("VERCEL") == "1"
    _WRITABLE_ROOT = Path("/tmp/sentinelai") if IS_SERVERLESS else BASE_DIR

    # SQLite database (file-based, zero external dependency)
    DATABASE_PATH = str(_WRITABLE_ROOT / "data" / "sentinelai.db")

    # Where generated PDF incident reports are stored
    REPORTS_DIR = str(_WRITABLE_ROOT / "reports")

    # Where uploaded QR code images are stored temporarily
    UPLOAD_DIR = str(_WRITABLE_ROOT / "static_uploads")
    MAX_CONTENT_LENGTH = 8 * 1024 * 1024  # 8 MB upload limit

    ALLOWED_IMAGE_EXTENSIONS = {"png", "jpg", "jpeg", "webp", "bmp"}

    # Risk score thresholds (0-100)
    RISK_LOW = 30
    RISK_MEDIUM = 60
    RISK_HIGH = 100

    # Network request timeout for website analysis (seconds)
    REQUEST_TIMEOUT = 6
