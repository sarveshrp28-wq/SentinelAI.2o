"""
Safe Link Sentinel - AI Security Copilot (ML-Enhanced)

Generates contextual, findings-driven security explanations.
Each verdict produces a unique insight based on exactly what
the rule engine and ML classifier detected — no generic text.

No paid APIs. Fully offline. Pure Python + sklearn.
"""

import logging
from modules.ml_classifier import predict_risk

logger = logging.getLogger(__name__)


def _contextual_insight(verdict: str, risk: int, findings: list, kind: str) -> str:
    """Build a specific, contextual insight sentence from the findings."""
    if not findings or verdict == "safe":
        if kind == "website":
            return (
                "This website appears safe — it has a valid SSL certificate, "
                "proper security headers, and a clean domain reputation."
            )
        if kind in ("URL", "url"):
            return (
                "This URL appears safe because it uses HTTPS, belongs to a "
                "trusted domain, and no phishing or malware indicators were detected."
            )
        return (
            f"This {kind} appears legitimate — no suspicious patterns, "
            "urgency language, or dangerous links were found."
        )

    # Sort findings by weight (most important first)
    sorted_f = sorted(findings, key=lambda x: -x.get("weight", 0))
    top = sorted_f[0]

    if verdict == "malicious":
        detail = top.get("detail", "")
        if "brand" in top.get("rule", "") or "impersonation" in top.get("rule", ""):
            return (
                "This is highly suspicious — it impersonates a well-known brand to "
                "trick you into revealing credentials or personal information."
            )
        if "ip" in top.get("rule", ""):
            return (
                "The link uses a raw IP address instead of a domain name, a technique "
                "commonly used to bypass domain-based security filters and hide the "
                "true destination."
            )
        if "urgency" in top.get("rule", "") or "prize" in top.get("rule", ""):
            return (
                "This message uses classic social-engineering tactics — urgency, "
                "fear, or a prize lure — to pressure you into acting without thinking."
            )
        return (
            f"A critical threat indicator was detected: {detail[:120]}. "
            "This strongly suggests a targeted attack."
        )

    if verdict == "suspicious":
        detail = top.get("detail", "")
        if "url_shortener" in top.get("rule", ""):
            return (
                "The link is cloaked behind a URL shortener, making its final "
                "destination invisible until clicked. Combined with other signals, "
                "this warrants caution."
            )
        if "tld" in top.get("rule", ""):
            return (
                f"The domain uses a rarely-seen top-level domain that is frequently "
                f"abused for phishing due to minimal registration checks."
            )
        messages = {
            "generic_greeting": "Uses a generic greeting instead of your name — a hallmark of mass phishing campaigns.",
            "sensitive_data_request": "Directly asks for sensitive personal or financial information, which legitimate entities rarely do by message.",
            "credential_path": "The URL path contains login or verification keywords consistent with credential-harvesting pages.",
            "punycode_domain": "Uses Punycode encoding to visually spoof a trusted domain with lookalike characters.",
        }
        for rule_key, msg in messages.items():
            if rule_key in top.get("rule", ""):
                return msg

        return (
            f"Mixed signals detected — {detail[:100].lower()}. "
            "While not conclusively malicious, caution is advised."
        )

    return (
        f"No significant threats were identified for this {kind}. "
        "Standard security checks passed without triggering any alerts."
    )


def _recommendation(verdict: str) -> str:
    recommendations = {
        "malicious": (
            "Do not click any links, download attachments, or enter credentials. "
            "Report the source to your security team and delete the message immediately."
        ),
        "suspicious": (
            "Verify through an independent, official channel before responding or "
            "clicking any links. When in doubt, contact the organization directly."
        ),
        "safe": (
            "No action required. However, stay vigilant — phishing attacks are "
            "becoming increasingly sophisticated."
        ),
    }
    return recommendations.get(verdict, recommendations["safe"])


def _trust_signals(result: dict, kind: str = "item") -> list:
    signals = []
    target = result.get("target", "")
    findings = result.get("findings", [])
    rule_ids = {f.get("rule") for f in findings}
    has_domain = bool(result.get("domain") or result.get("hostname")) or target.startswith(("http://", "https://"))

    if has_domain:
        if target.startswith("https://") or target.startswith("https:"):
            signals.append("HTTPS Enabled")
        if "no_https" not in rule_ids:
            signals.append("Connection uses encryption")
        if not any(f.get("weight", 0) > 20 for f in findings):
            signals.append("No high-risk indicators found")
        if "brand_impersonation" not in rule_ids:
            signals.append("No brand impersonation detected")
        if "suspicious_tld" not in rule_ids:
            signals.append("Domain uses a standard top-level domain")
    else:
        if "urgency_language" not in rule_ids:
            signals.append("No urgency or threat language detected")
        if not rule_ids & {"credential_request", "otp_request", "sensitive_data_request"}:
            signals.append("No password or OTP request detected")
        if "financial_fraud" not in rule_ids:
            signals.append("No financial-fraud indicators detected")
        if not rule_ids & {"embedded_link_risk", "suspicious_domain", "malicious_redirect"}:
            signals.append("No suspicious embedded links detected")
        if not any(f.get("weight", 0) > 20 for f in findings):
            signals.append("No high-risk indicators found")

    return signals[:4]


def explain(scan_result: dict, kind: str = "item") -> dict:
    """
    Build a structured explanation from a rule-engine result dict.
    
    Returns a dict with keys:
        insight: str — contextual one-paragraph explanation
        recommendation: str — actionable advice
        trust_signals: list[str] — positive security signals
    """
    verdict = scan_result.get("verdict", "safe")
    risk = scan_result.get("risk_score", 0)
    findings = scan_result.get("findings", [])

    ml_result = None
    try:
        ml_result = predict_risk(scan_result)
    except Exception as exc:
        logger.warning("ML copilot skipped: %s", exc)

    insight = _contextual_insight(verdict, risk, findings, kind)
    recommendation = _recommendation(verdict)
    signals = _trust_signals(scan_result, kind)

    result = {
        "insight": insight,
        "recommendation": recommendation,
        "trust_signals": signals,
    }

    if ml_result:
        result["ml_analysis"] = {
            "ml_verdict": ml_result["ml_verdict"],
            "ml_risk_score": ml_result["ml_risk_score"],
            "ml_confidence": ml_result["ml_confidence"],
            "ml_probabilities": ml_result["ml_probabilities"],
            "top_features": ml_result["top_features"],
        }

    return result


def explain_website(site_result: dict) -> dict:
    """Explanation specifically for the Website Security Analyzer output."""
    score = site_result.get("security_score", 0)
    ssl = site_result.get("ssl", {})
    headers = site_result.get("header_findings", [])
    rep = site_result.get("reputation_score", 100)

    risk = 100 - score
    verdict = "malicious" if risk >= 60 else "suspicious" if risk >= 25 else "safe"

    lines = []
    if ssl.get("valid"):
        lines.append("SSL certificate is valid")
    else:
        lines.append(f"SSL issue: {ssl.get('error', 'no valid certificate')}")

    if headers:
        lines.append(f"{len(headers)} security header(s) missing")
    else:
        lines.append("All key security headers present")

    if rep < 60:
        lines.append("Domain reputation is poor")
    elif rep < 80:
        lines.append("Domain reputation is average")
    else:
        lines.append("Domain has good reputation")

    if verdict == "safe":
        insight = (
            "This website appears safe — it has a valid SSL certificate, "
            "proper security headers, and a clean domain reputation."
        )
    elif verdict == "suspicious":
        insight = (
            f"This website raises some concerns: {', '.join(lines)}. "
            "While not conclusively malicious, exercise caution when sharing data."
        )
    else:
        insight = (
            f"This website is risky: {', '.join(lines)}. "
            "Avoid submitting any personal or financial information."
        )

    recommendation = _recommendation(verdict)

    result = {
        "insight": insight,
        "recommendation": recommendation,
        "trust_signals": [],
    }

    if ssl.get("valid"):
        result["trust_signals"].append("Valid SSL certificate")
    if not headers:
        result["trust_signals"].append("All security headers present")
    if rep >= 80:
        result["trust_signals"].append("Good domain reputation")

    try:
        wrapped = {
            "target": site_result.get("domain", ""),
            "findings": [
                {"rule": "missing_header", "detail": h, "weight": 10}
                for h in site_result.get("header_findings", [])
            ]
            + (
                [{"rule": "ssl_invalid", "detail": "Invalid SSL", "weight": 25}]
                if not ssl.get("valid")
                else []
            ),
            "risk_score": risk,
            "confidence_score": 85,
            "verdict": verdict,
        }
        ml_result = predict_risk(wrapped)
        result["ml_analysis"] = {
            "ml_verdict": ml_result["ml_verdict"],
            "ml_risk_score": ml_result["ml_risk_score"],
            "ml_confidence": ml_result["ml_confidence"],
            "ml_probabilities": ml_result["ml_probabilities"],
            "top_features": ml_result["top_features"],
        }
    except Exception as exc:
        logger.warning("ML copilot skipped for website: %s", exc)

    return result
