from typing import Optional, Literal
from fastapi import APIRouter, Depends, HTTPException, Query, Response, Body, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.entities import Report, Project
from app.schemas.schemas import ReportResponse, ReportListResponse
from app.reports.data_collector import ProjectReportDataCollector
from app.reports.pdf_builder import ProjectReportPdfBuilder

router = APIRouter(tags=["reports"])


class PdfReportRequest(BaseModel):
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    include_simulations: bool = True
    include_findings: bool = True
    include_replays: bool = True
    include_benchmarks: bool = True
    include_accuracy: bool = True
    filename: Optional[str] = "SyncSentry_Project_Report.pdf"


@router.get("/api/projects/{project_id}/reports", response_model=ReportListResponse)
def list_reports(project_id: str, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "PROJECT_NOT_FOUND", "message": f"Project '{project_id}' not found."}
        )
    reports = db.query(Report).filter(Report.project_id == project_id).order_by(Report.created_at.desc()).all()
    return ReportListResponse(items=reports, total=len(reports))


@router.get("/api/projects/{project_id}/reports/pdf-preview")
def preview_project_pdf_report(
    project_id: str,
    start_date: Optional[str] = Query(None, description="Start date filter (YYYY-MM-DD or ISO)"),
    end_date: Optional[str] = Query(None, description="End date filter (YYYY-MM-DD or ISO)"),
    include_simulations: bool = Query(True),
    include_findings: bool = Query(True),
    include_replays: bool = Query(True),
    include_benchmarks: bool = Query(True),
    include_accuracy: bool = Query(True),
    db: Session = Depends(get_db)
):
    """
    Returns pre-generation preview information for the Complete Project PDF Report,
    including exact entity counts, filtered period, and verification summary.
    Enforces project scoping and isolation.
    """
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "PROJECT_NOT_FOUND", "message": f"Project '{project_id}' not found."}
        )

    collector = ProjectReportDataCollector(
        db=db,
        project_id=project_id,
        start_date=start_date,
        end_date=end_date,
        include_simulations=include_simulations,
        include_findings=include_findings,
        include_replays=include_replays,
        include_benchmarks=include_benchmarks,
        include_accuracy=include_accuracy,
    )
    data = collector.collect_all_data()

    return {
        "project": data["project"],
        "metadata": data["report_metadata"],
        "overview_counts": data["overview_counts"],
        "final_summary": data["final_summary"],
        "has_accuracy_data": data["accuracy_evaluation"] is not None,
        "has_benchmark_data": data["benchmark_measurements"] is not None,
    }


@router.post("/api/projects/{project_id}/reports/generate-pdf")
def generate_project_pdf_report(
    project_id: str,
    req: Optional[PdfReportRequest] = Body(default=None),
    db: Session = Depends(get_db)
):
    """
    Generates and downloads ONE comprehensive multi-page PDF containing all errors,
    analysis findings, simulations, replay records, accuracy evaluation, and benchmarks
    for the selected project and date range.
    Enforces project data isolation and returns a binary PDF response.
    """
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "PROJECT_NOT_FOUND", "message": f"Project '{project_id}' not found."}
        )

    options = req or PdfReportRequest()

    collector = ProjectReportDataCollector(
        db=db,
        project_id=project_id,
        start_date=options.start_date,
        end_date=options.end_date,
        include_simulations=options.include_simulations,
        include_findings=options.include_findings,
        include_replays=options.include_replays,
        include_benchmarks=options.include_benchmarks,
        include_accuracy=options.include_accuracy,
    )
    report_data = collector.collect_all_data()

    builder = ProjectReportPdfBuilder(report_data)
    pdf_buffer = builder.build_pdf()
    pdf_bytes = pdf_buffer.getvalue()

    safe_name = "".join(c if c.isalnum() or c in ("-", "_") else "_" for c in project.name).strip("_") or "Project"
    report_id = report_data["report_metadata"]["report_id"]
    filename = (options.filename if options and options.filename else None) or "SyncSentry_Project_Report.pdf"
    if not filename.endswith(".pdf"):
        filename += ".pdf"

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Type": "application/pdf",
            "Content-Disposition": f'attachment; filename="{filename}"',
            "X-Report-ID": report_id,
            "Access-Control-Expose-Headers": "Content-Disposition, Content-Type, X-Report-ID"
        }
    )


@router.get("/api/projects/{project_id}/reports/generate-pdf")
def export_project_pdf_report_get(
    project_id: str,
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    include_simulations: bool = Query(True),
    include_findings: bool = Query(True),
    include_replays: bool = Query(True),
    include_benchmarks: bool = Query(True),
    include_accuracy: bool = Query(True),
    filename: Optional[str] = Query("SyncSentry_Project_Report.pdf"),
    db: Session = Depends(get_db)
):
    """
    GET variant to support direct browser link downloading of the PDF report.
    """
    req = PdfReportRequest(
        start_date=start_date,
        end_date=end_date,
        include_simulations=include_simulations,
        include_findings=include_findings,
        include_replays=include_replays,
        include_benchmarks=include_benchmarks,
        include_accuracy=include_accuracy,
        filename=filename,
    )
    return generate_project_pdf_report(project_id, req=req, db=db)


@router.get("/api/reports/{report_id}", response_model=ReportResponse)
def get_report(report_id: str, db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "REPORT_NOT_FOUND", "message": "Report not found."}
        )
    return report


@router.get("/api/reports/{report_id}/export")
def export_report(report_id: str, format: Literal["json"] = "json", db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "REPORT_NOT_FOUND", "message": "Report not found."}
        )

    return JSONResponse(
        content=report.report_data,
        headers={"Content-Disposition": f"attachment; filename=syncsentry_report_{report_id[:8]}.json"}
    )
