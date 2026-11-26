from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database.session import get_db
from app.models.entities import Project, AnalysisRun, SimulationRun
from app.schemas.schemas import DashboardStatsResponse

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])

@router.get("/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(db: Session = Depends(get_db)):
    total_projects = db.query(func.count(Project.id)).scalar() or 0
    analyzed_projects = db.query(func.count(Project.id)).filter(Project.status == "analyzed").scalar() or 0
    
    total_simulations = db.query(func.count(SimulationRun.id)).scalar() or 0
    
    # Violations count and passed/failed simulations
    simulations = db.query(SimulationRun).all()
    passed = 0
    failed = 0
    confirmed_violations = 0
    
    for sim in simulations:
        violations = sim.violations or []
        if len(violations) > 0 or sim.convergence_result in ["diverged", "non_converged", "converged_with_violations"]:
            failed += 1
            confirmed_violations += len(violations)
        else:
            passed += 1
            
    recent_projects = db.query(Project).order_by(Project.created_at.desc()).limit(5).all()
    recent_activity = []
    for p in recent_projects:
        recent_activity.append({
            "type": "project_created",
            "title": f"Project '{p.name}' created",
            "timestamp": p.created_at.isoformat() if p.created_at else None,
            "project_id": p.id
        })
        
    return DashboardStatsResponse(
        total_projects=total_projects,
        analyzed_projects=analyzed_projects,
        total_simulations=total_simulations,
        passed_simulations=passed,
        failed_simulations=failed,
        confirmed_violations=confirmed_violations,
        recent_activity=recent_activity
    )
