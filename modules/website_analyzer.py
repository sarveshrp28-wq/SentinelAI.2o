"""
Safe Link Sentinel - Website Security Analyzer

Checks (all using free/standard-library or open-source tools):
  1. SSL/TLS certificate validity, issuer, expiry (ssl + socket, stdlib)
  2. Security headers (requests)
  3. Basic domain reputation heuristics (age proxy via DNS + tldextract,
     suspicious-TLD reuse from url_analyzer, no paid threat-intel API)
  4. Composite Website Security Score (0-100)
"""

import socket
import ssl
from datetime import datetime
from urllib.parse import urlparse

import requests

from modules.url_analyzer import SUSPICIOUS_TLDS, _registered_domain
from config import Config

REQUIRED_HEADERS = {
    "Strict-Transport-Security": "Enforces HTTPS-only connections (HSTS).",
    "Content-Security-Policy": "Restricts which scripts/resources can load, mitigating XSS.",
    "X-Content-Type-Options": "Prevents MIME-type sniffing attacks.",
    "X-Frame-Options": "Prevents clickjacking via iframe embedding.",
    "Referrer-Policy": "Controls how much referrer information is leaked.",
}


def check_ssl(hostname: str, port: int = 443) -> dict:
    try:
        ctx = ssl.create_default_context()
        with socket.create_connection((hostname, port), timeout=Config.REQUEST_TIMEOUT) as sock:
            with ctx.wrap_socket(sock, server_hostname=hostname) as ssock:
                cert = ssock.getpeercert()
                issuer = dict(x[0] for x in cert.get("issuer", []))
                not_after = cert.get("notAfter")
                expires = datetime.strptime(not_after, "%b %d %H:%M:%S %Y %Z") if not_after else None
                days_left = (expires - datetime.utcnow()).days if expires else None
                return {
                    "valid": True,
                    "issuer": issuer.get("organizationName") or issuer.get("commonName", "Unknown"),
                    "expires": expires.strftime("%Y-%m-%d") if expires else "unknown",
                    "days_until_expiry": days_left,
                }
    except ssl.SSLCertVerificationError as e:
        return {"valid": False, "error": f"Certificate verification failed: {e}"}
    except (socket.timeout, socket.gaierror, ConnectionRefusedError) as e:
        return {"valid": False, "error": f"Could not connect: {e}"}
    except Exception as e:
        return {"valid": False, "error": f"SSL check failed: {e}"}


def check_headers(url: str) -> dict:
    try:
        resp = requests.get(url, timeout=Config.REQUEST_TIMEOUT, allow_redirects=True)
        headers = dict(resp.headers)
        missing = [f"{h} — {desc}" for h, desc in REQUIRED_HEADERS.items() if h not in headers]
        return {"headers": headers, "missing": missing, "status_code": resp.status_code}
    except requests.RequestException as e:
        return {"headers": {}, "missing": list(REQUIRED_HEADERS.keys()), "error": str(e)}


def check_reputation(hostname: str) -> dict:
    """
    Lightweight, free reputation heuristic (no paid threat-intel API):
    - Suspicious TLD reuse
    - Whether the domain resolves at all
    - Number of DNS A records (very new/throwaway infra often has just one)
    """
    domain = _registered_domain(hostname)
    tld = domain.split(".")[-1] if "." in domain else ""
    score = 100
    notes = []

    if tld in SUSPICIOUS_TLDS:
        score -= 30
        notes.append(f"'.{tld}' TLD is commonly abused for throwaway/malicious sites")

    try:
        addrs = socket.getaddrinfo(hostname, None)
        ip_count = len({a[4][0] for a in addrs})
        if ip_count == 0:
            score -= 40
            notes.append("Domain does not resolve to any IP address")
    except socket.gaierror:
        score -= 40
        notes.append("Domain name does not resolve (may be inactive or fake)")

    score = max(0, score)
    return {"reputation_score": score, "note": "; ".join(notes) if notes else "No red flags found"}


def analyze_website(raw_url: str) -> dict:
    url = raw_url.strip()
    if not url.startswith(("http://", "https://")):
        url = "https://" + url

    parsed = urlparse(url)
    hostname = parsed.hostname or ""

    ssl_result = check_ssl(hostname)
    header_result = check_headers(url)
    reputation = check_reputation(hostname)

    # Composite score: SSL (35%), Headers (35%), Reputation (30%)
    ssl_score = 100 if ssl_result.get("valid") else 0
    header_penalty = len(header_result.get("missing", [])) * (100 / len(REQUIRED_HEADERS))
    header_score = max(0, 100 - header_penalty)
    reputation_score = reputation["reputation_score"]

    security_score = round(ssl_score * 0.35 + header_score * 0.35 + reputation_score * 0.30)

    return {
        "domain": hostname,
        "url": url,
        "ssl": ssl_result,
        "headers": header_result.get("headers", {}),
        "header_findings": header_result.get("missing", []),
        "reputation_score": reputation_score,
        "reputation_note": reputation["note"],
        "security_score": security_score,
    }
