"""
Safe Link Sentinel - Database Layer

Uses Python's built-in sqlite3 module. No external DB server required,
so the app stays lightweight and deployable anywhere (including on
serverless platforms with a writable /tmp mount).
"""

import sqlite3
import json
import ipaddress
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


def get_latest_website_scan():
    with db_cursor() as cur:
        cur.execute("""
            SELECT * FROM website_scans
            ORDER BY created_at DESC, id DESC
            LIMIT 1
        """)
        row = cur.fetchone()
        return dict(row) if row else None


def get_website_finding_count():
    total = 0
    with db_cursor() as cur:
        cur.execute("SELECT findings_json FROM scans WHERE scan_type = 'website'")
        for row in cur.fetchall():
            try:
                findings = json.loads(row["findings_json"] or "[]")
            except (TypeError, ValueError):
                continue
            if isinstance(findings, list):
                total += len(findings)
    return total


def get_impacted_count():
    with db_cursor() as cur:
        cur.execute("SELECT COUNT(DISTINCT target) as count FROM scans")
        return cur.fetchone()["count"]


def get_critical_count():
    with db_cursor() as cur:
        cur.execute("""
            SELECT COUNT(*) as count
            FROM scans
            WHERE verdict = 'malicious' AND risk_score >= 80
        """)
        return cur.fetchone()["count"]


def get_local_ip_activity():
    """Return structured IP observations from findings_json, if any."""
    activity = []
    with db_cursor() as cur:
        cur.execute("SELECT target, findings_json, created_at FROM scans")
        for row in cur.fetchall():
            try:
                findings = json.loads(row["findings_json"] or "[]")
            except (TypeError, ValueError):
                continue
            if not isinstance(findings, list):
                continue
            for finding in findings:
                if not isinstance(finding, dict):
                    continue
                ip = finding.get("ip") or finding.get("source_ip") or finding.get("sourceIp")
                if not isinstance(ip, str):
                    continue
                try:
                    ipaddress.ip_address(ip)
                except ValueError:
                    continue
                activity.append({
                    "ip": ip,
                    "target": row["target"],
                    "created_at": row["created_at"],
                })
    return activity


def get_stats():
    """Aggregate stats for the dashboard."""
    with db_cursor() as cur:
        cur.execute("SELECT COUNT(*) as total FROM scans")
        total = cur.fetchone()["total"]

        cur.execute("SELECT verdict, COUNT(*) as count FROM scans GROUP BY verdict")
        by_verdict = {r["verdict"]: r["count"] for r in cur.fetchall()}

        cur.execute("SELECT scan_type, COUNT(*) as count FROM scans GROUP BY scan_type")
        by_type = {r["scan_type"]: r["count"] for r in cur.fetchall()}

        for verdict in ("safe", "suspicious", "malicious"):
            by_verdict.setdefault(verdict, 0)

        cur.execute("""
            SELECT DATE(created_at) as day,
                   COUNT(*) as count,
                   SUM(CASE WHEN verdict = 'malicious' THEN 1 ELSE 0 END) as malicious,
                   SUM(CASE WHEN verdict = 'safe' THEN 1 ELSE 0 END) as safe,
                   SUM(CASE WHEN verdict = 'suspicious' THEN 1 ELSE 0 END) as suspicious
            FROM scans
            GROUP BY DATE(created_at)
            ORDER BY day DESC
            LIMIT 14
        """)
        by_day = [
            {
                "day": r["day"],
                "count": r["count"],
                "malicious": r["malicious"],
                "safe": r["safe"],
                "suspicious": r["suspicious"],
            }
            for r in cur.fetchall()
        ]

        cur.execute("SELECT AVG(risk_score) as avg_risk FROM scans")
        avg_risk = cur.fetchone()["avg_risk"] or 0

        cur.execute("""
            SELECT COUNT(*) as count
            FROM scans
            WHERE verdict = 'malicious' AND risk_score >= 80
        """)
        critical_count = cur.fetchone()["count"]

        cur.execute("SELECT COUNT(DISTINCT target) as count FROM scans")
        distinct_targets = cur.fetchone()["count"]

        vulnerability_findings = 0
        cur.execute("SELECT findings_json FROM scans WHERE scan_type = 'website'")
        for row in cur.fetchall():
            try:
                findings = json.loads(row["findings_json"] or "[]")
            except (TypeError, ValueError):
                continue
            if isinstance(findings, list):
                vulnerability_findings += len(findings)

        cur.execute("""
            SELECT domain, ssl_valid, security_score
            FROM website_scans
            ORDER BY created_at DESC, id DESC
            LIMIT 1
        """)
        latest = cur.fetchone()

        return {
            "total_scans": total,
            "by_verdict": by_verdict,
            "by_type": by_type,
            "by_day": list(reversed(by_day)),
            "avg_risk_score": round(avg_risk, 1),
            "critical_count": critical_count,
            "vulnerability_findings": vulnerability_findings,
            "distinct_targets": distinct_targets,
            "latest_ssl_valid": bool(latest["ssl_valid"]) if latest else None,
            "latest_ssl_domain": latest["domain"] if latest else None,
            "latest_security_score": latest["security_score"] if latest else None,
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
