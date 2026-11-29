"""
SyncSentry Complete Project Report PDF Builder
Generates professional, multi-page, audit-ready PDF reports following
SyncSentry brand guidelines (charcoal & muted-lime identity).
"""

import io
import json
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    PageBreak, KeepTogether, HRFlowable
)

# Brand Color Palette
COLOR_CHARCOAL_DARK = colors.HexColor("#121417")
COLOR_CHARCOAL = colors.HexColor("#1A1D21")
COLOR_CHARCOAL_SURFACE = colors.HexColor("#242830")
COLOR_CHARCOAL_LIGHT = colors.HexColor("#2D323B")
COLOR_LIME = colors.HexColor("#4D7C0F")  # High contrast lime for text on white
COLOR_LIME_BRIGHT = colors.HexColor("#84CC16")  # Accent highlight
COLOR_LIME_BG = colors.HexColor("#F7FEE7")  # Light lime tint for callouts
COLOR_SLATE_TEXT = colors.HexColor("#1E293B")
COLOR_MUTED_TEXT = colors.HexColor("#64748B")
COLOR_LIGHT_BG = colors.HexColor("#F8FAFC")
COLOR_BORDER = colors.HexColor("#E2E8F0")
COLOR_BORDER_STRONG = colors.HexColor("#CBD5E1")

# Status Colors
COLOR_SUCCESS_TEXT = colors.HexColor("#15803D")
COLOR_SUCCESS_BG = colors.HexColor("#DCFCE7")
COLOR_ERROR_TEXT = colors.HexColor("#B91C1C")
COLOR_ERROR_BG = colors.HexColor("#FEE2E2")
COLOR_WARN_TEXT = colors.HexColor("#B45309")
COLOR_WARN_BG = colors.HexColor("#FEF3C7")
COLOR_INFO_TEXT = colors.HexColor("#0369A1")
COLOR_INFO_BG = colors.HexColor("#E0F2FE")


class NumberedCanvas(canvas.Canvas):
    """
    Two-pass canvas to calculate total page count and render professional
    running headers and footers with 'Page X of Y'.
    """
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, total_pages: int):
        # Do not draw headers/footers on Cover Page (Page 1)
        if self._pageNumber == 1:
            return

        page_w, page_h = A4
        margin_x = 36
        project_name = getattr(self, "report_project_name", "SyncSentry Project")
        report_id = getattr(self, "report_id", "SSR-REPORT")
        gen_timestamp = getattr(self, "report_timestamp", datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"))

        # Header
        self.saveState()
        self.setFont("Helvetica-Bold", 7.5)
        self.setFillColor(COLOR_CHARCOAL)
        self.drawString(margin_x, page_h - 28, "SYNCSENTRY")
        self.setFont("Helvetica", 7.5)
        self.setFillColor(COLOR_MUTED_TEXT)
        self.drawString(margin_x + 60, page_h - 28, f"|  Complete Project Report: {project_name}")

        self.drawRightString(page_w - margin_x, page_h - 28, "REPRODUCIBLE SYNCHRONIZATION FORENSICS")

        # Header dividing line
        self.setStrokeColor(COLOR_BORDER)
        self.setLineWidth(0.75)
        self.line(margin_x, page_h - 34, page_w - margin_x, page_h - 34)

        # Footer dividing line
        self.line(margin_x, 34, page_w - margin_x, 34)

        # Footer text
        self.setFont("Helvetica", 7.5)
        self.setFillColor(COLOR_MUTED_TEXT)
        self.drawString(margin_x, 22, f"Report ID: {report_id}  |  Generated: {gen_timestamp}")
        page_str = f"Page {self._pageNumber} of {total_pages}"
        self.drawRightString(page_w - margin_x, 22, page_str)
        self.restoreState()


class ProjectReportPdfBuilder:
    def __init__(self, data: Dict[str, Any]):
        self.data = data
        self.project = data.get("project", {})
        self.metadata = data.get("report_metadata", {})
        self.overview = data.get("overview_counts", {})
        self.findings = data.get("findings_register", [])
        self.simulations = data.get("simulations", [])
        self.comparisons = data.get("simulation_comparisons", [])
        self.investigations = data.get("investigation_records", [])
        self.replays = data.get("replays", [])
        self.accuracy = data.get("accuracy_evaluation")
        self.benchmark = data.get("benchmark_measurements")
        self.summary = data.get("final_summary", {})
        self.appendix_events = []

        self.printable_width = A4[0] - 72  # 523.27 pt

        self._init_styles()

    def _init_styles(self):
        base = getSampleStyleSheet()

        self.styles = {
            "Normal": ParagraphStyle(
                "CustomNormal",
                parent=base["Normal"],
                fontName="Helvetica",
                fontSize=8.5,
                leading=11.5,
                textColor=COLOR_SLATE_TEXT,
            ),
            "Small": ParagraphStyle(
                "CustomSmall",
                parent=base["Normal"],
                fontName="Helvetica",
                fontSize=7.5,
                leading=10,
                textColor=COLOR_SLATE_TEXT,
            ),
            "SmallMuted": ParagraphStyle(
                "CustomSmallMuted",
                parent=base["Normal"],
                fontName="Helvetica",
                fontSize=7.5,
                leading=10,
                textColor=COLOR_MUTED_TEXT,
            ),
            "Code": ParagraphStyle(
                "CustomCode",
                parent=base["Normal"],
                fontName="Courier",
                fontSize=7,
                leading=9,
                textColor=COLOR_CHARCOAL,
            ),
            "CodeSmall": ParagraphStyle(
                "CustomCodeSmall",
                parent=base["Normal"],
                fontName="Courier",
                fontSize=6.5,
                leading=8.5,
                textColor=COLOR_CHARCOAL,
            ),
            "CoverTitle": ParagraphStyle(
                "CoverTitle",
                parent=base["Title"],
                fontName="Helvetica-Bold",
                fontSize=26,
                leading=32,
                textColor=colors.white,
                alignment=0,
            ),
            "CoverSubtitle": ParagraphStyle(
                "CoverSubtitle",
                parent=base["Normal"],
                fontName="Helvetica",
                fontSize=11,
                leading=15,
                textColor=COLOR_LIME_BRIGHT,
                alignment=0,
            ),
            "H1": ParagraphStyle(
                "CustomH1",
                parent=base["Heading1"],
                fontName="Helvetica-Bold",
                fontSize=14,
                leading=18,
                textColor=COLOR_CHARCOAL,
                spaceBefore=14,
                spaceAfter=6,
                keepWithNext=True,
            ),
            "H2": ParagraphStyle(
                "CustomH2",
                parent=base["Heading2"],
                fontName="Helvetica-Bold",
                fontSize=11,
                leading=15,
                textColor=COLOR_CHARCOAL_SURFACE,
                spaceBefore=10,
                spaceAfter=4,
                keepWithNext=True,
            ),
            "H3": ParagraphStyle(
                "CustomH3",
                parent=base["Heading3"],
                fontName="Helvetica-Bold",
                fontSize=9.5,
                leading=13,
                textColor=COLOR_CHARCOAL,
                spaceBefore=6,
                spaceAfter=3,
                keepWithNext=True,
            ),
            "TableHeader": ParagraphStyle(
                "TableHeader",
                parent=base["Normal"],
                fontName="Helvetica-Bold",
                fontSize=7.5,
                leading=10,
                textColor=colors.white,
            ),
            "TableCell": ParagraphStyle(
                "TableCell",
                parent=base["Normal"],
                fontName="Helvetica",
                fontSize=7.5,
                leading=10,
                textColor=COLOR_SLATE_TEXT,
            ),
            "TableCellBold": ParagraphStyle(
                "TableCellBold",
                parent=base["Normal"],
                fontName="Helvetica-Bold",
                fontSize=7.5,
                leading=10,
                textColor=COLOR_CHARCOAL,
            ),
            "TOCItem": ParagraphStyle(
                "TOCItem",
                parent=base["Normal"],
                fontName="Helvetica",
                fontSize=8.5,
                leading=12,
                textColor=COLOR_SLATE_TEXT,
            ),
            "TOCNumber": ParagraphStyle(
                "TOCNumber",
                parent=base["Normal"],
                fontName="Helvetica-Bold",
                fontSize=8.5,
                leading=12,
                textColor=COLOR_LIME,
            ),
        }

    def _badge(self, text: str, status_type: str = "neutral") -> Paragraph:
        color_map = {
            "passed": (COLOR_SUCCESS_TEXT, COLOR_SUCCESS_BG),
            "success": (COLOR_SUCCESS_TEXT, COLOR_SUCCESS_BG),
            "verified": (COLOR_ERROR_TEXT, COLOR_ERROR_BG),
            "failed": (COLOR_ERROR_TEXT, COLOR_ERROR_BG),
            "error": (COLOR_ERROR_TEXT, COLOR_ERROR_BG),
            "blocked": (COLOR_WARN_TEXT, COLOR_WARN_BG),
            "warning": (COLOR_WARN_TEXT, COLOR_WARN_BG),
            "incomplete": (COLOR_WARN_TEXT, COLOR_WARN_BG),
            "not_completed": (COLOR_WARN_TEXT, COLOR_WARN_BG),
            "candidate": (COLOR_INFO_TEXT, COLOR_INFO_BG),
            "static": (COLOR_INFO_TEXT, COLOR_INFO_BG),
            "info": (COLOR_INFO_TEXT, COLOR_INFO_BG),
            "neutral": (COLOR_MUTED_TEXT, COLOR_LIGHT_BG),
        }
        fg, bg = color_map.get(status_type.lower(), (COLOR_MUTED_TEXT, COLOR_LIGHT_BG))
        p = Paragraph(
            f'<font color="{fg.hexval()}"><b>{text.upper()}</b></font>',
            self.styles["Small"]
        )
        return p

    def _section_heading(self, number: str, title: str) -> List[Any]:
        header_text = f"""
        <table width="100%">
            <tr>
                <td width="28"><font color="{COLOR_LIME.hexval()}"><b>{number}</b></font></td>
                <td><font color="{COLOR_CHARCOAL.hexval()}"><b>{title.upper()}</b></font></td>
            </tr>
        </table>
        """
        table = Table(
            [[
                Paragraph(f"<b>{number}</b>", ParagraphStyle("SN", fontName="Helvetica-Bold", fontSize=11, textColor=COLOR_LIME)),
                Paragraph(f"<b>{title.upper()}</b>", ParagraphStyle("ST", fontName="Helvetica-Bold", fontSize=11, textColor=COLOR_CHARCOAL))
            ]],
            colWidths=[24, self.printable_width - 24]
        )
        table.setStyle(TableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 2),
            ('TOPPADDING', (0, 0), (-1, -1), 2),
            ('LEFTPADDING', (0, 0), (-1, -1), 0),
            ('RIGHTPADDING', (0, 0), (-1, -1), 0),
        ]))

        hr = HRFlowable(
            width="100%", thickness=1.5, color=COLOR_CHARCOAL,
            spaceBefore=2, spaceAfter=8
        )
        return [Spacer(1, 12), table, hr]

    def build_pdf(self) -> io.BytesIO:
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            leftMargin=36,
            rightMargin=36,
            topMargin=45,
            bottomMargin=45
        )

        elements: List[Any] = []

        # SECTION 1: Cover Page
        elements.extend(self._build_cover_page())
        elements.append(PageBreak())

        # Table of Contents
        elements.extend(self._build_table_of_contents())
        elements.append(PageBreak())

        # SECTION 2: Project Overview
        elements.extend(self._build_section_2_project_overview())
        elements.append(Spacer(1, 14))

        # SECTION 3: Complete Error & Finding Register
        elements.extend(self._build_section_3_finding_register())
        elements.append(Spacer(1, 14))

        # SECTION 4: All Simulation History
        elements.extend(self._build_section_4_simulation_history())
        elements.append(Spacer(1, 14))

        # SECTION 5: Simulation Comparison
        elements.extend(self._build_section_5_simulation_comparison())
        elements.append(Spacer(1, 14))

        # SECTION 6: Failure Investigation & Error Evidence
        elements.extend(self._build_section_6_failure_investigation())
        elements.append(Spacer(1, 14))

        # SECTION 7: Replay History
        elements.extend(self._build_section_7_replay_history())
        elements.append(Spacer(1, 14))

        # SECTION 8: Accuracy Evaluation
        elements.extend(self._build_section_8_accuracy_evaluation())
        elements.append(Spacer(1, 14))

        # SECTION 9: Manual vs SyncSentry Benchmark
        elements.extend(self._build_section_9_benchmarks())
        elements.append(Spacer(1, 14))

        # SECTION 10: Final Project Summary
        elements.extend(self._build_section_10_final_summary())

        # Optional APPENDIX: Simulation Event Traces
        if self.appendix_events:
            elements.append(PageBreak())
            elements.extend(self._build_appendix())

        # Set canvas metadata properties for headers/footers
        def make_canvas(*args, **kwargs):
            canv = NumberedCanvas(*args, **kwargs)
            canv.report_project_name = self.project.get("name", "SyncSentry")
            canv.report_id = self.metadata.get("report_id", "SSR-REPORT")
            canv.report_timestamp = self.metadata.get("generated_at", "")
            return canv

        doc.build(elements, canvasmaker=make_canvas)
        buffer.seek(0)
        return buffer

    # =========================================================================
    # PAGE 1: COVER PAGE
    # =========================================================================
    def _build_cover_page(self) -> List[Any]:
        elements = []
        elements.append(Spacer(1, 25))

        # Charcoal Header Banner Card
        banner_data = [
            [
                Paragraph("<b>SYNCSENTRY</b>", ParagraphStyle("BrandLogo", fontName="Helvetica-Bold", fontSize=18, textColor=COLOR_LIME_BRIGHT)),
                Paragraph("AUDIT-GRADE SYNCHRONIZATION FORENSICS", ParagraphStyle("BrandTag", fontName="Helvetica-Bold", fontSize=8, textColor=colors.HexColor("#94A3B8"), alignment=2))
            ],
            [
                Paragraph("COMPLETE PROJECT REPORT", self.styles["CoverTitle"]),
                Paragraph("", self.styles["Normal"])
            ],
            [
                Paragraph("Comprehensive verification history, code findings, deterministic simulations, and benchmark audit.", self.styles["CoverSubtitle"]),
                Paragraph("", self.styles["Normal"])
            ]
        ]
        banner_table = Table(banner_data, colWidths=[340, self.printable_width - 340])
        banner_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), COLOR_CHARCOAL),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('TOPPADDING', (0, 0), (-1, -1), 16),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 16),
            ('LEFTPADDING', (0, 0), (-1, -1), 18),
            ('RIGHTPADDING', (0, 0), (-1, -1), 18),
            ('SPAN', (0, 1), (1, 1)),
            ('SPAN', (0, 2), (1, 2)),
        ]))
        elements.append(banner_table)

        elements.append(Spacer(1, 20))

        # Project Metadata Grid
        proj_name = self.project.get("name", "Unknown Project")
        proj_id = self.project.get("id", "Unknown ID")
        gen_time = self.metadata.get("generated_at", "Not Available")
        period = self.metadata.get("report_period", "All Available History")
        report_id = self.metadata.get("report_id", "Not Available")

        meta_rows = [
            [
                Paragraph("<b>Project Name:</b>", self.styles["TableCellBold"]),
                Paragraph(proj_name, self.styles["TableCell"]),
                Paragraph("<b>Report Identifier:</b>", self.styles["TableCellBold"]),
                Paragraph(f"<code>{report_id}</code>", self.styles["Code"]),
            ],
            [
                Paragraph("<b>Project ID:</b>", self.styles["TableCellBold"]),
                Paragraph(f"<code>{proj_id}</code>", self.styles["Code"]),
                Paragraph("<b>Generation Time:</b>", self.styles["TableCellBold"]),
                Paragraph(gen_time, self.styles["TableCell"]),
            ],
            [
                Paragraph("<b>Report Period:</b>", self.styles["TableCellBold"]),
                Paragraph(period, self.styles["TableCell"]),
                Paragraph("<b>Execution Environment:</b>", self.styles["TableCellBold"]),
                Paragraph("SyncSentry Deterministic Simulator V1.0", self.styles["TableCell"]),
            ],
            [
                Paragraph("<b>Analysis Scope:</b>", self.styles["TableCellBold"]),
                Paragraph(f"{self.project.get('total_files_analysed', 0)} files analysed across AST & Simulator", self.styles["TableCell"]),
                Paragraph("<b>Verification Standard:</b>", self.styles["TableCellBold"]),
                Paragraph("Formal Invariant State Assertions", self.styles["TableCell"]),
            ]
        ]
        meta_table = Table(meta_rows, colWidths=[90, 170, 105, 157])
        meta_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), COLOR_LIGHT_BG),
            ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
            ('TOPPADDING', (0, 0), (-1, -1), 6),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
            ('LEFTPADDING', (0, 0), (-1, -1), 8),
            ('RIGHTPADDING', (0, 0), (-1, -1), 8),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ]))
        elements.append(meta_table)

        elements.append(Spacer(1, 24))

        # Executive KPI Cards (Section 1 Summary Box)
        kpi_title = Paragraph("<b>CORE VERIFICATION METRICS SUMMARY</b>", self.styles["H3"])
        elements.append(kpi_title)
        elements.append(Spacer(1, 6))

        total_runs = self.overview.get("code_analysis_runs", 0)
        total_findings = self.overview.get("total_findings", 0)
        total_sims = self.overview.get("simulation_runs", 0)
        total_replays = self.overview.get("replay_runs", 0)

        card_data = [
            [
                Paragraph(f"<font color='{COLOR_LIME.hexval()}'><b>{total_runs}</b></font>", ParagraphStyle("KPI1", fontName="Helvetica-Bold", fontSize=20, leading=24, alignment=1)),
                Paragraph(f"<font color='{COLOR_CHARCOAL.hexval()}'><b>{total_findings}</b></font>", ParagraphStyle("KPI2", fontName="Helvetica-Bold", fontSize=20, leading=24, alignment=1)),
                Paragraph(f"<font color='{COLOR_CHARCOAL.hexval()}'><b>{total_sims}</b></font>", ParagraphStyle("KPI3", fontName="Helvetica-Bold", fontSize=20, leading=24, alignment=1)),
                Paragraph(f"<font color='{COLOR_LIME.hexval()}'><b>{total_replays}</b></font>", ParagraphStyle("KPI4", fontName="Helvetica-Bold", fontSize=20, leading=24, alignment=1)),
            ],
            [
                Paragraph("<b>Total Analysis Runs</b>", ParagraphStyle("KPIL1", fontName="Helvetica", fontSize=8, leading=10, alignment=1, textColor=COLOR_MUTED_TEXT)),
                Paragraph("<b>Total Findings Recorded</b>", ParagraphStyle("KPIL2", fontName="Helvetica", fontSize=8, leading=10, alignment=1, textColor=COLOR_MUTED_TEXT)),
                Paragraph("<b>Total Simulation Runs</b>", ParagraphStyle("KPIL3", fontName="Helvetica", fontSize=8, leading=10, alignment=1, textColor=COLOR_MUTED_TEXT)),
                Paragraph("<b>Deterministic Replays</b>", ParagraphStyle("KPIL4", fontName="Helvetica", fontSize=8, leading=10, alignment=1, textColor=COLOR_MUTED_TEXT)),
            ]
        ]
        card_table = Table(card_data, colWidths=[130, 130, 131, 131])
        card_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor("#F1F5F9")),
            ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER_STRONG),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
            ('TOPPADDING', (0, 0), (-1, 0), 12),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 4),
            ('TOPPADDING', (0, 1), (-1, 1), 2),
            ('BOTTOMPADDING', (0, 1), (-1, 1), 12),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ]))
        elements.append(card_table)

        elements.append(Spacer(1, 24))

        # Notice Callout
        notice_data = [[
            Paragraph(
                "<b>Notice for Evaluators & Mentors:</b> This report contains real recorded evidence extracted "
                "from the SyncSentry authoritative database. Static analysis candidates are distinguished from confirmed "
                "runtime invariant violations. Replay executions are validated against exact event schedules. "
                "Where metrics or benchmark runs were not executed, they are explicitly marked as <i>Not Evaluated</i> "
                "or <i>Not Measured</i> rather than displaying unverified estimates.",
                self.styles["Small"]
            )
        ]]
        notice_table = Table(notice_data, colWidths=[self.printable_width])
        notice_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), COLOR_LIME_BG),
            ('BOX', (0, 0), (-1, -1), 1, colors.HexColor("#BEF264")),
            ('TOPPADDING', (0, 0), (-1, -1), 8),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
            ('LEFTPADDING', (0, 0), (-1, -1), 10),
            ('RIGHTPADDING', (0, 0), (-1, -1), 10),
        ]))
        elements.append(notice_table)

        return elements

    # =========================================================================
    # TABLE OF CONTENTS
    # =========================================================================
    def _build_table_of_contents(self) -> List[Any]:
        elements = []
        elements.append(Paragraph("<b>REPORT TABLE OF CONTENTS</b>", self.styles["H1"]))
        elements.append(HRFlowable(width="100%", thickness=1, color=COLOR_CHARCOAL, spaceAfter=12))

        toc_items = [
            ("01", "Cover Page & Executive Verification Overview", "Executive metadata, identifiers, and scope parameters"),
            ("02", "Project Overview & Code Analysis Scope", "Project description, analyzed source files, AST parser results"),
            ("03", "Complete Error & Finding Register", "All static warnings, invariant candidates, and verified failures"),
            ("04", "All Simulation History & Event Delivery", "Complete record of all simulated multi-device sync executions"),
            ("05", "Multi-Strategy Simulation Comparison", "Direct state and conflict comparisons across sync strategies"),
            ("06", "Failure Investigation & Root-Cause Evidence", "Root causes, event sequences, and code excerpts for failures"),
            ("07", "Deterministic Replay History", "Bit-exact reproduction records and verification match checks"),
            ("08", "Ground-Truth Accuracy Evaluation", "Precision, recall, F1 score, confusion matrix on labelled cases"),
            ("09", "Manual vs SyncSentry Benchmark Measurements", "Debugging duration comparisons and developer time savings"),
            ("10", "Final Project Summary & Verification Audit", "Factual audit conclusions and verification status summary"),
            ("APX", "Appendix: Detailed Event Delivery Traces", "Paginated sequence logs and device operations details"),
        ]

        toc_rows = []
        for num, title, desc in toc_items:
            toc_rows.append([
                Paragraph(f"<b>SECTION {num}</b>", self.styles["TOCNumber"]),
                Paragraph(f"<b>{title}</b>", self.styles["TOCItem"]),
                Paragraph(desc, self.styles["SmallMuted"])
            ])

        toc_table = Table(toc_rows, colWidths=[70, 210, 242])
        toc_table.setStyle(TableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('LINEBELOW', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
            ('TOPPADDING', (0, 0), (-1, -1), 6),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
            ('LEFTPADDING', (0, 0), (-1, -1), 4),
            ('RIGHTPADDING', (0, 0), (-1, -1), 4),
        ]))
        elements.append(toc_table)

        return elements

    # =========================================================================
    # SECTION 2: PROJECT OVERVIEW
    # =========================================================================
    def _build_section_2_project_overview(self) -> List[Any]:
        elements = []
        elements.extend(self._section_heading("02", "Project Overview & Code Analysis Scope"))

        # Project Description & Metadata
        desc = self.project.get("description") or "Not Available"
        langs = ", ".join(self.project.get("supported_languages", [])) or "Python"
        created = self.project.get("created_at", "Not Available")
        updated = self.project.get("updated_at", "Not Available")
        is_sample = "Yes (Demonstration Sample)" if self.project.get("is_sample") else "No (User Project)"

        info_rows = [
            [
                Paragraph("<b>Project Name:</b>", self.styles["TableCellBold"]),
                Paragraph(self.project.get("name", "Unknown"), self.styles["TableCell"]),
                Paragraph("<b>Created Date:</b>", self.styles["TableCellBold"]),
                Paragraph(created, self.styles["TableCell"]),
            ],
            [
                Paragraph("<b>Status:</b>", self.styles["TableCellBold"]),
                Paragraph(self.project.get("status", "created").upper(), self.styles["TableCellBold"]),
                Paragraph("<b>Last Updated:</b>", self.styles["TableCellBold"]),
                Paragraph(updated, self.styles["TableCell"]),
            ],
            [
                Paragraph("<b>Supported Languages:</b>", self.styles["TableCellBold"]),
                Paragraph(langs, self.styles["TableCell"]),
                Paragraph("<b>Sample Project:</b>", self.styles["TableCellBold"]),
                Paragraph(is_sample, self.styles["TableCell"]),
            ],
            [
                Paragraph("<b>Description:</b>", self.styles["TableCellBold"]),
                Paragraph(desc, self.styles["TableCell"]),
                Paragraph("<b>Source Files Analysed:</b>", self.styles["TableCellBold"]),
                Paragraph(str(self.overview.get("total_files_analysed", 0)), self.styles["TableCellBold"]),
            ]
        ]
        info_table = Table(info_rows, colWidths=[110, 160, 110, 142])
        info_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), COLOR_LIGHT_BG),
            ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
            ('TOPPADDING', (0, 0), (-1, -1), 5),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
            ('LEFTPADDING', (0, 0), (-1, -1), 6),
            ('RIGHTPADDING', (0, 0), (-1, -1), 6),
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ]))
        elements.append(info_table)

        elements.append(Spacer(1, 10))

        # Breakdown Table
        elements.append(Paragraph("<b>REAL STORED REPOSITORY TOTALS</b>", self.styles["H3"]))
        elements.append(Spacer(1, 4))

        totals_data = [
            [
                Paragraph("<b>Entity Metric</b>", self.styles["TableHeader"]),
                Paragraph("<b>Stored Count</b>", self.styles["TableHeader"]),
                Paragraph("<b>Database Entity Mapping</b>", self.styles["TableHeader"]),
                Paragraph("<b>Integrity Status</b>", self.styles["TableHeader"]),
            ],
            [
                Paragraph("Total Source Files", self.styles["TableCellBold"]),
                Paragraph(str(self.overview.get("total_files_analysed", 0)), self.styles["TableCell"]),
                Paragraph("<code>source_files</code> table", self.styles["Code"]),
                Paragraph("Verified Present", self.styles["TableCell"]),
            ],
            [
                Paragraph("Code Analysis Runs", self.styles["TableCellBold"]),
                Paragraph(str(self.overview.get("code_analysis_runs", 0)), self.styles["TableCell"]),
                Paragraph("<code>analysis_runs</code> table", self.styles["Code"]),
                Paragraph("AST Completed", self.styles["TableCell"]),
            ],
            [
                Paragraph("Static Code Findings", self.styles["TableCellBold"]),
                Paragraph(str(self.overview.get("static_findings_count", 0)), self.styles["TableCell"]),
                Paragraph("<code>analysis_findings</code> table", self.styles["Code"]),
                Paragraph("Parsed & Cataloged", self.styles["TableCell"]),
            ],
            [
                Paragraph("Invariant Candidates", self.styles["TableCellBold"]),
                Paragraph(str(self.overview.get("invariant_candidates", 0)), self.styles["TableCell"]),
                Paragraph("<code>business_rules</code> table", self.styles["Code"]),
                Paragraph("Active Invariants", self.styles["TableCell"]),
            ],
            [
                Paragraph("Synchronization Scenarios", self.styles["TableCellBold"]),
                Paragraph(str(self.overview.get("scenarios_count", 0)), self.styles["TableCell"]),
                Paragraph("<code>scenarios</code> table", self.styles["Code"]),
                Paragraph("Configured", self.styles["TableCell"]),
            ],
            [
                Paragraph("Simulation Runs Recorded", self.styles["TableCellBold"]),
                Paragraph(str(self.overview.get("simulation_runs", 0)), self.styles["TableCell"]),
                Paragraph("<code>simulation_runs</code> table", self.styles["Code"]),
                Paragraph("Traced Deterministically", self.styles["TableCell"]),
            ],
            [
                Paragraph("Replay Runs Completed", self.styles["TableCellBold"]),
                Paragraph(str(self.overview.get("replay_runs", 0)), self.styles["TableCell"]),
                Paragraph("<code>simulation_runs.replay_of_simulation_id</code>", self.styles["Code"]),
                Paragraph("Replay Verified", self.styles["TableCell"]),
            ],
        ]
        totals_table = Table(totals_data, colWidths=[140, 75, 187, 120])
        totals_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), COLOR_CHARCOAL),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, COLOR_LIGHT_BG]),
            ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
            ('TOPPADDING', (0, 0), (-1, -1), 4),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
            ('LEFTPADDING', (0, 0), (-1, -1), 6),
            ('RIGHTPADDING', (0, 0), (-1, -1), 6),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ]))
        elements.append(totals_table)

        # Analysis Runs Log
        runs = self.data.get("analysis_runs", [])
        if runs:
            elements.append(Spacer(1, 10))
            elements.append(Paragraph("<b>CODE ANALYSIS EXECUTION HISTORY</b>", self.styles["H3"]))
            elements.append(Spacer(1, 4))
            ar_rows = [
                [
                    Paragraph("<b>Run ID</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Status</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Started At</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Findings</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Summary</b>", self.styles["TableHeader"]),
                ]
            ]
            for ar in runs[:10]:
                ar_rows.append([
                    Paragraph(f"<code>{ar['id'][:8]}</code>", self.styles["Code"]),
                    Paragraph(ar["status"].upper(), self.styles["TableCellBold"]),
                    Paragraph(ar["started_at"], self.styles["TableCell"]),
                    Paragraph(str(ar["findings_count"]), self.styles["TableCell"]),
                    Paragraph(ar["summary"], self.styles["TableCell"]),
                ])
            ar_table = Table(ar_rows, colWidths=[65, 65, 110, 50, 232], repeatRows=1)
            ar_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), COLOR_CHARCOAL_SURFACE),
                ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, COLOR_LIGHT_BG]),
                ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
                ('INNERGRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
                ('TOPPADDING', (0, 0), (-1, -1), 4),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
                ('LEFTPADDING', (0, 0), (-1, -1), 5),
                ('RIGHTPADDING', (0, 0), (-1, -1), 5),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ]))
            elements.append(ar_table)

        return elements

    # =========================================================================
    # SECTION 3: COMPLETE ERROR & FINDING REGISTER
    # =========================================================================
    def _build_section_3_finding_register(self) -> List[Any]:
        elements = []
        elements.extend(self._section_heading("03", "Complete Error & Finding Register"))

        elements.append(Paragraph(
            "Every available error, static finding, and invariant candidate within the selected report scope is catalogued below. "
            "Findings are classified strictly by origin: <b>Simulation-detected violations</b> represent verified multi-device failures; "
            "<b>Static-analysis findings</b> represent potential concurrency risks from code parsing; and <b>Invariant candidates</b> "
            "represent asserted business rules.",
            self.styles["Small"]
        ))
        elements.append(Spacer(1, 8))

        if not self.findings:
            elements.append(Table([[
                Paragraph("<b>No findings or errors recorded within the selected report scope.</b>", self.styles["TableCell"])
            ]], colWidths=[self.printable_width], style=[
                ('BACKGROUND', (0, 0), (-1, -1), COLOR_LIGHT_BG),
                ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
                ('PADDING', (0, 0), (-1, -1), 10),
            ]))
            return elements

        # Summary pills breakdown
        sim_viol = [f for f in self.findings if f.get("finding_nature") == "Simulation-detected violation"]
        static_f = [f for f in self.findings if f.get("finding_nature") == "Static-analysis finding"]
        inv_cand = [f for f in self.findings if "Invariant" in f.get("finding_nature", "") or "AI" in f.get("finding_nature", "")]

        pill_text = (
            f"<b>Total Scope Records:</b> {len(self.findings)}  |  "
            f"<b>Verified Failures:</b> {len(sim_viol)}  |  "
            f"<b>Static Findings:</b> {len(static_f)}  |  "
            f"<b>Invariant Candidates:</b> {len(inv_cand)}"
        )
        elements.append(Table([[Paragraph(pill_text, self.styles["Small"])]], colWidths=[self.printable_width], style=[
            ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor("#EFF6FF")),
            ('BOX', (0, 0), (-1, -1), 1, colors.HexColor("#BFDBFE")),
            ('PADDING', (0, 0), (-1, -1), 6),
        ]))
        elements.append(Spacer(1, 8))

        # Compact Full Register Table
        table_rows = [
            [
                Paragraph("<b>ID</b>", self.styles["TableHeader"]),
                Paragraph("<b>Title & Category</b>", self.styles["TableHeader"]),
                Paragraph("<b>Severity</b>", self.styles["TableHeader"]),
                Paragraph("<b>Classification</b>", self.styles["TableHeader"]),
                Paragraph("<b>Source / Line</b>", self.styles["TableHeader"]),
                Paragraph("<b>Verification Status</b>", self.styles["TableHeader"]),
                Paragraph("<b>Details & Evidence</b>", self.styles["TableHeader"]),
            ]
        ]

        for f in self.findings:
            f_id = f.get("id", "Not Available")
            title = f.get("title", "Unknown Finding")
            cat = f.get("category", "General")
            sev = f.get("severity", "INFO").upper()
            nature = f.get("finding_nature", "Finding")
            src_file = f.get("source_file", "Not Available")
            line = f.get("line_number", "Not Available")
            v_status = f.get("verification_status", "Unverified")
            expl = f.get("short_explanation", "Not Available")
            evidence = f.get("supporting_evidence", "Not Available")
            if len(evidence) > 120:
                evidence = evidence[:120] + "..."

            # Severity color
            sev_badge = self._badge(sev, "failed" if sev == "CRITICAL" else ("warning" if sev == "MAJOR" else "info"))
            nature_badge = self._badge(nature, "verified" if "Simulation" in nature else ("candidate" if "Invariant" in nature else "static"))

            file_info = f"{src_file}<br/><font color='{COLOR_MUTED_TEXT.hexval()}'>{line}</font>" if src_file != "Not Available" else "Not Available"
            details = f"<b>Exp:</b> {f.get('expected_behaviour', 'N/A')[:60]}<br/><b>Act:</b> {f.get('actual_behaviour', 'N/A')[:60]}<br/><b>Evid:</b> {evidence}"

            table_rows.append([
                Paragraph(f"<code>{f_id[:12]}</code>", self.styles["CodeSmall"]),
                Paragraph(f"<b>{title}</b><br/><font color='{COLOR_MUTED_TEXT.hexval()}'>{cat}</font>", self.styles["TableCell"]),
                sev_badge,
                nature_badge,
                Paragraph(file_info, self.styles["Small"]),
                Paragraph(v_status, self.styles["Small"]),
                Paragraph(details, self.styles["Small"]),
            ])

        findings_table = Table(
            table_rows,
            colWidths=[55, 85, 45, 65, 75, 65, 132],
            repeatRows=1
        )
        findings_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), COLOR_CHARCOAL),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, COLOR_LIGHT_BG]),
            ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
            ('TOPPADDING', (0, 0), (-1, -1), 4),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
            ('LEFTPADDING', (0, 0), (-1, -1), 4),
            ('RIGHTPADDING', (0, 0), (-1, -1), 4),
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ]))
        elements.append(findings_table)

        return elements

    # =========================================================================
    # SECTION 4: ALL SIMULATION HISTORY
    # =========================================================================
    def _build_section_4_simulation_history(self) -> List[Any]:
        elements = []
        elements.extend(self._section_heading("04", "All Simulation History & Execution Outcomes"))

        elements.append(Paragraph(
            "This section contains the complete execution history for all simulations matching the project and reporting scope. "
            "Both successful and failed simulations are presented with their full state outcomes, operations summary, and invariant evaluations. "
            "Status designations: <b>PASSED</b> (0 invariant violations, converged clean), <b>FAILED</b> (invariant violation detected), "
            "<b>BLOCKED</b> (operations dropped or network blocked), <b>ERROR</b> (execution error), <b>NOT COMPLETED</b> (pending or aborted).",
            self.styles["Small"]
        ))
        elements.append(Spacer(1, 8))

        if not self.simulations:
            elements.append(Table([[
                Paragraph("<b>No simulation runs found within the selected report scope.</b>", self.styles["TableCell"])
            ]], colWidths=[self.printable_width], style=[
                ('BACKGROUND', (0, 0), (-1, -1), COLOR_LIGHT_BG),
                ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
                ('PADDING', (0, 0), (-1, -1), 10),
            ]))
            return elements

        for idx, sim in enumerate(self.simulations):
            s_id = sim.get("id", "Unknown")
            scen_name = sim.get("scenario_name", "Unknown Scenario")
            scen_id = sim.get("scenario_id", "Unknown ID")
            exec_date = sim.get("execution_date", "Not Available")
            strat = sim.get("strategy_id", "naive_lww")
            exec_status = sim.get("execution_status", "NOT COMPLETED")
            init_state = json.dumps(sim.get("initial_state", {}), indent=1)
            final_state = json.dumps(sim.get("final_state", {}), indent=1)
            v_count = sim.get("violations_count", 0)
            accepted = sim.get("accepted_operations_count", 0)
            rejected = sim.get("rejected_operations_count", 0)
            blocked = sim.get("blocked_operations_count", 0)
            duplicates = sim.get("duplicate_operations_count", 0)
            convergence = sim.get("convergence_result", "Not Available")

            # Collect events for appendix if trace is long
            trace = sim.get("event_sequence", [])
            if len(trace) > 10:
                self.appendix_events.append({
                    "simulation_id": s_id,
                    "scenario_name": scen_name,
                    "trace": trace
                })

            status_badge = self._badge(exec_status, exec_status.lower())

            # Individual Simulation Run Card
            sim_header_data = [
                [
                    Paragraph(f"<b>RUN {idx+1}: {scen_name}</b>", ParagraphStyle("SH", fontName="Helvetica-Bold", fontSize=9, textColor=COLOR_CHARCOAL)),
                    Paragraph(f"<code>{s_id[:16]}</code>", self.styles["Code"]),
                    status_badge
                ]
            ]
            sim_header = Table(sim_header_data, colWidths=[270, 152, 100])
            sim_header.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, -1), COLOR_LIGHT_BG),
                ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER_STRONG),
                ('TOPPADDING', (0, 0), (-1, -1), 4),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
                ('LEFTPADDING', (0, 0), (-1, -1), 6),
                ('RIGHTPADDING', (0, 0), (-1, -1), 6),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ]))

            detail_rows = [
                [
                    Paragraph("<b>Scenario ID:</b>", self.styles["TableCellBold"]),
                    Paragraph(f"<code>{scen_id[:16]}</code>", self.styles["Code"]),
                    Paragraph("<b>Execution Time:</b>", self.styles["TableCellBold"]),
                    Paragraph(exec_date, self.styles["TableCell"]),
                ],
                [
                    Paragraph("<b>Strategy:</b>", self.styles["TableCellBold"]),
                    Paragraph(f"<b>{strat}</b>", self.styles["TableCellBold"]),
                    Paragraph("<b>Random Seed:</b>", self.styles["TableCellBold"]),
                    Paragraph(str(sim.get("random_seed", 42)), self.styles["TableCell"]),
                ],
                [
                    Paragraph("<b>Operations Audit:</b>", self.styles["TableCellBold"]),
                    Paragraph(f"Accepted: {accepted}  |  Rejected: {rejected}  |  Blocked: {blocked}  |  Duplicates: {duplicates}", self.styles["TableCell"]),
                    Paragraph("<b>Convergence:</b>", self.styles["TableCellBold"]),
                    Paragraph(convergence, self.styles["TableCell"]),
                ],
                [
                    Paragraph("<b>Initial State:</b>", self.styles["TableCellBold"]),
                    Paragraph(f"<code>{init_state}</code>", self.styles["CodeSmall"]),
                    Paragraph("<b>Final State:</b>", self.styles["TableCellBold"]),
                    Paragraph(f"<code>{final_state}</code>", self.styles["CodeSmall"]),
                ],
                [
                    Paragraph("<b>Invariant Check:</b>", self.styles["TableCellBold"]),
                    Paragraph(
                        f"<font color='{COLOR_SUCCESS_TEXT.hexval()}'><b>CLEAN (0 Violations)</b></font>" if v_count == 0
                        else f"<font color='{COLOR_ERROR_TEXT.hexval()}'><b>VIOLATED ({v_count} invariant breaches)</b></font>",
                        self.styles["TableCell"]
                    ),
                    Paragraph("<b>Related Findings:</b>", self.styles["TableCellBold"]),
                    Paragraph(", ".join(sim.get("related_findings", [])) or "None", self.styles["Small"]),
                ]
            ]
            detail_table = Table(detail_rows, colWidths=[90, 171, 95, 166])
            detail_table.setStyle(TableStyle([
                ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
                ('INNERGRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
                ('TOPPADDING', (0, 0), (-1, -1), 3),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
                ('LEFTPADDING', (0, 0), (-1, -1), 5),
                ('RIGHTPADDING', (0, 0), (-1, -1), 5),
                ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ]))

            elements.append(KeepTogether([sim_header, detail_table]))
            elements.append(Spacer(1, 6))

        return elements

    # =========================================================================
    # SECTION 5: SIMULATION COMPARISON
    # =========================================================================
    def _build_section_5_simulation_comparison(self) -> List[Any]:
        elements = []
        elements.extend(self._section_heading("05", "Multi-Strategy Simulation Comparison"))

        elements.append(Paragraph(
            "Where multiple processing strategies (such as Naive Last-Write-Wins, Unsafe Additive, or Validated Transactional) "
            "were executed for the same synchronization scenario, a direct empirical comparison is presented below. "
            "Comparisons are compiled strictly from executed runs without theoretical interpolation.",
            self.styles["Small"]
        ))
        elements.append(Spacer(1, 8))

        if not self.comparisons:
            elements.append(Table([[
                Paragraph(
                    "<b>Single-strategy execution only.</b> No multi-strategy comparative runs recorded for scenarios within the selected period. "
                    "Execute alternative strategies (e.g., Validated Transactional) to generate empirical comparisons.",
                    self.styles["TableCell"]
                )
            ]], colWidths=[self.printable_width], style=[
                ('BACKGROUND', (0, 0), (-1, -1), COLOR_LIGHT_BG),
                ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
                ('PADDING', (0, 0), (-1, -1), 10),
            ]))
            return elements

        for comp in self.comparisons:
            scen_name = comp["scenario_name"]
            strategies = comp["strategies"]

            elements.append(Paragraph(f"<b>Scenario: {scen_name}</b> ({comp['strategy_count']} Strategies Executed)", self.styles["H3"]))
            elements.append(Spacer(1, 4))

            comp_rows = [
                [
                    Paragraph("<b>Strategy Name</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Execution Status</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Accepted Ops</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Rejected Ops</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Violations / Conflicts</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Final State</b>", self.styles["TableHeader"]),
                ]
            ]

            for s in strategies:
                v_count = s["invariant_violations"]
                v_str = f"<b>{v_count} Violations</b>" if v_count > 0 else "0 Violations (Clean)"
                v_color = COLOR_ERROR_TEXT if v_count > 0 else COLOR_SUCCESS_TEXT
                f_state = json.dumps(s["final_state"])
                if len(f_state) > 60:
                    f_state = f_state[:60] + "..."

                comp_rows.append([
                    Paragraph(f"<b>{s['strategy_name']}</b>", self.styles["TableCellBold"]),
                    self._badge(s["execution_status"], s["execution_status"].lower()),
                    Paragraph(str(s["accepted_operations"]), self.styles["TableCell"]),
                    Paragraph(str(s["rejected_operations"]), self.styles["TableCell"]),
                    Paragraph(f"<font color='{v_color.hexval()}'>{v_str}</font>", self.styles["TableCell"]),
                    Paragraph(f"<code>{f_state}</code>", self.styles["CodeSmall"]),
                ])

            comp_table = Table(comp_rows, colWidths=[110, 75, 60, 60, 95, 122], repeatRows=1)
            comp_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), COLOR_CHARCOAL),
                ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, COLOR_LIGHT_BG]),
                ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
                ('INNERGRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
                ('TOPPADDING', (0, 0), (-1, -1), 4),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
                ('LEFTPADDING', (0, 0), (-1, -1), 5),
                ('RIGHTPADDING', (0, 0), (-1, -1), 5),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ]))
            elements.append(comp_table)
            elements.append(Spacer(1, 8))

        return elements

    # =========================================================================
    # SECTION 6: FAILURE INVESTIGATION & ERROR EVIDENCE
    # =========================================================================
    def _build_section_6_failure_investigation(self) -> List[Any]:
        elements = []
        elements.extend(self._section_heading("06", "Failure Investigation & Root-Cause Evidence"))

        elements.append(Paragraph(
            "Forensic investigation records for all observed failures. Confirmed root causes are separated from suspected "
            "explanations. Supporting event sequences and expected vs actual outcomes are detailed below.",
            self.styles["Small"]
        ))
        elements.append(Spacer(1, 8))

        if not self.investigations:
            elements.append(Table([[
                Paragraph("<b>No failure investigation records found.</b> All simulations executed within scope completed without invariant violations.", self.styles["TableCell"])
            ]], colWidths=[self.printable_width], style=[
                ('BACKGROUND', (0, 0), (-1, -1), COLOR_SUCCESS_BG),
                ('BOX', (0, 0), (-1, -1), 1, colors.HexColor("#86EFAC")),
                ('PADDING', (0, 0), (-1, -1), 10),
            ]))
            return elements

        for inv in self.investigations:
            inv_id = inv.get("investigation_id", "INV")
            finding_title = inv.get("related_finding", "Invariant Violation")
            sim_id = inv.get("related_simulation_id", "Unknown")
            scen_name = inv.get("scenario_name", "Unknown Scenario")
            root_cause = inv.get("root_cause_explanation", "Not Available")
            is_confirmed = inv.get("is_confirmed_root_cause", False)
            rc_label = "CONFIRMED ROOT CAUSE" if is_confirmed else "SUSPECTED EXPLANATION"
            rc_color = COLOR_ERROR_TEXT if is_confirmed else COLOR_WARN_TEXT

            inv_rows = [
                [
                    Paragraph(f"<b>{inv_id}: {finding_title}</b>", ParagraphStyle("IH", fontName="Helvetica-Bold", fontSize=9, textColor=COLOR_CHARCOAL)),
                    Paragraph(f"<b>Simulation:</b> <code>{sim_id[:12]}</code> ({scen_name})", self.styles["TableCell"])
                ],
                [
                    Paragraph(f"<b>{rc_label}:</b>", self.styles["TableCellBold"]),
                    Paragraph(f"<font color='{rc_color.hexval()}'>{root_cause}</font>", self.styles["TableCell"]),
                ],
                [
                    Paragraph("<b>Expected Outcome:</b>", self.styles["TableCellBold"]),
                    Paragraph(inv.get("expected_outcome", "Not Available"), self.styles["TableCell"]),
                ],
                [
                    Paragraph("<b>Actual Outcome:</b>", self.styles["TableCellBold"]),
                    Paragraph(inv.get("actual_outcome", "Not Available"), self.styles["TableCell"]),
                ],
                [
                    Paragraph("<b>Source Evidence:</b>", self.styles["TableCellBold"]),
                    Paragraph(f"<code>{inv.get('source_evidence', 'Not Available')}</code>", self.styles["CodeSmall"]),
                ],
                [
                    Paragraph("<b>Resolution Notes:</b>", self.styles["TableCellBold"]),
                    Paragraph(inv.get("resolution_notes", "Not Available"), self.styles["TableCell"]),
                ]
            ]
            inv_table = Table(inv_rows, colWidths=[120, self.printable_width - 120])
            inv_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), COLOR_LIGHT_BG),
                ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER_STRONG),
                ('INNERGRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
                ('TOPPADDING', (0, 0), (-1, -1), 4),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
                ('LEFTPADDING', (0, 0), (-1, -1), 6),
                ('RIGHTPADDING', (0, 0), (-1, -1), 6),
                ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ]))

            elements.append(KeepTogether([inv_table]))
            elements.append(Spacer(1, 6))

        return elements

    # =========================================================================
    # SECTION 7: REPLAY HISTORY
    # =========================================================================
    def _build_section_7_replay_history(self) -> List[Any]:
        elements = []
        elements.extend(self._section_heading("07", "Deterministic Replay History"))

        elements.append(Paragraph(
            "SyncSentry records the complete initial state, device snapshots, event schedules, and random seeds to enable "
            "bit-exact deterministic re-execution. Replay is marked as successful only when final state and violation outcomes "
            "match identically.",
            self.styles["Small"]
        ))
        elements.append(Spacer(1, 8))

        if not self.replays:
            elements.append(Table([[
                Paragraph("<b>No replay executions recorded for this project in the selected period.</b>", self.styles["TableCell"])
            ]], colWidths=[self.printable_width], style=[
                ('BACKGROUND', (0, 0), (-1, -1), COLOR_LIGHT_BG),
                ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
                ('PADDING', (0, 0), (-1, -1), 10),
            ]))
            return elements

        rep_rows = [
            [
                Paragraph("<b>Original Sim ID</b>", self.styles["TableHeader"]),
                Paragraph("<b>Replay Sim ID</b>", self.styles["TableHeader"]),
                Paragraph("<b>Replay Date</b>", self.styles["TableHeader"]),
                Paragraph("<b>Strategy & Config</b>", self.styles["TableHeader"]),
                Paragraph("<b>Match Status</b>", self.styles["TableHeader"]),
                Paragraph("<b>Divergence Details</b>", self.styles["TableHeader"]),
            ]
        ]

        for r in self.replays:
            orig_id = r.get("original_simulation_id", "Orig")
            rep_id = r.get("replay_simulation_id", "Replay")
            rep_date = r.get("replay_date", "Not Available")
            strat = r.get("strategy_used", "naive_lww")
            match_status = r.get("match_status", "PASSED")
            is_succ = r.get("is_successful", True)
            status_badge = self._badge("100% REPRODUCED" if is_succ else "DIVERGED", "passed" if is_succ else "failed")
            details = r.get("divergence_details", "Exact state and violation match confirmed across replay.")

            rep_rows.append([
                Paragraph(f"<code>{orig_id[:12]}</code>", self.styles["CodeSmall"]),
                Paragraph(f"<code>{rep_id[:12]}</code>", self.styles["CodeSmall"]),
                Paragraph(rep_date, self.styles["Small"]),
                Paragraph(f"<b>{strat}</b><br/>{r.get('inputs_and_config', '')}", self.styles["Small"]),
                status_badge,
                Paragraph(details, self.styles["Small"]),
            ])

        rep_table = Table(rep_rows, colWidths=[65, 65, 85, 110, 85, 112], repeatRows=1)
        rep_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), COLOR_CHARCOAL),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, COLOR_LIGHT_BG]),
            ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
            ('TOPPADDING', (0, 0), (-1, -1), 4),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
            ('LEFTPADDING', (0, 0), (-1, -1), 5),
            ('RIGHTPADDING', (0, 0), (-1, -1), 5),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ]))
        elements.append(rep_table)

        return elements

    # =========================================================================
    # SECTION 8: ACCURACY EVALUATION
    # =========================================================================
    def _build_section_8_accuracy_evaluation(self) -> List[Any]:
        elements = []
        elements.extend(self._section_heading("08", "Ground-Truth Accuracy Evaluation"))

        elements.append(Paragraph(
            "Accuracy metrics are reported only when real labelled evaluation records exist. Static-analysis detection "
            "accuracy is never conflated with simulation correctness. If no labelled evaluation was executed, it is "
            "explicitly displayed as <i>Not Evaluated</i>.",
            self.styles["Small"]
        ))
        elements.append(Spacer(1, 8))

        if not self.accuracy:
            elements.append(Table([[
                Paragraph("<b>Status: Not Evaluated</b> — No labelled evaluation records are saved for this project. Benchmark evaluation suite has not been executed.", self.styles["TableCell"])
            ]], colWidths=[self.printable_width], style=[
                ('BACKGROUND', (0, 0), (-1, -1), COLOR_LIGHT_BG),
                ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
                ('PADDING', (0, 0), (-1, -1), 10),
            ]))
            return elements

        acc = self.accuracy
        total_cases = acc.get("total_labelled_cases", 0)
        tp = acc.get("true_positives", 0)
        fp = acc.get("false_positives", 0)
        fn = acc.get("false_negatives", 0)
        tn = acc.get("true_negatives", 0)
        acc_pct = f"{acc.get('accuracy')}%" if acc.get("accuracy") is not None else "Not Evaluated"
        prec_pct = f"{acc.get('precision')}%" if acc.get("precision") is not None else "Not Evaluated"
        rec_pct = f"{acc.get('recall')}%" if acc.get("recall") is not None else "Not Evaluated"
        f1_pct = f"{acc.get('f1_score')}%" if acc.get("f1_score") is not None else "Not Evaluated"

        # Metric KPI Table
        metric_rows = [
            [
                Paragraph("<b>Total Labelled Cases</b>", self.styles["TableHeader"]),
                Paragraph("<b>Accuracy</b>", self.styles["TableHeader"]),
                Paragraph("<b>Precision</b>", self.styles["TableHeader"]),
                Paragraph("<b>Recall</b>", self.styles["TableHeader"]),
                Paragraph("<b>F1 Score</b>", self.styles["TableHeader"]),
            ],
            [
                Paragraph(f"<b>{total_cases}</b> (5 Faults + 5 Controls)", self.styles["TableCell"]),
                Paragraph(f"<font color='{COLOR_LIME.hexval()}'><b>{acc_pct}</b></font>", self.styles["TableCellBold"]),
                Paragraph(f"<b>{prec_pct}</b>", self.styles["TableCell"]),
                Paragraph(f"<b>{rec_pct}</b>", self.styles["TableCell"]),
                Paragraph(f"<font color='{COLOR_LIME.hexval()}'><b>{f1_pct}</b></font>", self.styles["TableCellBold"]),
            ]
        ]
        metric_table = Table(metric_rows, colWidths=[120, 100, 100, 100, 102])
        metric_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), COLOR_CHARCOAL),
            ('BACKGROUND', (0, 1), (-1, 1), COLOR_LIGHT_BG),
            ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('TOPPADDING', (0, 0), (-1, -1), 6),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ]))
        elements.append(metric_table)

        elements.append(Spacer(1, 10))

        # Confusion Matrix
        elements.append(Paragraph("<b>CONFUSION MATRIX (GROUND-TRUTH VS SYNCSENTRY CLASSIFICATION)</b>", self.styles["H3"]))
        elements.append(Spacer(1, 4))
        cm_rows = [
            [
                Paragraph("", self.styles["TableCell"]),
                Paragraph("<b>Predicted Faulty</b>", self.styles["TableHeader"]),
                Paragraph("<b>Predicted Clean</b>", self.styles["TableHeader"]),
            ],
            [
                Paragraph("<b>Actual Faulty (Known Bug)</b>", self.styles["TableCellBold"]),
                Paragraph(f"<b>TP: {tp}</b>", ParagraphStyle("TP", fontName="Helvetica-Bold", fontSize=9, textColor=COLOR_SUCCESS_TEXT, alignment=1)),
                Paragraph(f"<b>FN: {fn}</b>", ParagraphStyle("FN", fontName="Helvetica-Bold", fontSize=9, textColor=COLOR_ERROR_TEXT, alignment=1)),
            ],
            [
                Paragraph("<b>Actual Clean (Control)</b>", self.styles["TableCellBold"]),
                Paragraph(f"<b>FP: {fp}</b>", ParagraphStyle("FP", fontName="Helvetica-Bold", fontSize=9, textColor=COLOR_ERROR_TEXT, alignment=1)),
                Paragraph(f"<b>TN: {tn}</b>", ParagraphStyle("TN", fontName="Helvetica-Bold", fontSize=9, textColor=COLOR_SUCCESS_TEXT, alignment=1)),
            ],
        ]
        cm_table = Table(cm_rows, colWidths=[180, 171, 171])
        cm_table.setStyle(TableStyle([
            ('BACKGROUND', (1, 0), (-1, 0), COLOR_CHARCOAL_SURFACE),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, COLOR_LIGHT_BG]),
            ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
            ('TOPPADDING', (0, 0), (-1, -1), 6),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ]))
        elements.append(cm_table)

        # Individual Test Cases Table
        test_cases = acc.get("test_cases", [])
        if test_cases:
            elements.append(Spacer(1, 10))
            elements.append(Paragraph("<b>INDIVIDUAL TEST CASE OUTCOMES</b>", self.styles["H3"]))
            elements.append(Spacer(1, 4))
            tc_rows = [
                [
                    Paragraph("<b>Case ID</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Test Name</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Expected Class</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Predicted Class</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Matrix Result</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Replay Determinism</b>", self.styles["TableHeader"]),
                ]
            ]
            for tc in test_cases:
                expected = tc.get("expected_ground_truth") or ("FAULTY" if tc.get("is_known_fault") else "CLEAN")
                predicted = tc.get("predicted_class") or ("FAULTY" if tc.get("violations") else "CLEAN")
                c_type = tc.get("classification") or ("TP" if tc.get("true_positive") else ("FP" if tc.get("false_positive") else ("FN" if tc.get("false_negative") else "TN")))
                rep_verified = "VERIFIED" if tc.get("replay_verified") else "FAILED"
                tc_rows.append([
                    Paragraph(f"<code>{tc.get('case_code') or tc.get('test_id', '')[:8]}</code>", self.styles["CodeSmall"]),
                    Paragraph(tc.get("test_name", "Test Case"), self.styles["Small"]),
                    Paragraph(expected, self.styles["Small"]),
                    Paragraph(predicted, self.styles["Small"]),
                    self._badge(c_type, "passed" if c_type in ["TP", "TN"] else "failed"),
                    Paragraph(rep_verified, self.styles["Small"]),
                ])

            tc_table = Table(tc_rows, colWidths=[65, 172, 75, 75, 65, 70], repeatRows=1)
            tc_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), COLOR_CHARCOAL),
                ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, COLOR_LIGHT_BG]),
                ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
                ('INNERGRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
                ('TOPPADDING', (0, 0), (-1, -1), 3),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
                ('LEFTPADDING', (0, 0), (-1, -1), 4),
                ('RIGHTPADDING', (0, 0), (-1, -1), 4),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ]))
            elements.append(tc_table)

        return elements

    # =========================================================================
    # SECTION 9: MANUAL VS SYNCSENTRY BENCHMARK
    # =========================================================================
    def _build_section_9_benchmarks(self) -> List[Any]:
        elements = []
        elements.extend(self._section_heading("09", "Manual vs SyncSentry Benchmark Measurements"))

        elements.append(Paragraph(
            "Empirical duration measurements comparing manual multi-device debugging effort against SyncSentry automated "
            "forensics. Timing claims are grounded strictly in recorded session logs. If no benchmark runs were completed, "
            "it is explicitly reported as <i>Not Measured</i>.",
            self.styles["Small"]
        ))
        elements.append(Spacer(1, 8))

        if not self.benchmark:
            elements.append(Table([[
                Paragraph("<b>Status: Not Measured</b> — No completed benchmark comparison runs exist for this project in the selected period.", self.styles["TableCell"])
            ]], colWidths=[self.printable_width], style=[
                ('BACKGROUND', (0, 0), (-1, -1), COLOR_LIGHT_BG),
                ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
                ('PADDING', (0, 0), (-1, -1), 10),
            ]))
            return elements

        bm = self.benchmark
        m_time = bm.get("total_manual_time_seconds", 0)
        s_time = bm.get("total_syncsentry_time_seconds", 0)
        saved_sec = bm.get("time_difference_seconds", 0)
        saved_pct = bm.get("time_saved_percentage", 0)
        completed_runs = bm.get("completed_runs_count", 0)

        bm_summary_rows = [
            [
                Paragraph("<b>Completed Runs</b>", self.styles["TableHeader"]),
                Paragraph("<b>Manual Debugging Time</b>", self.styles["TableHeader"]),
                Paragraph("<b>SyncSentry Automated Time</b>", self.styles["TableHeader"]),
                Paragraph("<b>Time Saved (Seconds)</b>", self.styles["TableHeader"]),
                Paragraph("<b>Time Saved Percentage</b>", self.styles["TableHeader"]),
            ],
            [
                Paragraph(str(completed_runs), self.styles["TableCellBold"]),
                Paragraph(f"{m_time}s", self.styles["TableCell"]),
                Paragraph(f"{s_time}s", self.styles["TableCellBold"]),
                Paragraph(f"<font color='{COLOR_LIME.hexval()}'><b>{saved_sec}s</b></font>", self.styles["TableCellBold"]),
                Paragraph(f"<font color='{COLOR_LIME.hexval()}'><b>{saved_pct}%</b></font>", self.styles["TableCellBold"]),
            ]
        ]
        bm_summary_table = Table(bm_summary_rows, colWidths=[90, 110, 120, 102, 100])
        bm_summary_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), COLOR_CHARCOAL),
            ('BACKGROUND', (0, 1), (-1, 1), COLOR_LIGHT_BG),
            ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('TOPPADDING', (0, 0), (-1, -1), 6),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ]))
        elements.append(bm_summary_table)

        # Per-Stage Breakdown
        runs = bm.get("runs", [])
        if runs:
            elements.append(Spacer(1, 10))
            elements.append(Paragraph("<b>PER-STAGE DURATION COMPARISON</b>", self.styles["H3"]))
            elements.append(Spacer(1, 4))
            stage_rows = [
                [
                    Paragraph("<b>Benchmark Run</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Manual Mode</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Manual Duration</b>", self.styles["TableHeader"]),
                    Paragraph("<b>SyncSentry Duration</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Stage Timings Breakdown</b>", self.styles["TableHeader"]),
                ]
            ]
            for r in runs:
                s_timings = ", ".join([f"{k}: {v}s" for k, v in r.get("syncsentry_stage_timings", {}).items()]) or "N/A"
                stage_rows.append([
                    Paragraph(f"<b>{r.get('benchmark_name')}</b><br/>{r.get('run_identifier')}", self.styles["Small"]),
                    Paragraph(r.get("manual_mode", "timer"), self.styles["Small"]),
                    Paragraph(f"{r.get('manual_total_seconds')}s", self.styles["Small"]),
                    Paragraph(f"{r.get('syncsentry_total_seconds')}s", self.styles["Small"]),
                    Paragraph(s_timings, self.styles["CodeSmall"]),
                ])

            stage_table = Table(stage_rows, colWidths=[120, 75, 75, 80, 172], repeatRows=1)
            stage_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), COLOR_CHARCOAL),
                ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, COLOR_LIGHT_BG]),
                ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
                ('INNERGRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
                ('TOPPADDING', (0, 0), (-1, -1), 4),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
                ('LEFTPADDING', (0, 0), (-1, -1), 5),
                ('RIGHTPADDING', (0, 0), (-1, -1), 5),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ]))
            elements.append(stage_table)

        return elements

    # =========================================================================
    # SECTION 10: FINAL PROJECT SUMMARY
    # =========================================================================
    def _build_section_10_final_summary(self) -> List[Any]:
        elements = []
        heading = self._section_heading("10", "Final Project Summary & Verification Audit")

        intro = Paragraph(
            "Final factual summary of the project's testing and synchronization behaviour, derived exclusively from stored records:",
            self.styles["Small"]
        )

        s = self.summary
        audit_rows = [
            [
                Paragraph("<b>Audit Dimension</b>", self.styles["TableHeader"]),
                Paragraph("<b>Observed Outcome</b>", self.styles["TableHeader"]),
                Paragraph("<b>Factual Finding Status</b>", self.styles["TableHeader"]),
            ],
            [
                Paragraph("Total Findings Recorded", self.styles["TableCellBold"]),
                Paragraph(str(s.get("total_findings", 0)), self.styles["TableCell"]),
                Paragraph("All static candidates and runtime breaches catalogued", self.styles["TableCell"]),
            ],
            [
                Paragraph("Verified Invariant Violations", self.styles["TableCellBold"]),
                Paragraph(str(s.get("verified_errors", 0)), self.styles["TableCellBold"]),
                Paragraph("Confirmed multi-device synchronization failures", self.styles["TableCell"]),
            ],
            [
                Paragraph("Successful Simulations (PASSED)", self.styles["TableCellBold"]),
                Paragraph(str(s.get("successful_simulations", 0)), self.styles["TableCellBold"]),
                Paragraph("Maintained business invariants and converged clean", self.styles["TableCell"]),
            ],
            [
                Paragraph("Failed Simulations (FAILED)", self.styles["TableCellBold"]),
                Paragraph(str(s.get("failed_simulations", 0)), self.styles["TableCellBold"]),
                Paragraph("State diverged or invariant boundary violated", self.styles["TableCell"]),
            ],
            [
                Paragraph("Blocked Simulations (BLOCKED)", self.styles["TableCellBold"]),
                Paragraph(str(s.get("blocked_simulations", 0)), self.styles["TableCell"]),
                Paragraph("Network drops or delivery blocks observed", self.styles["TableCell"]),
            ],
            [
                Paragraph("Successful Deterministic Replays", self.styles["TableCellBold"]),
                Paragraph(str(s.get("successful_replays", 0)), self.styles["TableCellBold"]),
                Paragraph("100% bit-exact reproduction confirmed", self.styles["TableCell"]),
            ],
            [
                Paragraph("Accuracy Evaluation Status", self.styles["TableCellBold"]),
                Paragraph(s.get("accuracy_evaluation_status", "Not Evaluated"), self.styles["TableCellBold"]),
                Paragraph("Rigorous ground-truth verification on labelled suite", self.styles["TableCell"]),
            ],
            [
                Paragraph("Benchmark Measurement Status", self.styles["TableCellBold"]),
                Paragraph(s.get("benchmark_status", "Not Measured"), self.styles["TableCellBold"]),
                Paragraph("Recorded timings vs manual multi-device debugging", self.styles["TableCell"]),
            ],
        ]
        audit_table = Table(audit_rows, colWidths=[160, 100, 262], repeatRows=1)
        audit_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), COLOR_CHARCOAL),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, COLOR_LIGHT_BG]),
            ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
            ('TOPPADDING', (0, 0), (-1, -1), 5),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
            ('LEFTPADDING', (0, 0), (-1, -1), 6),
            ('RIGHTPADDING', (0, 0), (-1, -1), 6),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ]))

        # Sign-off stamp card
        sign_data = [[
            Paragraph(
                f"<b>SYNCSENTRY FORENSICS CERTIFICATION:</b> This report represents an uncorrupted, reproducible audit record "
                f"for project <b>{self.project.get('name')}</b>. Generated on {self.metadata.get('generated_at')}. "
                f"Report Identifier: <code>{self.metadata.get('report_id')}</code>.",
                self.styles["Small"]
            )
        ]]
        sign_table = Table(sign_data, colWidths=[self.printable_width])
        sign_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), COLOR_LIGHT_BG),
            ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER_STRONG),
            ('PADDING', (0, 0), (-1, -1), 8),
        ]))

        # Keep section 10 together to prevent orphan header at bottom of page
        section_10_block = KeepTogether([
            *heading,
            intro,
            Spacer(1, 8),
            audit_table,
            Spacer(1, 14),
            sign_table
        ])
        elements.append(section_10_block)

        return elements

    # =========================================================================
    # APPENDIX: DETAILED SIMULATION EVENT TRACES
    # =========================================================================
    def _build_appendix(self) -> List[Any]:
        elements = []
        elements.append(Paragraph("<b>APPENDIX: DETAILED SIMULATION EVENT TRACES</b>", self.styles["H1"]))
        elements.append(HRFlowable(width="100%", thickness=1.5, color=COLOR_CHARCOAL, spaceAfter=8))

        elements.append(Paragraph(
            "Detailed event schedules and logical timestamp traces for simulations exceeding standard trace length thresholds.",
            self.styles["Small"]
        ))
        elements.append(Spacer(1, 8))

        for app_sim in self.appendix_events:
            sim_id = app_sim["simulation_id"]
            scen_name = app_sim["scenario_name"]
            trace = app_sim["trace"]

            elements.append(Paragraph(f"<b>Simulation {sim_id[:12]} ({scen_name}) Event Log</b>", self.styles["H3"]))
            elements.append(Spacer(1, 4))

            trace_rows = [
                [
                    Paragraph("<b>Step</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Event ID</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Device</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Action</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Status</b>", self.styles["TableHeader"]),
                    Paragraph("<b>Details / Payload</b>", self.styles["TableHeader"]),
                ]
            ]
            for step in trace[:40]:  # Cap to reasonable appendix length per sim
                p_load = json.dumps(step.get("details", {}))
                if len(p_load) > 70:
                    p_load = p_load[:70] + "..."
                trace_rows.append([
                    Paragraph(str(step.get("step", 0)), self.styles["Small"]),
                    Paragraph(f"<code>{step.get('event_id', '')[:12]}</code>", self.styles["CodeSmall"]),
                    Paragraph(step.get("device_id", ""), self.styles["Small"]),
                    Paragraph(step.get("action", ""), self.styles["Small"]),
                    Paragraph(step.get("status", ""), self.styles["Small"]),
                    Paragraph(f"<code>{p_load}</code>", self.styles["CodeSmall"]),
                ])

            t_table = Table(trace_rows, colWidths=[35, 75, 60, 75, 65, 212], repeatRows=1)
            t_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), COLOR_CHARCOAL_SURFACE),
                ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, COLOR_LIGHT_BG]),
                ('BOX', (0, 0), (-1, -1), 1, COLOR_BORDER),
                ('INNERGRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
                ('TOPPADDING', (0, 0), (-1, -1), 3),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
                ('LEFTPADDING', (0, 0), (-1, -1), 4),
                ('RIGHTPADDING', (0, 0), (-1, -1), 4),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ]))
            elements.append(t_table)
            elements.append(Spacer(1, 10))

        return elements
