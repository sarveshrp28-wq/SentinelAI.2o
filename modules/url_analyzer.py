"""
Safe Link Sentinel - URL & Email Threat Detection Engine

Deterministic, rule-based scoring (no external ML API calls needed).
Every finding is a (rule_id, description, weight) tuple so the AI
Copilot can explain *exactly* why a verdict was reached.
"""

import queue
import re
import socket
import ssl
import threading
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from functools import lru_cache
from urllib.parse import urlparse

import requests

try:
    import dns.resolver
    HAS_DNS = True
except ImportError:
    HAS_DNS = False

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

CREDENTIAL_REQUEST_RE = re.compile(
    r"\b(confirm|verify|reset|enter|provide|send|share|update|submit)\b.{0,60}"
    r"\b(password|credentials?|login details?|sign[- ]?in details?)\b|"
    r"\b(password|credentials?|login details?)\b.{0,40}\b(required|needed|expired|invalid)\b",
    re.IGNORECASE,
)
OTP_REQUEST_RE = re.compile(
    r"\b(otp|one[- ]?time (password|code|passcode)|verification code|security code|auth(entication)? code)\b",
    re.IGNORECASE,
)
ACCOUNT_THREAT_RE = re.compile(
    r"\b(account|profile|access)\b.{0,50}\b(suspend(ed)?|locked|restricted|closed|deactivat(ed|ion)?|disabled|terminated)\b|"
    r"\b(unusual activity|suspicious activity|unauthorized access)\b",
    re.IGNORECASE,
)
FINANCIAL_FRAUD_RE = re.compile(
    r"\b(wire transfer|bank details?|routing number|iban|gift card|bitcoin|crypto(wallet|currency)?|"
    r"invoice|payment confirmation|refund|tax payment|payment due|credit card number|cvv)\b",
    re.IGNORECASE,
)
SOCIAL_ENGINEERING_RE = re.compile(
    r"\b(act now|do not (share|tell|reply)|confidential|as soon as possible|click (here|the link)|"
    r"follow the link|reply to this|forward this|do not ignore)\b",
    re.IGNORECASE,
)
AUTHORITY_IMPERSONATION_RE = re.compile(
    r"\b(ceo|chief executive|it department|support team|legal action|government agency|irs|police)\b",
    re.IGNORECASE,
)


def severity_for_score(score: int) -> str:
    if score >= 75:
        return "critical"
    if score >= 60:
        return "high"
    if score >= 25:
        return "medium"
    return "low"


def classify_findings(findings: list, verdict: str) -> str:
    rules = {f.get("rule") for f in findings}
    if rules & {"credential_request", "otp_request", "sensitive_data_request"}:
        return "Credential harvesting"
    if rules & {"financial_fraud"}:
        return "Financial fraud"
    if rules & {"brand_impersonation", "authority_impersonation"}:
        return "Brand or authority impersonation"
    if rules & {"malicious_redirect", "embedded_link_risk", "suspicious_domain", "url_shortener"}:
        return "Malicious or cloaked link"
    if rules & {"urgency_language", "social_engineering", "prize_bait", "generic_greeting"}:
        return "Phishing / social engineering"
    if verdict == "safe":
        return "No active threat classification"
    return "Suspicious content"


def redirect_crosses_domain(result: dict) -> str | None:
    chain = result.get("redirect_chain") or []
    if len(chain) < 2:
        return None
    first = urlparse(chain[0].get("url", "")).hostname or ""
    last = urlparse(chain[-1].get("url", "")).hostname or ""
    if not first or not last or chain[-1].get("code") == 0:
        return None
    if _registered_domain(first) != _registered_domain(last):
        return f"{first} → {last}"
    return None


def _registered_domain(hostname: str) -> str:
    if HAS_TLDEXTRACT:
        ext = tldextract.extract(hostname)
        return f"{ext.domain}.{ext.suffix}".lower()
    parts = hostname.lower().split(".")
    return ".".join(parts[-2:]) if len(parts) >= 2 else hostname.lower()


def _socket_resolve(hostname: str) -> str:
    result = queue.Queue(maxsize=1)

    def worker():
        try:
            result.put(socket.gethostbyname(hostname))
        except Exception:
            result.put("Unknown")

    thread = threading.Thread(target=worker, daemon=True)
    thread.start()
    thread.join(2)
    try:
        return result.get_nowait()
    except queue.Empty:
        return "Unknown"


@lru_cache(maxsize=512)
def resolve_ip(hostname: str) -> str:
    if not hostname:
        return "Unknown"
    if HAS_DNS:
        try:
            answers = dns.resolver.resolve(hostname, "A", lifetime=2)
            if answers:
                return answers[0].to_text()
        except Exception:
            return "Unknown"
    return _socket_resolve(hostname)


def check_ssl_for_host(hostname: str, ip_address: str | None = None) -> dict:
    invalid = {"valid": False, "issuer": "N/A", "expires": "N/A"}
    ip_address = ip_address or resolve_ip(hostname)
    if ip_address == "Unknown":
        return invalid
    try:
        ctx = ssl.create_default_context()
        with socket.create_connection((ip_address, 443), timeout=Config.REQUEST_TIMEOUT) as sock:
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
        return invalid


def follow_redirects(url: str, ip_address: str | None = None) -> list:
    try:
        if ip_address == "Unknown":
            return [{"url": url, "code": 0}]
        resp = requests.get(
            url,
            timeout=(2, min(4, Config.REQUEST_TIMEOUT)),
            allow_redirects=True,
            stream=True,
        )
        chain = []
        if resp.history:
            for r in resp.history:
                chain.append({"url": r.url, "code": r.status_code})
        chain.append({"url": resp.url, "code": resp.status_code})
        resp.close()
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
    with ThreadPoolExecutor(max_workers=2) as executor:
        ssl_future = executor.submit(check_ssl_for_host, hostname, ip_address)
        redirect_future = executor.submit(follow_redirects, raw_url, ip_address)
        ssl_info = ssl_future.result()
        redirects = redirect_future.result()

    reasons = [f["detail"] for f in findings[:5]]
    if not reasons:
        reasons.append("No phishing, impersonation or suspicious-domain indicators were detected")
        if parsed.scheme == "https":
            reasons.append("Uses HTTPS encryption")
        if ssl_info.get("valid"):
            reasons.append(f"Valid SSL certificate ({ssl_info.get('issuer', 'Unknown')})")
        if tld not in SUSPICIOUS_TLDS:
            reasons.append("Domain uses a standard top-level domain")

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
        "severity": severity_for_score(risk_score),
        "threat_classification": classify_findings(findings, verdict),
        "reasons": reasons[:6],
        "risk_breakdown": {
            "phishing": min(100, phishing_risk),
            "malware": min(100, malware_risk),
            "reputation": min(100, reputation_risk),
        },
    }


def analyze_email_or_message(text: str) -> dict:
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
            "detail": "Contains prize, lottery or free-gift bait language, a "
                      "classic social-engineering hook."})

    if re.search(r"(bank account|social security|ssn|credit card number|cvv)", lower):
        findings.append({"rule": "sensitive_data_request", "weight": 30,
            "detail": "Directly requests sensitive personal or financial "
                      "information, which legitimate organizations rarely do by "
                      "email/message."})

    if CREDENTIAL_REQUEST_RE.search(text):
        findings.append({"rule": "credential_request", "weight": 25,
            "detail": "Asks the recipient to confirm, reset or provide a password "
                      "or login credentials — a common credential-harvesting lure."})

    otp_hits = OTP_REQUEST_RE.findall(text)
    if otp_hits:
        findings.append({"rule": "otp_request", "weight": 25,
            "detail": "References a one-time password, verification code or "
                      "security code, which attackers commonly try to intercept."})

    if ACCOUNT_THREAT_RE.search(text):
        findings.append({"rule": "account_threat", "weight": 20,
            "detail": "Claims the account is suspended, locked, restricted or "
                      "has unusual activity to create fear and force immediate action."})

    if FINANCIAL_FRAUD_RE.search(text):
        findings.append({"rule": "financial_fraud", "weight": 20,
            "detail": "Contains financial-fraud indicators such as wire transfers, "
                      "bank details, gift cards, crypto wallets or invoice payments."})

    if SOCIAL_ENGINEERING_RE.search(text):
        findings.append({"rule": "social_engineering", "weight": 10,
            "detail": "Uses pressure or secrecy language such as 'act now', "
                      "'click here', 'confidential' or 'do not share'."})

    brand_hits = [brand for brand in BRAND_KEYWORDS if re.search(rf"\b{re.escape(brand)}\b", lower)]
    suspicious_context = re.search(
        r"(account|password|verify|login|secure|suspend|locked|urgent|click|refund|payment)", lower
    )
    if brand_hits and suspicious_context:
        findings.append({"rule": "brand_impersonation", "weight": 15,
            "detail": f"References trusted brand names ({', '.join(brand_hits[:3])}) "
                      "alongside account or payment language without a verifiable sender domain."})

    if AUTHORITY_IMPERSONATION_RE.search(text) and re.search(r"(verify|provide|send|click|confirm|pay)", lower):
        findings.append({"rule": "authority_impersonation", "weight": 15,
            "detail": "Invokes authority figures or departments (CEO, IT, legal, "
                      "government) while requesting an action, a common pretext tactic."})

    urls = re.findall(r"https?://[^\s\"'<>]+|www\.[^\s\"'<>]+", text)
    unique_urls = list(dict.fromkeys(urls))[:5]
    url_results = []
    if unique_urls:
        with ThreadPoolExecutor(max_workers=min(5, len(unique_urls))) as executor:
            url_results = list(executor.map(analyze_url, unique_urls))

    if url_results:
        max_url_risk = max(r["risk_score"] for r in url_results)
        findings.append({"rule": "embedded_link_risk", "weight": min(30, max_url_risk // 3),
            "detail": f"Contains {len(urls)} embedded link(s); the riskiest scored "
                      f"{max_url_risk}/100 on its own analysis."})

        suspicious_details = []
        for url_result in url_results:
            for url_finding in url_result.get("findings", []):
                if url_finding.get("rule") in {
                    "suspicious_tld", "url_shortener", "brand_impersonation",
                    "punycode_domain", "ip_as_host", "at_symbol_trick"
                }:
                    host = url_result.get("hostname") or url_result.get("target", "unknown")
                    suspicious_details.append(f"{url_finding['rule']} ({host})")
        if suspicious_details:
            findings.append({"rule": "suspicious_domain", "weight": 15,
                "detail": "Embedded links use suspicious domains or cloaking: "
                          + ", ".join(sorted(set(suspicious_details))[:3]) + "."})

        redirects = [value for value in (redirect_crosses_domain(r) for r in url_results) if value]
        if redirects:
            findings.append({"rule": "malicious_redirect", "weight": 15,
                "detail": "Embedded link(s) redirect across domains: "
                          + ", ".join(redirects[:2]) + "."})

    risk_score = min(100, sum(f["weight"] for f in findings))
    confidence_score = min(95, 55 + len(findings) * 8) if findings else 65

    if risk_score >= 60:
        verdict = "malicious"
    elif risk_score >= 25:
        verdict = "suspicious"
    else:
        verdict = "safe"

    reasons = [f["detail"] for f in findings[:6]]
    if not reasons:
        reasons.append("No urgency, credential, financial or suspicious-link signals were detected")

    phishing_weight = sum(f["weight"] for f in findings if f["rule"] in {
        "brand_impersonation", "authority_impersonation", "credential_request",
        "otp_request", "sensitive_data_request", "embedded_link_risk"
    })
    malware_weight = sum(f["weight"] for f in findings if f["rule"] in {
        "suspicious_domain", "malicious_redirect"
    })
    reputation_weight = sum(f["weight"] for f in findings if f["rule"] in {
        "generic_greeting", "social_engineering", "urgency_language", "prize_bait", "account_threat"
    }) // 2

    return {
        "target": text[:200],
        "content_length": len(text),
        "embedded_url_count": len(url_results),
        "findings": findings,
        "embedded_urls": url_results,
        "risk_score": risk_score,
        "confidence_score": confidence_score,
        "verdict": verdict,
        "severity": severity_for_score(risk_score),
        "threat_classification": classify_findings(findings, verdict),
        "reasons": reasons,
        "risk_breakdown": {
            "phishing": min(100, phishing_weight),
            "malware": min(100, malware_weight),
            "reputation": min(100, reputation_weight),
        },
    }
