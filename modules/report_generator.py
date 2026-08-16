"""
Safe Link Sentinel - AI Incident Report Generator

Builds a professional PDF report for any scan using reportlab
(free, open-source, no paid API). Called automatically after every
scan by the routes layer.
"""

import os
from datetime import datetime

from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm, mm
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    ListFlowable, ListItem, HRFlowable
)

from config import Config

VERDICT_COLORS = {
    "malicious": colors.HexColor("#dc2626"),
    "suspicious": colors.HexColor("#d97706"),
    "safe": colors.HexColor("#16a34a"),
}

VERDICT_BG = {
    "malicious": colors.HexColor("#fef2f2"),
    "suspicious": colors.HexColor("#fffbeb"),
    "safe": colors.HexColor("#f0fdf4"),
}


def _styles():
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(
        name="SentinelTitle", fontSize=20, leading=24,
        textColor=colors.HexColor("#06b6d4"), spaceAfter=4, fontName="Helvetica-Bold"
    ))
    styles.add(ParagraphStyle(
        name="SentinelSub", fontSize=9, textColor=colors.HexColor("#64748b"), spaceAfter=16
    ))
    styles.add(ParagraphStyle(
        name="SectionHeader", fontSize=12, fontName="Helvetica-Bold",
        textColor=colors.HexColor("#0f172a"), spaceBefore=14, spaceAfter=6
    ))
    styles.add(ParagraphStyle(
        name="VerdictLabel", fontSize=14, fontName="Helvetica-Bold",
        spaceAfter=2
    ))
    styles.add(ParagraphStyle(
        name="SmallText", fontSize=8, textColor=colors.HexColor("#94a3b8"),
        spaceAfter=4
    ))
    return styles


def generate_incident_report(scan_id: int, scan_type: str, target: str,
                              verdict: str, risk_score: int, confidence_score: int,
                              findings: list, explanation: str) -> str:
    """
    Generates a professional PDF report and returns the file path.
    """
    os.makedirs(Config.REPORTS_DIR, exist_ok=True)
    ts = datetime.utcnow().strftime('%Y%m%d%H%M%S')
    filename = f"Safe_Link_Sentinel_Report_{scan_id}_{ts}.pdf"
    filepath = os.path.join(Config.REPORTS_DIR, filename)

    doc = SimpleDocTemplate(filepath, pagesize=A4,
                             topMargin=1.8*cm, bottomMargin=1.8*cm,
                             leftMargin=2*cm, rightMargin=2*cm)
    styles = _styles()
    story = []

    # Header
    header_data = [
        [Paragraph("SAFE LINK SENTINEL", styles["SentinelTitle"]),
         Paragraph(f"Scan #{scan_id}", ParagraphStyle("right", parent=styles["SentinelSub"], alignment=2))]
    ]
    header_table = Table(header_data, colWidths=[10*cm, 8*cm])
    header_table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))
    story.append(header_table)
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#06b6d4")))
    story.append(Spacer(1, 4))
    story.append(Paragraph(
        f"Security Incident Report · Generated {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}",
        styles["SentinelSub"]))
    story.append(Spacer(1, 6))

    # Verdict Banner
    verdict_color = VERDICT_COLORS.get(verdict, colors.grey)
    verdict_bg = VERDICT_BG.get(verdict, colors.white)
    verdict_icon = {"malicious": "🔴", "suspicious": "🟡", "safe": "🟢"}.get(verdict, "⚪")
    banner_data = [[
        Paragraph(f"{verdict_icon} {verdict.upper()}", ParagraphStyle(
            "VerdictBig", fontName="Helvetica-Bold", fontSize=16,
            textColor=verdict_color, alignment=1))
    ]]
    banner = Table(banner_data, colWidths=[14*cm])
    banner.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), verdict_bg),
        ("TOPPADDING", (0, 0), (-1, -1), 12),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 12),
        ("BOX", (0, 0), (-1, -1), 1, verdict_color),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]))
    story.append(banner)
    story.append(Spacer(1, 10))

    # Summary Table
    story.append(Paragraph("Scan Summary", styles["SectionHeader"]))
    summary_data = [
        ["Scan Type", scan_type.replace("_", " ").title()],
        ["Target", target],
        ["Risk Score", f"{risk_score} / 100"],
        ["Confidence", f"{confidence_score}%"],
    ]

    risk_bar_pct = min(100, risk_score)
    bar_cells = risk_bar_pct * "█" + (20 - min(20, risk_bar_pct // 5)) * "░"
    summary_data.append(["Risk Indicator", bar_cells])

    summary_table = Table(summary_data, colWidths=[4.5*cm, 9.5*cm])
    summary_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f8fafc")),
        ("TEXTCOLOR", (1, 2), (1, 2), verdict_color),
        ("FONTNAME", (1, 2), (1, 2), "Helvetica-Bold"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
    ]))
    story.append(summary_table)
    story.append(Spacer(1, 10))

    # AI Analysis
    if explanation:
        story.append(Paragraph("AI Copilot Analysis", styles["SectionHeader"]))
        for para in explanation.split("\n"):
            if para.strip():
                story.append(Paragraph(para.replace("•", "&bull;"), ParagraphStyle(
                    "AnalysisText", parent=styles["Normal"], fontSize=9, leading=14)))
            else:
                story.append(Spacer(1, 4))

    # Findings
    if findings:
        story.append(Spacer(1, 6))
        story.append(Paragraph("Detailed Findings", styles["SectionHeader"]))
        findings_data = [["#", "Rule", "Weight", "Description"]]
        for i, f in enumerate(findings, 1):
            findings_data.append([
                str(i),
                f.get("rule", "unknown"),
                str(f.get("weight", 0)),
                f.get("detail", "")[:80]
            ])
        ftable = Table(findings_data, colWidths=[1*cm, 3.5*cm, 1.5*cm, 8*cm])
        ftable.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e293b")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#f8fafc"), colors.white]),
        ]))
        story.append(ftable)

    # Footer
    story.append(Spacer(1, 20))
    story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#cbd5e1")))
    story.append(Spacer(1, 4))
    story.append(Paragraph(
        "This report was generated automatically by Safe Link Sentinel's rule-based detection engine "
        "and AI Copilot explanation layer. It is intended to support — not replace — human "
        "security judgment.",
        styles["SmallText"]))
    story.append(Paragraph(
        f"Safe Link Sentinel v1.0 · {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}",
        styles["SmallText"]))

    doc.build(story)
    return filepath