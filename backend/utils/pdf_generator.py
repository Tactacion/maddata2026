"""Generates the investor-ready project packet PDF using ReportLab."""
import io
import os
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    HRFlowable, KeepTogether
)
from reportlab.lib.enums import TA_CENTER, TA_LEFT

# Brand colors
GREEN = colors.HexColor("#1a7a3a")
DARK_GREEN = colors.HexColor("#145e2c")
LIGHT_GREEN = colors.HexColor("#e8f5e9")
AMBER = colors.HexColor("#f59e0b")
RED_COLOR = colors.HexColor("#dc2626")
GRAY = colors.HexColor("#6b7280")
LIGHT_GRAY = colors.HexColor("#f9fafb")
WHITE = colors.white
BLACK = colors.HexColor("#111827")


def _risk_color(risk_level: str):
    mapping = {"low": GREEN, "medium": AMBER, "high": RED_COLOR}
    return mapping.get(risk_level.lower(), GRAY)


def generate_project_packet_pdf(packet: dict) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=0.6 * inch,
        leftMargin=0.6 * inch,
        topMargin=0.6 * inch,
        bottomMargin=0.6 * inch,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "Title", parent=styles["Title"],
        textColor=GREEN, fontSize=22, spaceAfter=4
    )
    subtitle_style = ParagraphStyle(
        "Subtitle", parent=styles["Normal"],
        textColor=GRAY, fontSize=10, spaceAfter=12
    )
    section_style = ParagraphStyle(
        "Section", parent=styles["Heading2"],
        textColor=WHITE, fontSize=11, spaceAfter=0,
        backColor=DARK_GREEN, leftIndent=-4, rightIndent=-4,
        borderPad=6
    )
    label_style = ParagraphStyle(
        "Label", parent=styles["Normal"],
        textColor=GRAY, fontSize=8, spaceAfter=1
    )
    value_style = ParagraphStyle(
        "Value", parent=styles["Normal"],
        textColor=BLACK, fontSize=10, spaceAfter=6, fontName="Helvetica-Bold"
    )
    note_style = ParagraphStyle(
        "Note", parent=styles["Normal"],
        textColor=GRAY, fontSize=8, spaceAfter=8
    )
    email_style = ParagraphStyle(
        "Email", parent=styles["Normal"],
        textColor=BLACK, fontSize=9, spaceAfter=4,
        backColor=LIGHT_GRAY, borderPad=8, leftIndent=8
    )

    story = []

    # ── Header ────────────────────────────────────────────────────────────────
    site = packet.get("site", {})
    land = packet.get("land", {})
    financials = packet.get("financials", {})
    grid = packet.get("grid", {})
    permitting = packet.get("permitting", {})
    community = packet.get("community", {})
    yield_data = packet.get("yield_forecast", {})
    email_data = packet.get("email", {})

    story.append(Paragraph("TerraLink", title_style))
    story.append(Paragraph("Investor-Ready Project Packet — v3.0", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=2, color=GREEN, spaceAfter=12))

    site_name = site.get("name", "Site #1")
    state = site.get("state", "")
    coords = site.get("coordinates", {})
    lat = coords.get("lat", "")
    lon = coords.get("lon", "")
    story.append(Paragraph(f"<b>{site_name}</b> &nbsp;·&nbsp; {state} &nbsp;·&nbsp; {lat}°N, {lon}°W", value_style))
    story.append(Spacer(1, 8))

    # ── Satellite Section ─────────────────────────────────────────────────────
    story.append(Paragraph("  SATELLITE ANALYSIS", section_style))
    story.append(Spacer(1, 6))

    sat_data = [
        ["Solar Irradiance Score", "Terrain Slope", "Land Cover", "Protected Area"],
        [
            f"{site.get('satellite_score', 'N/A')} / 100",
            f"{site.get('slope', 'N/A')}° — {site.get('slope_rating', 'Good')}",
            site.get("land_cover", "Cropland / Grassland"),
            site.get("protected_area", "None within 2 miles"),
        ],
    ]
    sat_table = Table(sat_data, colWidths=[1.7 * inch] * 4)
    sat_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), DARK_GREEN),
        ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("BACKGROUND", (0, 1), (-1, 1), LIGHT_GREEN),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#d1fae5")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [LIGHT_GREEN, WHITE]),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(sat_table)
    story.append(Spacer(1, 10))

    # ── Land + Grid + Permitting Row ──────────────────────────────────────────
    story.append(Paragraph("  LAND OWNERSHIP", section_style))
    story.append(Spacer(1, 6))

    risk_level = permitting.get("risk_level", "unknown").lower()
    risk_color = _risk_color(risk_level)

    land_data = [
        ["Owner", "Parcel ID", "Acreage", "Last Sale Price"],
        [
            land.get("owner_name", "N/A"),
            land.get("parcel_id", "N/A"),
            f"{land.get('acreage', 'N/A')} ac",
            land.get("last_sale_price", "N/A"),
        ],
    ]
    land_table = Table(land_data, colWidths=[1.7 * inch] * 4)
    land_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), DARK_GREEN),
        ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("BACKGROUND", (0, 1), (-1, 1), LIGHT_GREEN),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#d1fae5")),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(land_table)
    story.append(Spacer(1, 10))

    # ── Grid Section ──────────────────────────────────────────────────────────
    story.append(Paragraph("  GRID CONNECTION", section_style))
    story.append(Spacer(1, 6))

    grid_data = [
        ["Nearest Substation", "Distance", "Interconnection Est.", "Queue Region"],
        [
            grid.get("substation_name", "N/A"),
            grid.get("distance_mi", "N/A"),
            grid.get("cost_range", "N/A"),
            grid.get("queue_region", "N/A"),
        ],
    ]
    grid_table = Table(grid_data, colWidths=[1.7 * inch] * 4)
    grid_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), DARK_GREEN),
        ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("BACKGROUND", (0, 1), (-1, 1), LIGHT_GREEN),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#d1fae5")),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(grid_table)
    story.append(Spacer(1, 10))

    # ── Permitting Section ───────────────────────────────────────────────────
    story.append(Paragraph("  PERMITTING RISK", section_style))
    story.append(Spacer(1, 6))

    perm_data = [
        ["Zoning Class", "CUP Required", "Setback", "Risk Level"],
        [
            permitting.get("zoning_class", "N/A"),
            "Yes" if permitting.get("cup_required") else "No",
            f"{permitting.get('setback_ft', 'N/A')} ft",
            permitting.get("risk_level", "Unknown").upper(),
        ],
    ]
    perm_table = Table(perm_data, colWidths=[1.7 * inch] * 4)
    risk_bg = {
        "low": colors.HexColor("#dcfce7"),
        "medium": colors.HexColor("#fef9c3"),
        "high": colors.HexColor("#fee2e2"),
    }.get(risk_level, LIGHT_GRAY)

    perm_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), DARK_GREEN),
        ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("BACKGROUND", (0, 1), (-1, 1), risk_bg),
        ("TEXTCOLOR", (3, 1), (3, 1), risk_color),
        ("FONTNAME", (3, 1), (3, 1), "Helvetica-Bold"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#d1fae5")),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(perm_table)
    if permitting.get("notes"):
        story.append(Paragraph(f"Note: {permitting['notes']}", note_style))
    story.append(Spacer(1, 10))

    # ── Financials Section ────────────────────────────────────────────────────
    story.append(Paragraph("  FINANCIAL MODEL", section_style))
    story.append(Spacer(1, 6))

    fin_data = [
        ["Metric", "P50 (Base Case)", "P90 (Downside)", "Source"],
        ["Project Size", financials.get("project_size_mw", "N/A"), "—", "GEE"],
        ["Capex", financials.get("capex", "N/A"), "—", "NREL ATB"],
        ["Annual Revenue", financials.get("p50_revenue", "N/A"), financials.get("p90_revenue", "N/A"), "NSRDB + EIA"],
        ["IRA Tax Credit", financials.get("ira_credit", "N/A"), "—", "IRA §48E"],
        ["Net IRR", financials.get("p50_irr", "N/A"), financials.get("p90_irr", "N/A"), "Calculated"],
        ["NPV", financials.get("npv", "N/A"), "—", "Calculated"],
        ["Payback Year", financials.get("payback_year", "N/A"), "—", "Calculated"],
    ]
    fin_table = Table(fin_data, colWidths=[1.4 * inch, 1.5 * inch, 1.5 * inch, 1.4 * inch])
    fin_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), DARK_GREEN),
        ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("ALIGN", (1, 0), (-1, -1), "CENTER"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [LIGHT_GREEN, WHITE]),
        ("FONTNAME", (0, 1), (0, -1), "Helvetica-Bold"),
        ("TEXTCOLOR", (0, 1), (0, -1), DARK_GREEN),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#d1fae5")),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(fin_table)
    story.append(Spacer(1, 10))

    # ── Community Score ───────────────────────────────────────────────────────
    story.append(Paragraph("  COMMUNITY ACCEPTANCE", section_style))
    story.append(Spacer(1, 6))

    comm_score = community.get("score", 0)
    comm_rating = "Excellent" if comm_score >= 80 else ("Good" if comm_score >= 60 else ("Fair" if comm_score >= 40 else "Poor"))
    story.append(Paragraph(
        f"Community Acceptance Score: <b>{comm_score}/100 — {comm_rating}</b> &nbsp;·&nbsp; "
        f"IRA Energy Community: {'<font color=\"green\"><b>YES (+10% adder)</b></font>' if community.get('ira_community') else 'No'}",
        ParagraphStyle("CommScore", parent=styles["Normal"], fontSize=10, spaceAfter=8)
    ))

    # ── Outreach Email ────────────────────────────────────────────────────────
    story.append(Paragraph("  OUTREACH EMAIL (FORMAL VARIANT)", section_style))
    story.append(Spacer(1, 6))

    formal_email = email_data.get("formal", email_data.get("text", "No email generated."))
    for line in formal_email.split("\n"):
        if line.strip():
            story.append(Paragraph(line, email_style))
    story.append(Spacer(1, 10))

    # ── Footer ────────────────────────────────────────────────────────────────
    story.append(HRFlowable(width="100%", thickness=1, color=GREEN, spaceAfter=6))
    story.append(Paragraph(
        "Generated by TerraLink v3.0 — From idea to investor-ready project in 60 seconds.",
        ParagraphStyle("Footer", parent=styles["Normal"], textColor=GRAY, fontSize=8, alignment=TA_CENTER)
    ))

    doc.build(story)
    buffer.seek(0)
    return buffer.read()
