import os
import uuid
import logging

from flask import Blueprint, request, jsonify, send_file, current_app

import database as db
from modules import url_analyzer, ai_copilot, qr_analyzer, website_analyzer, password_analyzer
from modules.ml_classifier import predict_risk, extract_features
from modules.report_generator import generate_incident_report
from config import Config

logger = logging.getLogger(__name__)

scan_bp = Blueprint("scan", __name__, url_prefix="/api/scan")


def _allowed_image(filename: str) -> bool:
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    return ext in Config.ALLOWED_IMAGE_EXTENSIONS


def _finish_scan(scan_type, target, result, kind_label, extra_explainer=None):
    """Shared: store scan, build AI explanation, generate PDF report."""
    explain_result = extra_explainer(result) if extra_explainer else ai_copilot.explain(result, kind_label)
    explanation_text = explain_result.get("insight", "")
    recommendation = explain_result.get("recommendation", "")
    trust_signals = explain_result.get("trust_signals", [])
    ml_analysis = explain_result.get("ml_analysis", {})

    scan_id = db.insert_scan(
        scan_type=scan_type,
        target=target,
        verdict=result["verdict"],
        risk_score=result["risk_score"],
        confidence_score=result["confidence_score"],
        findings=result.get("findings", []),
        explanation=explanation_text,
    )

    report_path = generate_incident_report(
        scan_id=scan_id, scan_type=scan_type, target=target,
        verdict=result["verdict"], risk_score=result["risk_score"],
        confidence_score=result["confidence_score"],
        findings=result.get("findings", []), explanation=explanation_text,
    )
    db.update_scan_report_path(scan_id, report_path)

    response = {
        "scan_id": scan_id,
        "report_url": f"/api/scan/report/{scan_id}",
        "insight": explanation_text,
        "recommendation": recommendation,
        "trust_signals": trust_signals,
        "ml_analysis": ml_analysis,
        "tech_stack": {
            "Backend": "Python (Flask)",
            "AI Engine": "Hybrid Detection (Rule-based + ML)",
            "Database": "SQLite",
            "Security Layer": "SSL Validation + Header Analysis",
            "QR Scanner": "Pyzbar + PIL",
            "PDF Engine": "ReportLab",
            "Frontend": "HTML, CSS, JavaScript",
            "Analytics": "Chart.js",
            "Deployment": "Render / Vercel",
        },
        **result,
    }
    # Remove old 'explanation' key to avoid confusion
    response.pop("explanation", None)
    return response


@scan_bp.route("/url", methods=["POST"])
def scan_url():
    data = request.get_json(silent=True) or {}
    url = (data.get("url") or "").strip()
    if not url:
        return jsonify({"error": "Missing 'url' field."}), 400

    result = url_analyzer.analyze_url(url)
    response = _finish_scan("url", url, result, "URL")
    return jsonify(response)


@scan_bp.route("/message", methods=["POST"])
def scan_message():
    data = request.get_json(silent=True) or {}
    text = (data.get("text") or "").strip()
    if not text:
        return jsonify({"error": "Missing 'text' field."}), 400

    result = url_analyzer.analyze_email_or_message(text)
    response = _finish_scan("message", text, result, "email/message")
    return jsonify(response)


@scan_bp.route("/qr", methods=["POST"])
def scan_qr():
    if "image" not in request.files:
        return jsonify({"error": "No image file uploaded (field name 'image')."}), 400

    file = request.files["image"]
    if file.filename == "" or not _allowed_image(file.filename):
        return jsonify({"error": "Invalid or missing image file."}), 400

    os.makedirs(Config.UPLOAD_DIR, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}_{file.filename}"
    filepath = os.path.join(Config.UPLOAD_DIR, safe_name)
    file.save(filepath)

    try:
        result = qr_analyzer.analyze_qr_image(filepath)
    finally:
        if os.path.exists(filepath):
            os.remove(filepath)

    if result.get("error") and result.get("decoded") is None:
        return jsonify({"error": result["error"]}), 422

    # If it wasn't a URL, short-circuit with a simple response (no threat scoring)
    if "verdict" not in result:
        return jsonify(result)

    response = _finish_scan("qr", result.get("decoded", ""), result, "QR code")
    response["decoded"] = result.get("decoded")
    response["qr_content_type"] = result.get("qr_content_type")
    return jsonify(response)


@scan_bp.route("/website", methods=["POST"])
def scan_website():
    data = request.get_json(silent=True) or {}
    url = (data.get("url") or "").strip()
    if not url:
        return jsonify({"error": "Missing 'url' field."}), 400

    result = website_analyzer.analyze_website(url)

    # Normalize into the same {risk_score, confidence_score, verdict, findings} shape
    security_score = result["security_score"]
    risk_score = 100 - security_score
    verdict = "malicious" if risk_score >= 60 else "suspicious" if risk_score >= 25 else "safe"
    normalized = {
        "risk_score": risk_score,
        "confidence_score": 85,
        "verdict": verdict,
        "findings": [{"rule": "missing_header", "detail": h, "weight": 10}
                      for h in result.get("header_findings", [])],
        **result,
    }

    response = _finish_scan("website", url, normalized, "website", extra_explainer=lambda r: ai_copilot.explain_website(result))

    scan_id = response["scan_id"]
    db.insert_website_scan(
        scan_id=scan_id, domain=result["domain"], ssl_valid=result["ssl"].get("valid"),
        ssl_details=result["ssl"], headers=result["headers"],
        reputation_score=result["reputation_score"], security_score=result["security_score"],
    )
    return jsonify(response)


@scan_bp.route("/password", methods=["POST"])
def scan_password():
    data = request.get_json(silent=True) or {}
    password = data.get("password") or ""
    if not password:
        return jsonify({"error": "Missing 'password' field."}), 400

    result = password_analyzer.analyze_password(password)
    # Password results are NEVER stored in the DB or logged (privacy by design)
    return jsonify(result)


@scan_bp.route("/password/generate", methods=["GET"])
def generate_password():
    length = request.args.get("length", default=16, type=int)
    use_symbols = request.args.get("symbols", default="1") == "1"
    pwd = password_analyzer.generate_secure_password(length=length, use_symbols=use_symbols)
    return jsonify({"password": pwd, "analysis": password_analyzer.analyze_password(pwd)})


@scan_bp.route("/report/<int:scan_id>", methods=["GET"])
def download_report(scan_id):
    scan = db.get_scan(scan_id)
    if not scan or not scan.get("report_path") or not os.path.exists(scan["report_path"]):
        return jsonify({"error": "Report not found."}), 404
    return send_file(scan["report_path"], as_attachment=True,
                      download_name=os.path.basename(scan["report_path"]))
