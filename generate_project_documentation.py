from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from reportlab.pdfgen import canvas

OUTPUT_FILE = "SAFE_LINK_SENTINEL_Project_Synopsis.pdf"

content = {
    "title": "SAFE LINK SENTINEL Project Synopsis",
    "synopsis": (
        "SAFE LINK SENTINEL is a full-stack Python cybersecurity platform for phishing and threat detection. "
        "It supports URL scans, website security checks, QR analysis, password strength evaluation, "
        "and generates incident reports in PDF format."
    ),
    "existing_system": (
        "The existing system is a Python Flask application with a SQLite backend, serving a web dashboard and scan APIs. "
        "It currently supports URL, message, QR code, website, and password scanning through rule-based analysis and supplemental ML scoring."
    ),
    "dfd_0": (
        "DFD Level 0 depicts the SAFE LINK SENTINEL platform as a single process accepting scan requests from the user and returning scan results. "
        "The system stores scan history and reports in SQLite and communicates with the frontend dashboard."
    ),
    "dfd_1": (
        "DFD Level 1 decomposes the platform into core subsystems: Input Processing, Threat Analysis, Report Generation, and Dashboard Reporting. "
        "It shows how scan requests flow through analysis engines and are stored for history and reporting."
    ),
    "dfd_2": (
        "DFD Level 2 further expands Threat Analysis into URL Analysis, Website Analysis, QR Analysis, Password Analysis, and AI Copilot explanation. "
        "Each process contributes risk and confidence scores and generates findings used in incident reports."
    ),
    "dfd_3": (
        "DFD Level 3 details the inner workflows of individual analyzers such as website SSL audits, security header checks, reputation scoring, and URL phishing heuristics. "
        "It also includes password entropy analysis and QR payload decoding."
    ),
    "modules": (
        "Admin: This module manages scan history, report generation, and dashboard access control. "
        "Other modules include AI Copilot, URL Analyzer, QR Analyzer, Website Analyzer, Password Analyzer, and Report Generator."
    ),
    "software_requirement": (
        "- Python 3.11 or newer\n- Flask\n- SQLite\n- reportlab\n- pyzbar and Pillow for QR decoding\n- pandas and scikit-learn for analytics\n- python-dotenv for configuration management\n- requests, beautifulsoup4, dnspython, tldextract"
    ),
    "hardware_requirement": (
        "- Any modern PC or laptop with at least 2 GB RAM\n- 1 CPU core minimum, 2 cores recommended\n- 500 MB free disk space for application files and generated reports\n- Internet access for downloading Python packages"
    ),
    "limitations": (
        "- The system does not use live threat-intelligence feeds or third-party antivirus engines. "
        "- QR code scanning depends on image quality and may fail on low-resolution or distorted images. "
        "- The SQLite backend is suitable for small deployments but not high-concurrency enterprise use."
    ),
    "proposed_system": (
        "The proposed system delivers a self-hosted cybersecurity solution that integrates multiple scanning tools and reporting into one platform. "
        "It simplifies threat detection with a unified interface and automatic report generation."
    ),
    "advantages": (
        "- Fully open-source and Python-only implementation\n- No paid AI or external threat-intel services required\n- Modular architecture for URL, website, QR, and password analysis\n- Automatic PDF incident report generation\n- Lightweight deployment using Flask and SQLite\n- Easy local hosting and extensibility"
    ),
}


def draw_text(c, text, x, y, max_width, leading=14):
    lines = []
    from reportlab.pdfbase.pdfmetrics import stringWidth

    words = text.split()
    line = ""
    for word in words:
        test_line = f"{line} {word}".strip()
        if stringWidth(test_line, "Helvetica", 11) <= max_width:
            line = test_line
        else:
            lines.append(line)
            line = word
    if line:
        lines.append(line)

    for line in lines:
        c.drawString(x, y, line)
        y -= leading
    return y


def draw_section(c, title, body, x, y, max_width, page_height):
    c.setFont("Helvetica-Bold", 12)
    c.drawString(x, y, title)
    y -= 16
    c.setFont("Helvetica", 11)
    y = draw_text(c, body, x, y, max_width)
    y -= 18
    if y < 3 * cm:
        c.showPage()
        y = page_height - 2 * cm
    return y


def draw_dfd_diagram(c, x, y):
    c.setFont("Helvetica-Bold", 12)
    c.drawString(x, y, "DFD Level 0 Diagram")
    y -= 20
    # Draw boxes
    width = 6 * cm
    height = 2 * cm
    c.rect(x, y - height, width, height)
    c.drawString(x + 0.3 * cm, y - 0.8 * cm, "SAFE LINK SENTINEL Security")
    c.drawString(x + 0.3 * cm, y - 1.4 * cm, "Platform")
    c.rect(x + 9 * cm, y - height, width, height)
    c.drawString(x + 9.3 * cm, y - 0.8 * cm, "SQLite")
    c.drawString(x + 9.3 * cm, y - 1.4 * cm, "Database")
    c.drawString(x + 2.7 * cm, y - height - 0.8 * cm, "User")
    c.setStrokeColorRGB(0, 0, 0)
    c.line(x + width, y - height / 2, x + 9 * cm, y - height / 2)
    c.drawString(x + 5.2 * cm, y - height / 2 + 0.2 * cm, "scan data")
    return y - height - 30


def generate_pdf():
    c = canvas.Canvas(OUTPUT_FILE, pagesize=A4)
    width, height = A4
    margin = 2 * cm
    y = height - margin

    c.setFont("Helvetica-Bold", 18)
    c.drawString(margin, y, content["title"])
    y -= 30
    c.setFont("Helvetica", 11)
    y = draw_text(c, "Generated for SAFE LINK SENTINEL project documentation.", margin, y, width - 2 * margin)
    y -= 24

    for section in [
        ("SYNOPSIS", content["synopsis"]),
        ("EXISTING SYSTEM", content["existing_system"]),
    ]:
        y = draw_section(c, section[0], section[1], margin, y, width - 2 * margin, height)

    y = draw_section(c, "DFD Diagram", "The following diagram shows the main data flows in the SAFE LINK SENTINEL system.", margin, y, width - 2 * margin, height)
    y = draw_dfd_diagram(c, margin, y)
    if y < margin + 100:
        c.showPage()
        y = height - margin
    for section in [
        ("DFD Level 0", content["dfd_0"]),
        ("DFD Level 1", content["dfd_1"]),
        ("DFD Level 2", content["dfd_2"]),
        ("DFD Level 3", content["dfd_3"]),
        ("MODULES", content["modules"]),
        ("SOFTWARE REQUIREMENT", content["software_requirement"]),
        ("HARDWARE REQUIREMENT", content["hardware_requirement"]),
        ("LIMITATIONS OF EXISTING SYSTEM", content["limitations"]),
        ("PROPOSED SYSTEM", content["proposed_system"]),
        ("ADVANTAGES OF PROPOSED SYSTEM", content["advantages"]),
    ]:
        y = draw_section(c, section[0], section[1], margin, y, width - 2 * margin, height)

    if y < 8 * cm:
        c.showPage()
        y = height - margin

    c.setFont("Helvetica-Bold", 12)
    c.drawString(margin, y, "Signatures")
    y -= 24
    c.setFont("Helvetica", 11)
    c.drawString(margin, y, "Signature of the guide: _________________________________")
    y -= 24
    c.drawString(margin, y, "Signature of the HOD: _________________________________")
    y -= 24
    c.drawString(margin, y, "Signature of the Principal: _________________________________")

    c.save()
    print(f"Generated {OUTPUT_FILE}")


if __name__ == "__main__":
    generate_pdf()
