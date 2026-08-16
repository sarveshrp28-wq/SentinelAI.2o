"""
Safe Link Sentinel - URL & Email Threat Detection Engine

Deterministic, rule-based scoring (no external ML API calls needed).
Every finding is a (rule_id, description, weight) tuple so the AI
Copilot can explain *exactly* why a verdict was reached.
"""

import re
import socket
import ssl
from datetime import datetime
from urllib.parse import urlparse

import requests

try:
    import tldextract
    HAS_TLDEXTRACT = True
except ImportError:
    HAS_TLDEXTRACT = False

from config import Config

SUSPICIOUS_TLDS = {
    "zip", "mov", "xyz", "top", "gq", "tk", "ml", "cf", "ga", "work",
    "click", "link", "loan", "download", "review", "country",
}

SHORTENER_DOMAINS = {
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd",
    "buff.ly", "rebrand.ly", "cutt.ly", "shorturl.at",
}

BRAND_KEYWORDS = [
    "paypal", "amazon", "apple", "microsoft", "google", "facebook",
    "netflix", "bankofamerica", "chase", "wellsfargo", "instagram",
    "whatsapp", "irs", "dhl", "fedex", "linkedin",
]

URGENCY_WORDS = [
    "verify", "urgent", "suspended", "locked", "confirm", "immediately",
    "action required", "limited time", "click here", "update your",
    "unusual activity", "restricted", "expire",
]

CREDENTIAL_HARVEST_PATHS = [
    "login", "signin", "verify", "secure", "account", "update",
    "confirm", "password", "wp-admin", "webscr",
]


def _registered_domain(hostname: str) -> str:
    if HAS_TLDEXTRACT:
        ext = tldextract.extract(hostname)
        return f"{ext.domain}.{ext.suffix}".lower()
    parts = hostname.lower().split(".")
    return ".".join(parts[-2:]) if len(parts) >= 2 else hostname.lower()


def resolve_ip(hostname: str) -> str:
    try:
        return socket.gethostbyname(hostname)
    except Exception:
        return "Unknown"


def check_ssl_for_host(hostname: str) -> dict:
    try:
        ctx = ssl.create_default_context()
        with socket.create_connection((hostname, 443), timeout=Config.REQUEST_TIMEOUT) as sock:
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
    except Exception:
        return {"valid": False, "issuer": "N/A", "expires": "N/A"}


def follow_redirects(url: str) -> list:
    try:
        resp = requests.get(url, timeout=Config.REQUEST_TIMEOUT, allow_redirects=True)
        chain = []
        if resp.history:
            for r in resp.history:
                chain.append({"url": r.url, "code": r.status_code})
        chain.append({"url": resp.url, "code": resp.status_code})
        return chain
    except Exception:
        return [{"url": url, "code": 0}]


def analyze_url(raw_url: str) -> dict:
    """
    Returns:
        {
            "target": str,
            "findings": [{"rule": str, "detail": str, "weight": int}],
            "risk_score": int (0-100),
            "confidence_score": int (0-100),
            "verdict": "safe" | "suspicious" | "malicious"
        }
    """
    findings = []
    url = raw_url.strip()
    if not re.match(r"^[a-zA-Z]+://", url):
        url = "http://" + url

    parsed = urlparse(url)
    hostname = (parsed.hostname or "").lower()
    path = (parsed.path or "").lower()
    full = url.lower()

    if not hostname:
        return {
            "target": raw_url, "findings": [{"rule": "invalid_url",
            "detail": "Could not parse a hostname from the input.", "weight": 0}],
            "risk_score": 0, "confidence_score": 20, "verdict": "suspicious"
        }

    domain = _registered_domain(hostname)
    tld = domain.split(".")[-1] if "." in domain else ""

    # 1. IP address instead of domain name
    if re.match(r"^\d{1,3}(\.\d{1,3}){3}$", hostname):
        findings.append({"rule": "ip_as_host", "weight": 25,
            "detail": "The link uses a raw IP address instead of a domain name, "
                      "a common tactic to hide the true destination."})

    # 2. Suspicious TLD
    if tld in SUSPICIOUS_TLDS:
        findings.append({"rule": "suspicious_tld", "weight": 15,
            "detail": f"The domain uses '.{tld}', a top-level domain frequently "
                      "abused for phishing due to low registration cost/scrutiny."})

    # 3. URL shortener
    if domain in SHORTENER_DOMAINS:
        findings.append({"rule": "url_shortener", "weight": 15,
            "detail": "The link uses a URL-shortening service, which hides the "
                      "real destination until after the click."})

    # 4. Brand keyword NOT in the actual registered domain (typosquat / lookalike)
    for brand in BRAND_KEYWORDS:
        if brand in full and brand not in domain:
            findings.append({"rule": "brand_impersonation", "weight": 30,
                "detail": f"The URL text references '{brand}' but the actual "
                          f"registered domain is '{domain}', which does not "
                          "belong to that brand — a classic impersonation pattern."})
            break

    # 5. Excessive subdomains (e.g. paypal.com.verify-login.xyz)
    subdomain_count = hostname.count(".") - domain.count(".")
    if subdomain_count >= 3:
        findings.append({"rule": "excessive_subdomains", "weight": 15,
            "detail": f"The hostname has {subdomain_count} extra subdomain "
                      "levels, often used to bury a fake brand name before "
                      "the real (malicious) domain."})

    # 6. Credential-harvesting path keywords
    if any(kw in path for kw in CREDENTIAL_HARVEST_PATHS):
        findings.append({"rule": "credential_path", "weight": 10,
            "detail": "The URL path contains login/verification-style keywords "
                      "consistent with a credential-harvesting page."})

    # 7. '@' trick in URL (browser ignores everything before @)
    if "@" in url.split("//")[-1]:
        findings.append({"rule": "at_symbol_trick", "weight": 25,
            "detail": "The URL contains an '@' symbol before the real host, "
                      "a technique used to disguise the true destination."})

    # 8. Punycode / homoglyph domains
    if "xn--" in hostname:
        findings.append({"rule": "punycode_domain", "weight": 20,
            "detail": "The domain uses Punycode encoding (xn--), often used to "
                      "spoof lookalike characters from other alphabets."})

    # 9. Excessive hyphens (typosquatting pattern e.g. paypal-secure-login.com)
    if hostname.count("-") >= 3:
        findings.append({"rule": "excessive_hyphens", "weight": 10,
            "detail": "The domain contains an unusually high number of hyphens, "
                      "a pattern common in auto-generated phishing domains."})

    # 10. No HTTPS
    if parsed.scheme != "https":
        findings.append({"rule": "no_https", "weight": 10,
            "detail": "The link does not use HTTPS, so any data submitted "
                      "would not be encrypted in transit."})

    risk_score = min(100, sum(f["weight"] for f in findings))
    confidence_score = min(95, 55 + len(findings) * 8) if findings else 70

    if risk_score >= 60:
        verdict = "malicious"
    elif risk_score >= 25:
        verdict = "suspicious"
    else:
        verdict = "safe"

    ip_address = resolve_ip(hostname)
    ssl_info = check_ssl_for_host(hostname)
    redirects = follow_redirects(raw_url)

    # Build reasons list
    reasons = []
    if parsed.scheme == "https":
        reasons.append("Uses HTTPS encryption")
    if ssl_info.get("valid"):
        reasons.append(f"Valid SSL certificate ({ssl_info.get('issuer', 'Unknown')})")
    if tld not in SUSPICIOUS_TLDS:
        reasons.append("Domain uses a standard top-level domain")
    if not any(f.get("rule") == "brand_impersonation" for f in findings):
        reasons.append("No brand impersonation detected")
    if not any(f.get("rule") == "url_shortener" for f in findings):
        reasons.append("No URL shortener cloaking")
    if not any(f.get("rule") == "ip_as_host" for f in findings):
        reasons.append("Uses a proper domain name (not raw IP)")
    if len(re.findall(r"^\d{1,3}(\.\d{1,3}){3}$", hostname)) == 0:
        reasons.append("Domain has a registered name")

    # Risk breakdown
    phishing_risk = sum(f["weight"] for f in findings if f.get("rule") in (
        "brand_impersonation", "credential_path", "at_symbol_trick",
        "punycode_domain", "url_shortener"
    ))
    malware_risk = sum(f["weight"] for f in findings if f.get("rule") in (
        "ip_as_host", "excessive_subdomains", "excessive_hyphens"
    ))
    reputation_risk = sum(f["weight"] for f in findings if f.get("rule") in (
        "suspicious_tld", "no_https"
    ))

    return {
        "target": raw_url,
        "domain": domain,
        "hostname": hostname,
        "ip_address": ip_address,
        "ssl": ssl_info,
        "redirect_chain": redirects,
        "findings": findings,
        "risk_score": risk_score,
        "confidence_score": confidence_score,
        "verdict": verdict,
        "reasons": reasons[:6],
        "risk_breakdown": {
            "phishing": min(100, phishing_risk),
            "malware": min(100, malware_risk),
            "reputation": min(100, reputation_risk),
        },
    }


def analyze_email_or_message(text: str) -> dict:
    """
    Analyzes raw email/message body text for phishing / social-engineering
    signals. Also extracts and scores any embedded URLs.
    """
    findings = []
    lower = text.lower()

    urgency_hits = [w for w in URGENCY_WORDS if w in lower]
    if urgency_hits:
        findings.append({"rule": "urgency_language", "weight": min(25, 8 * len(urgency_hits)),
            "detail": f"Contains urgency/fear-based phrases ({', '.join(urgency_hits[:4])}) "
                      "designed to pressure quick, unthinking action."})

    if re.search(r"(dear (customer|user|valued member)|to whom it may concern)", lower):
        findings.append({"rule": "generic_greeting", "weight": 10,
            "detail": "Uses a generic greeting instead of your name, suggesting "
                      "a mass-sent phishing template rather than a personal message."})

    if re.search(r"(win|won|prize|lottery|claim your|free gift|congratulations)", lower):
        findings.append({"rule": "prize_bait", "weight": 20,
            "detail": "Contains 'prize/lottery/free gift' bait language, a "
                      "classic social-engineering hook."})

    if re.search(r"(bank account|social security|ssn|credit card number|otp|one[- ]time password|cvv)", lower):
        findings.append({"rule": "sensitive_data_request", "weight": 30,
            "detail": "Directly requests sensitive personal or financial "
                      "information, which legitimate organizations rarely do by "
                      "email/message."})

    urls = re.findall(r"https?://[^\s\"'<>]+|www\.[^\s\"'<>]+", text)
    url_results = [analyze_url(u) for u in urls[:5]]
    if url_results:
        max_url_risk = max(r["risk_score"] for r in url_results)
        findings.append({"rule": "embedded_link_risk", "weight": min(30, max_url_risk // 3),
            "detail": f"Contains {len(urls)} embedded link(s); the riskiest scored "
                      f"{max_url_risk}/100 on its own analysis."})

    risk_score = min(100, sum(f["weight"] for f in findings))
    confidence_score = min(95, 55 + len(findings) * 8) if findings else 65

    if risk_score >= 60:
        verdict = "malicious"
    elif risk_score >= 25:
        verdict = "suspicious"
    else:
        verdict = "safe"

    return {
        "target": text[:200],
        "findings": findings,
        "embedded_urls": url_results,
        "risk_score": risk_score,
        "confidence_score": confidence_score,
        "verdict": verdict,
    }
