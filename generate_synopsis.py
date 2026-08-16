from reportlab.lib.pagesizes import A4
from reportlab.lib.units import inch, mm
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY, TA_RIGHT
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    PageBreak, HRFlowable, KeepTogether
)
from reportlab.lib.colors import HexColor, black, white, Color
from reportlab.lib import colors
import os

OUTPUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "Synopsis_SAFE_LINK_SENTINEL.pdf")

doc = SimpleDocTemplate(
    OUTPUT,
    pagesize=A4,
    topMargin=0.8*inch,
    bottomMargin=0.8*inch,
    leftMargin=1*inch,
    rightMargin=1*inch,
    title="Synopsis - SAFE LINK SENTINEL",
    author="SAFE LINK SENTINEL Team",
)

styles = getSampleStyleSheet()

# -- Custom styles --
title_style = ParagraphStyle(
    "Title2", parent=styles["Title"],
    fontSize=22, leading=28, spaceAfter=4,
    alignment=TA_CENTER, textColor=HexColor("#1a237e"),
)

subtitle_style = ParagraphStyle(
    "Subtitle2", parent=styles["Normal"],
    fontSize=13, leading=17, spaceAfter=18,
    alignment=TA_CENTER, textColor=HexColor("#455a64"),
)

h1 = ParagraphStyle(
    "H1", parent=styles["Heading1"],
    fontSize=16, leading=20, spaceBefore=18, spaceAfter=8,
    textColor=HexColor("#1a237e"),
    borderPadding=(0, 0, 2, 0),
)

h2 = ParagraphStyle(
    "H2", parent=styles["Heading2"],
    fontSize=13, leading=17, spaceBefore=12, spaceAfter=6,
    textColor=HexColor("#283593"),
)

body = ParagraphStyle(
    "Body2", parent=styles["Normal"],
    fontSize=11, leading=16, spaceAfter=6,
    alignment=TA_JUSTIFY,
)

bullet_style = ParagraphStyle(
    "Bullet2", parent=body,
    leftIndent=20, bulletIndent=8,
    spaceAfter=3,
)

signature_line = ParagraphStyle(
    "Sig", parent=styles["Normal"],
    fontSize=11, leading=14, spaceAfter=2,
    alignment=TA_CENTER,
)

footer_style = ParagraphStyle(
    "Footer2", parent=styles["Normal"],
    fontSize=10, leading=14, alignment=TA_CENTER,
    textColor=HexColor("#757575"),
)

def heading(text):
    return Paragraph(text, h1)

def subheading(text):
    return Paragraph(text, h2)

def para(text):
    return Paragraph(text, body)

def bullet(text):
    return Paragraph(f"<bullet>&bull;</bullet> {text}", bullet_style)

def spacer(h=6):
    return Spacer(1, h)

def hr():
    return HRFlowable(width="100%", thickness=0.5, color=HexColor("#B0BEC5"), spaceAfter=8, spaceBefore=4)

story = []

# ─── COVER / TITLE PAGE ───
story.append(Spacer(1, 1.8*inch))
story.append(Paragraph("SYNOPSIS", ParagraphStyle(
    "Label", parent=title_style, fontSize=14, textColor=HexColor("#78909c"),
    spaceAfter=6,
)))
story.append(Paragraph("SAFE LINK SENTINEL", title_style))
story.append(Paragraph("AI-Powered Threat Intelligence Platform", subtitle_style))

story.append(hr())
story.append(spacer(20))

info_table = Table(
    [["Project Title", ":  SAFE LINK SENTINEL - AI Threat Intelligence Platform"],
     ["Category",     ":  Cybersecurity / AI / Machine Learning"],
     ["Platform",     ":  Web (Flask + Python)"],
     ["Submitted by", ":  SAFE LINK SENTINEL Development Team"]],
    colWidths=[120, 380],
)
info_table.setStyle(TableStyle([
    ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
    ("FONTNAME", (1, 0), (1, -1), "Helvetica"),
    ("FONTSIZE", (0, 0), (-1, -1), 11),
    ("TEXTCOLOR", (0, 0), (-1, -1), HexColor("#37474f")),
    ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ("TOPPADDING", (0, 0), (-1, -1), 6),
    ("ALIGN", (0, 0), (0, -1), "RIGHT"),
    ("ALIGN", (1, 0), (1, -1), "LEFT"),
    ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
]))
story.append(info_table)

story.append(Spacer(1, 1.2*inch))

# Guide / HOD / Principal placeholders
sig_data = [
    [Paragraph("Signature of the Guide", signature_line),
     Paragraph("Signature of the HOD", signature_line),
     Paragraph("Signature of the Principal", signature_line)],
    [spacer(30), spacer(30), spacer(30)],
    [Paragraph("________________________", signature_line),
     Paragraph("________________________", signature_line),
     Paragraph("________________________", signature_line)],
]
sig_table = Table(sig_data, colWidths=[180, 180, 180])
sig_table.setStyle(TableStyle([
    ("ALIGN", (0, 0), (-1, -1), "CENTER"),
    ("VALIGN", (0, 0), (-1, -1), "BOTTOM"),
    ("TOPPADDING", (0, 2), (-1, 2), 4),
]))
story.append(sig_table)

story.append(PageBreak())

# ─── 1. SYNOPSIS ───
story.append(heading("1. Synopsis"))
story.append(para(
    "Safe Link Sentinel is an AI-powered cybersecurity platform designed to scan, analyze, and report "
    "threats from URLs, emails, and QR codes in real-time. It combines rule-based detection, "
    "machine learning models, and AI-generated explanations (Copilot-style insights) to deliver "
    "a comprehensive threat intelligence solution. The system provides risk scoring (0-100), "
    "confidence levels, verdict classification (Safe / Suspicious / Malicious), and downloadable "
    "PDF incident reports. Safe Link Sentinel operates fully offline with no external API dependencies, "
    "making it suitable for air-gapped and privacy-sensitive environments."
))
story.append(spacer())

# ─── 2. EXISTING SYSTEM ───
story.append(heading("2. Existing System"))
story.append(para(
    "Most existing threat detection tools suffer from the following drawbacks:"
))
story.append(bullet("Reliance on third-party APIs (VirusTotal, AbuseIPDB) requiring internet connectivity."))
story.append(bullet("High latency due to external database lookups."))
story.append(bullet("Limited explainability — provide a score but no human-readable reasoning."))
story.append(bullet("No offline capability; cannot function in isolated network environments."))
story.append(bullet("Lack of integrated reporting; users must manually compile findings."))
story.append(bullet("No built-in phishing-specific detection for email content and QR codes."))
story.append(spacer())

# ─── 3. DFD Level 2 ───
story.append(heading("3. Data Flow Diagram - Level 2"))
story.append(para(
    "Level 2 DFD decomposes the Threat Analysis process into four sub-processes:"
))
story.append(bullet("<b>P1 - URL Analysis:</b> Receives URL input, extracts domain, checks TLD reputation, "
                    "verifies HTTPS, detects brand impersonation patterns, and scores risk."))
story.append(bullet("<b>P2 - Email Analysis:</b> Receives message text, detects urgency phrases, "
                    "checks sender patterns, extracts embedded URLs, and classifies phishing likelihood."))
story.append(bullet("<b>P3 - QR Analysis:</b> Receives image data, decodes QR content via Pyzbar, "
                    "classifies decoded content type, and passes URLs to P1 for further analysis."))
story.append(bullet("<b>P4 - ML Classification:</b> Receives feature vectors from P1/P2, runs "
                    "RandomForest model (120 estimators, 20 features), applies isotonic calibration, "
                    "and returns probability distribution across Safe/Suspicious/Malicious classes."))
story.append(spacer())
story.append(para(
    "<b>Data Stores:</b> D1 - Scan Database (SQLite), D2 - ML Model Cache (.pkl files).<br/>"
    "<b>External Entities:</b> User (provides input, receives results), PDF Generator (produces reports)."
))
story.append(spacer())

# ─── 4. DFD Level 3 ───
story.append(heading("4. Data Flow Diagram - Level 3"))
story.append(para(
    "Level 3 DFD provides a granular view of the ML Classification sub-process (P4):"
))
story.append(bullet("<b>P4.1 - Feature Extraction:</b> Converts raw scan results into 20 numerical features "
                    "including TLD risk score, URL length, entropy, digit ratio, brand keyword count, "
                    "special character count, subdomain depth, and path segment analysis."))
story.append(bullet("<b>P4.2 - Model Inference:</b> Loads cached RandomForest model, performs prediction "
                    "with probability output, and returns class probabilities."))
story.append(bullet("<b>P4.3 - Calibration:</b> Applies isotonic regression calibration to adjust "
                    "probability estimates for better reliability."))
story.append(bullet("<b>P4.4 - Score Blending:</b> Combines ML probabilities with rule-based risk scores "
                    "using weighted blending (60% ML, 40% rules) for final verdict."))
story.append(spacer())

# ─── 5. MODULES ───
story.append(heading("5. Modules"))
story.append(subheading("5.1 Admin Module"))
story.append(para(
    "The Admin module provides system management capabilities including:"
))
story.append(bullet("View and filter all scan history across URL, Email, and QR categories."))
story.append(bullet("Monitor threat alerts (auto-filtered malicious/suspicious scans)."))
story.append(bullet("Configure system settings: theme mode, auto-report generation, confirmation prompts."))
story.append(bullet("Access API key for external integrations."))
story.append(bullet("View system analytics via dashboard with Chart.js visualizations."))
story.append(spacer())
story.append(subheading("5.2 Scanner Module"))
story.append(para(
    "Handles URL scanning, email/message phishing detection, and QR code decoding with "
    "subsequent URL analysis. Each scanner implements rule-based heuristics specific to its input type."
))
story.append(spacer())
story.append(subheading("5.3 ML Classifier Module"))
story.append(para(
    "Implements a RandomForest classifier (scikit-learn) with 120 estimators, max depth of 12, "
    "trained on synthetically generated datasets. Features 20 engineered features including "
    "entropy, TLD reputation, brand keyword matching, and structural URL analysis. Includes "
    "isotonic calibration for probability reliability."
))
story.append(spacer())
story.append(subheading("5.4 AI Copilot Module"))
story.append(para(
    "Generates contextual, human-readable explanations for scan verdicts. Produces four outputs: "
    "insight text, actionable recommendation, trust signals (positive indicators), and ML analysis "
    "summary. Explanations are tailored per finding type (brand impersonation, URL shorteners, "
    "suspicious TLDs, urgency language)."
))
story.append(spacer())
story.append(subheading("5.5 Report Generator Module"))
story.append(para(
    "Creates PDF incident reports using ReportLab. Reports include scan type, target, verdict, "
    "risk score, confidence score, findings list, AI insight, and recommendation. Each report "
    "is stored and retrievable via a unique scan ID."
))
story.append(spacer())

# ─── 6. DFD Level 0 ───
story.append(heading("6. Data Flow Diagram - Level 0 (Context Diagram)"))
story.append(para(
    "The context diagram represents the entire SAFE LINK SENTINEL system as a single process interacting "
    "with two external entities:"
))
story.append(bullet("<b>User:</b> Provides URL, email text, or QR image as input. Receives scan results, "
                    "risk scores, AI explanations, and PDF reports as output."))
story.append(bullet("<b>PDF Generator:</b> Internal module that receives scan data and produces "
                    "downloadable PDF incident reports."))
story.append(spacer())
story.append(para(
    "<b>Data Flows:</b> Input (URL/text/image) &rarr; System &rarr; Output (verdict, scores, insight, report).<br/>"
    "<b>Data Store:</b> Scan Database (SQLite) storing all historical scans."
))
story.append(spacer())

# ─── 7. DFD Level 1 ───
story.append(heading("7. Data Flow Diagram - Level 1"))
story.append(para(
    "Level 1 DFD decomposes the system into four major processes:"
))
story.append(bullet("<b>1. Input Handler:</b> Validates and normalizes user input. Routes to appropriate "
                    "analyzer based on input type (URL/message/QR)."))
story.append(bullet("<b>2. Threat Analyzer:</b> Executes rule-based detection. For URLs: checks TLD, HTTPS, "
                    "brand keywords, URL structure. For emails: detects urgency, phishing patterns. "
                    "For QR: decodes and classifies content."))
story.append(bullet("<b>3. ML Engine:</b> Extracts features from analysis results, runs ML prediction, "
                    "calibrates probabilities, blends scores with rule-based results."))
story.append(bullet("<b>4. Output Generator:</b> Produces final response with verdict, scores, AI insight, "
                    "recommendation, trust signals, and optionally generates PDF report."))
story.append(spacer())
story.append(para(
    "<b>Data Stores:</b> Scan History DB, ML Model Cache.<br/>"
    "<b>Data Flows:</b> All flows are labeled with data content (e.g., 'URL string', 'feature vector', "
    "'verdict + scores', 'PDF binary')."
))
story.append(spacer())

# ─── 8. SOFTWARE REQUIREMENTS ───
story.append(heading("8. Software Requirements"))
sw_reqs = [
    ["Component", "Requirement"],
    ["Operating System", "Windows 10 / 11, Linux (Ubuntu 20.04+), macOS 12+"],
    ["Programming Language", "Python 3.9+"],
    ["Web Framework", "Flask 3.0+"],
    ["Machine Learning", "scikit-learn 1.3+ (RandomForest, IsotonicRegression)"],
    ["Database", "SQLite 3 (built-in) / PostgreSQL 15+ (optional upgrade)"],
    ["PDF Generation", "ReportLab 4.0+"],
    ["QR Decoding", "Pyzbar 0.1+ , Pillow 10+"],
    ["Charts & Visualization", "Chart.js 4.x (CDN)"],
    ["Frontend", "HTML5, CSS3, JavaScript (ES6)"],
    ["Python Packages", "Flask, scikit-learn, reportlab, pyzbar, pillow, numpy"],
    ["Browser Support", "Chrome 90+, Firefox 90+, Edge 90+, Safari 15+"],
]
sw_table = Table(sw_reqs, colWidths=[160, 340])
sw_table.setStyle(TableStyle([
    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
    ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
    ("FONTSIZE", (0, 0), (-1, -1), 10),
    ("BACKGROUND", (0, 0), (-1, 0), HexColor("#1a237e")),
    ("TEXTCOLOR", (0, 0), (-1, 0), white),
    ("TEXTCOLOR", (0, 1), (-1, -1), HexColor("#37474f")),
    ("ALIGN", (0, 0), (-1, 0), "CENTER"),
    ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ("GRID", (0, 0), (-1, -1), 0.5, HexColor("#B0BEC5")),
    ("TOPPADDING", (0, 0), (-1, -1), 5),
    ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ("LEFTPADDING", (0, 0), (-1, -1), 6),
]))
story.append(sw_table)
story.append(spacer())

# ─── 9. HARDWARE REQUIREMENTS ───
story.append(heading("9. Hardware Requirements"))
hw_reqs = [
    ["Component", "Minimum", "Recommended"],
    ["Processor", "Dual-core 2.0 GHz", "Quad-core 2.5 GHz+"],
    ["RAM", "4 GB", "8 GB+"],
    ["Storage", "500 MB free", "2 GB free (SSD)"],
    ["Display", "1280 x 720", "1920 x 1080"],
    ["Network", "Not required (offline)", "Optional for web deployment"],
    ["Camera (QR)", "Optional", "Any standard webcam"],
]
hw_table = Table(hw_reqs, colWidths=[110, 170, 170])
hw_table.setStyle(TableStyle([
    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
    ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
    ("FONTSIZE", (0, 0), (-1, -1), 10),
    ("BACKGROUND", (0, 0), (-1, 0), HexColor("#1a237e")),
    ("TEXTCOLOR", (0, 0), (-1, 0), white),
    ("TEXTCOLOR", (0, 1), (-1, -1), HexColor("#37474f")),
    ("ALIGN", (0, 0), (-1, 0), "CENTER"),
    ("ALIGN", (1, 1), (-1, -1), "CENTER"),
    ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ("GRID", (0, 0), (-1, -1), 0.5, HexColor("#B0BEC5")),
    ("TOPPADDING", (0, 0), (-1, -1), 5),
    ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ("LEFTPADDING", (0, 0), (-1, -1), 6),
]))
story.append(hw_table)
story.append(spacer())

# ─── 10. LIMITATIONS OF EXISTING SYSTEM ───
story.append(heading("10. Limitations of Existing System"))
story.append(bullet("Vendor lock-in: Most tools depend on paid third-party APIs (VirusTotal, "
                    "AbuseIPDB) that restrict usage volume and require internet connectivity."))
story.append(bullet("No offline mode: Existing solutions cannot operate in air-gapped environments "
                    "or during network outages."))
story.append(bullet("Black-box scoring: Many tools provide a numeric risk score without explaining "
                    "the reasoning behind the verdict."))
story.append(bullet("No integrated QR analysis: Most threat scanners ignore QR codes as an attack vector, "
                    "despite their growing use in phishing campaigns."))
story.append(bullet("No built-in reporting: Users must manually extract and compile scan results "
                    "into reports for documentation or compliance."))
story.append(bullet("Limited phishing detection: Generic URL scanners lack specialized heuristics "
                    "for email-specific phishing indicators (urgency language, social engineering patterns)."))
story.append(spacer())

# ─── 11. PROPOSED SYSTEM ───
story.append(heading("11. Proposed System"))
story.append(para(
    "SAFE LINK SENTINEL addresses the above limitations with a fully self-contained, offline-capable "
    "threat intelligence platform. The proposed system features:"
))
story.append(bullet("<b>Hybrid Detection Engine:</b> Combines 40+ rule-based heuristics with a "
                    "RandomForest ML classifier (20 features, 120 estimators) for robust threat detection."))
story.append(bullet("<b>Fully Offline Operation:</b> All detection and ML inference runs locally. "
                    "No internet connection required after initial setup."))
story.append(bullet("<b>Explainable AI:</b> The AI Copilot generates human-readable insights, "
                    "recommendations, and trust signals for every scan verdict."))
story.append(bullet("<b>Multi-Vector Scanning:</b> Supports URL, email/message, and QR code analysis "
                    "in a unified interface."))
story.append(bullet("<b>Automated PDF Reporting:</b> Generates professional incident reports for "
                    "every scan with one click."))
story.append(bullet("<b>Developer API:</b> RESTful API enables integration with browser extensions, "
                    "SIEM tools, and enterprise security workflows."))
story.append(bullet("<b>Privacy-First Design:</b> All data stays on-device. No user data is sent to "
                    "external servers or third parties."))
story.append(spacer())

# ─── 12. ADVANTAGES OF PROPOSED SYSTEM ───
story.append(heading("12. Advantages of Proposed System"))
story.append(bullet("<b>Zero dependency on external APIs</b> — fully self-contained threat detection."))
story.append(bullet("<b>Real-time analysis</b> with sub-second response times for most scan types."))
story.append(bullet("<b>Transparent AI</b> — every verdict includes a plain-English explanation."))
story.append(bullet("<b>Comprehensive coverage</b> — URLs, emails, and QR codes in one platform."))
story.append(bullet("<b>Professional PDF reports</b> suitable for compliance, audit, and incident response."))
story.append(bullet("<b>Privacy-preserving architecture</b> — no data leaves the local machine."))
story.append(bullet("<b>Extensible design</b> — modular architecture allows easy addition of new scanners."))
story.append(bullet("<b>Modern UI/UX</b> — dark/light theme, responsive design, real-time scan feedback."))
story.append(bullet("<b>Cost-effective</b> — no recurring API subscription costs."))
story.append(bullet("<b>Educational value</b> — AI Copilot explanations help users understand threat patterns."))
story.append(spacer(30))

# ─── SIGNATURE PAGE ───
story.append(hr())
story.append(spacer(12))

sig_data2 = [
    [Paragraph("Signature of the Guide", signature_line),
     Paragraph("Signature of the HOD", signature_line),
     Paragraph("Signature of the Principal", signature_line)],
    [spacer(36), spacer(36), spacer(36)],
    [Paragraph("________________________", signature_line),
     Paragraph("________________________", signature_line),
     Paragraph("________________________", signature_line)],
]
sig_table2 = Table(sig_data2, colWidths=[180, 180, 180])
sig_table2.setStyle(TableStyle([
    ("ALIGN", (0, 0), (-1, -1), "CENTER"),
    ("VALIGN", (0, 0), (-1, -1), "BOTTOM"),
    ("TOPPADDING", (0, 2), (-1, 2), 4),
]))
story.append(sig_table2)

# ─── Build ───
doc.build(story)
print(f"PDF generated: {OUTPUT}")
print(f"Size: {os.path.getsize(OUTPUT)} bytes")
