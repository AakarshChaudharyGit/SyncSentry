from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.entities import Report, Project
from app.schemas.schemas import ReportResponse, ReportListResponse

router = APIRouter(tags=["reports"])

@router.get("/api/projects/{project_id}/reports", response_model=ReportListResponse)
def list_reports(project_id: str, db: Session = Depends(get_db)):
    reports = db.query(Report).filter(Report.project_id == project_id).order_by(Report.created_at.desc()).all()
    return ReportListResponse(items=reports, total=len(reports))

@router.get("/api/reports/{report_id}", response_model=ReportResponse)
def get_report(report_id: str, db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail={"code": "REPORT_NOT_FOUND", "message": "Report not found."})
    return report

from typing import Literal

@router.get("/api/reports/{report_id}/export")
def export_report(report_id: str, format: Literal["json"] = "json", db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail={"code": "REPORT_NOT_FOUND", "message": "Report not found."})

    return JSONResponse(
        content=report.report_data,
        headers={"Content-Disposition": f"attachment; filename=syncsentry_report_{report_id[:8]}.json"}
    )
