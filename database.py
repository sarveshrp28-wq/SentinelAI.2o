"""
Safe Link Sentinel - Database Layer

Uses Python's built-in sqlite3 module. No external DB server required,
so the app stays lightweight and deployable anywhere (including on
serverless platforms with a writable /tmp mount).
"""

import sqlite3
import json
from datetime import datetime
from contextlib import contextmanager

from config import Config


def get_connection():
    conn = sqlite3.connect(Config.DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    return conn


@contextmanager
def db_cursor():
    conn = get_connection()
    try:
        cur = conn.cursor()
        yield cur
        conn.commit()
    finally:
        conn.close()


def init_db():
    """Create tables if they don't exist yet. Safe to call on every boot."""
    with db_cursor() as cur:
        cur.execute("""
            CREATE TABLE IF NOT EXISTS scans (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                scan_type TEXT NOT NULL,           -- url | email | qr | website | password | message
                target TEXT NOT NULL,              -- the thing scanned (url, email text, etc.)
                verdict TEXT NOT NULL,              -- safe | suspicious | malicious
                risk_score INTEGER NOT NULL,
                confidence_score INTEGER NOT NULL,
                findings_json TEXT,                 -- JSON list of rule findings
                explanation TEXT,                   -- AI copilot natural-language explanation
                report_path TEXT,                   -- path to generated PDF, if any
                created_at TEXT NOT NULL
            )
        """)
        cur.execute("""
            CREATE TABLE IF NOT EXISTS website_scans (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                scan_id INTEGER,
                domain TEXT NOT NULL,
                ssl_valid INTEGER,
                ssl_details TEXT,
                headers_json TEXT,
                reputation_score INTEGER,
                security_score INTEGER,
                created_at TEXT NOT NULL,
                FOREIGN KEY (scan_id) REFERENCES scans (id)
            )
        """)
        cur.execute("CREATE INDEX IF NOT EXISTS idx_scans_created ON scans (created_at)")
        cur.execute("CREATE INDEX IF NOT EXISTS idx_scans_type ON scans (scan_type)")


def insert_scan(scan_type, target, verdict, risk_score, confidence_score,
                 findings=None, explanation="", report_path=None):
    with db_cursor() as cur:
        cur.execute("""
            INSERT INTO scans
            (scan_type, target, verdict, risk_score, confidence_score,
             findings_json, explanation, report_path, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            scan_type, target, verdict, risk_score, confidence_score,
            json.dumps(findings or []), explanation, report_path,
            datetime.utcnow().isoformat()
        ))
        return cur.lastrowid


def update_scan_report_path(scan_id, report_path):
    with db_cursor() as cur:
        cur.execute("UPDATE scans SET report_path = ? WHERE id = ?", (report_path, scan_id))


def get_scan(scan_id):
    with db_cursor() as cur:
        cur.execute("SELECT * FROM scans WHERE id = ?", (scan_id,))
        row = cur.fetchone()
        return dict(row) if row else None


def get_recent_scans(limit=50):
    with db_cursor() as cur:
        cur.execute("SELECT * FROM scans ORDER BY created_at DESC LIMIT ?", (limit,))
        return [dict(r) for r in cur.fetchall()]


def get_stats():
    """Aggregate stats for the dashboard."""
    with db_cursor() as cur:
        cur.execute("SELECT COUNT(*) as total FROM scans")
        total = cur.fetchone()["total"]

        cur.execute("SELECT verdict, COUNT(*) as count FROM scans GROUP BY verdict")
        by_verdict = {r["verdict"]: r["count"] for r in cur.fetchall()}

        cur.execute("SELECT scan_type, COUNT(*) as count FROM scans GROUP BY scan_type")
        by_type = {r["scan_type"]: r["count"] for r in cur.fetchall()}

        cur.execute("""
            SELECT DATE(created_at) as day,
                   COUNT(*) as count,
                   SUM(CASE WHEN verdict = 'malicious' THEN 1 ELSE 0 END) as malicious
            FROM scans
            GROUP BY DATE(created_at)
            ORDER BY day DESC
            LIMIT 14
        """)
        by_day = [{"day": r["day"], "count": r["count"], "malicious": r["malicious"]} for r in cur.fetchall()]

        cur.execute("SELECT AVG(risk_score) as avg_risk FROM scans")
        avg_risk = cur.fetchone()["avg_risk"] or 0

        return {
            "total_scans": total,
            "by_verdict": by_verdict,
            "by_type": by_type,
            "by_day": list(reversed(by_day)),
            "avg_risk_score": round(avg_risk, 1),
        }


def insert_website_scan(scan_id, domain, ssl_valid, ssl_details, headers,
                         reputation_score, security_score):
    with db_cursor() as cur:
        cur.execute("""
            INSERT INTO website_scans
            (scan_id, domain, ssl_valid, ssl_details, headers_json,
             reputation_score, security_score, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            scan_id, domain, int(bool(ssl_valid)), json.dumps(ssl_details or {}),
            json.dumps(headers or {}), reputation_score, security_score,
            datetime.utcnow().isoformat()
        ))
        return cur.lastrowid
