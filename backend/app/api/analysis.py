from datetime import datetime, timezone
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.entities import Project, SourceFile, AnalysisRun, AnalysisFinding, BusinessRule
from app.analysis.analyzer import CodeAnalyzer
from app.schemas.schemas import AnalysisRunResponse

router = APIRouter(tags=["analysis"])

@router.post("/api/projects/{project_id}/analysis-runs", response_model=AnalysisRunResponse, status_code=status.HTTP_202_ACCEPTED)
def trigger_analysis(project_id: str, scope: str = "all", db: Session = Depends(get_db)):
    """
    Triggers static code analysis across source files.
    Supports clear analysis scope:
    - 'all': full project analysis
    - 'src': application source code only (excludes docs, evaluation scripts, and raw scenarios)
    - 'fixtures': isolated test fixture applications
    - 'faulty': faulty implementation fixtures only
    - 'clean': clean control fixtures only
    """
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail={"code": "PROJECT_NOT_FOUND", "message": "Project not found."})

    query = db.query(SourceFile).filter(SourceFile.project_id == project_id)
    all_files = query.all()

    # Scope filtering
    scope_lower = scope.lower().strip()
    norm_path = lambda p: p.replace("\\", "/")

    if scope_lower.startswith("fixture:"):
        fixture_target = scope_lower.split(":", 1)[1]
        source_files = [
            sf for sf in all_files
            if f"fixtures/{fixture_target}" in norm_path(sf.relative_path).lower()
            and sf.relative_path.endswith((".py", ".js", ".ts"))
        ]
    elif scope_lower in ["b01", "b02", "b03", "b04", "b05", "c01", "c02", "c03", "c04", "c05"]:
        source_files = [
            sf for sf in all_files
            if f"/{scope_lower}_" in norm_path(sf.relative_path).lower()
            and sf.relative_path.endswith((".py", ".js", ".ts"))
        ]
    elif scope_lower == "src":
        source_files = [
            sf for sf in all_files
            if ("/src/" in norm_path(sf.relative_path) or norm_path(sf.relative_path).startswith("src/"))
            and sf.relative_path.endswith((".py", ".js", ".ts"))
        ]
    elif scope_lower == "faulty":
        source_files = [
            sf for sf in all_files
            if any(k in norm_path(sf.relative_path).lower() for k in ["/faulty", "/b01_", "/b02_", "/b03_", "/b04_", "/b05_"])
            and sf.relative_path.endswith((".py", ".js", ".ts"))
        ]
    elif scope_lower == "clean":
        source_files = [
            sf for sf in all_files
            if any(k in norm_path(sf.relative_path).lower() for k in ["/clean", "/c01_", "/c02_", "/c03_", "/c04_", "/c05_"])
            and sf.relative_path.endswith((".py", ".js", ".ts"))
        ]
    elif scope_lower == "fixtures":
        source_files = [
            sf for sf in all_files
            if "fixtures" in norm_path(sf.relative_path).lower()
            and sf.relative_path.endswith((".py", ".js", ".ts"))
        ]
    else:
        # 'all': full project analysis, excluding documentation, test runners, and evaluation scripts
        source_files = [
            sf for sf in all_files
            if sf.relative_path.endswith((".py", ".js", ".ts"))
            and not any(x in norm_path(sf.relative_path).lower() for x in ["/docs/", "/evaluation/", "/tests/", ".md", ".json", ".csv"])
        ]

    # Create AnalysisRun
    run = AnalysisRun(
        project_id=project_id,
        status="running",
        started_at=datetime.now(timezone.utc),
        analyzer_version="1.0.0"
    )
    db.add(run)
    db.flush()

    total_findings = 0
    rule_candidates = []

    # If it's the sample project and no files were uploaded yet, generate sample findings
    if project.is_sample and len(source_files) == 0:
        finding = AnalysisFinding(
            analysis_run_id=run.id,
            finding_type="state_mutation",
            description="Function 'process_sale' mutates product stock without distributed locking.",
            start_line=12,
            end_line=24,
            evidence="def process_sale(laptop_id, quantity): stock -= quantity",
            detection_method="heuristic",
            confidence=0.95,
            limitations=[]
        )
        db.add(finding)
        total_findings += 1
        rule_candidates.append({
            "name": "Non-negative inventory",
            "description": "Available stock must not drop below zero.",
            "rule_type": "non_negative",
            "rule_definition": {"field": "stock", "minimum": 0, "entity": "Product"},
            "evidence": "process_sale() deducts inventory based on offline request"
        })
    else:
        for sf in source_files:
            file_findings = CodeAnalyzer.analyze_file(Path(sf.storage_path), sf.relative_path, sf.language)
            for f in file_findings:
                total_findings += 1
                db_finding = AnalysisFinding(
                    analysis_run_id=run.id,
                    source_file_id=sf.id,
                    finding_type=f["finding_type"],
                    description=f["description"],
                    start_line=f["start_line"],
                    end_line=f["end_line"],
                    evidence=f["evidence"],
                    detection_method=f["detection_method"],
                    confidence=f["confidence"],
                    limitations=f.get("limitations", [])
                )
                db.add(db_finding)
                if "stock" in f["description"].lower() or "inventory" in f["description"].lower():
                    rule_candidates.append({
                        "name": "Non-negative stock",
                        "description": "Stock must not drop below zero.",
                        "rule_type": "non_negative",
                        "rule_definition": {"field": "stock", "minimum": 0, "entity": "Product"},
                        "evidence": f["evidence"]
                    })
            sf.analysis_status = "analyzed"

    # Suggest discovered rules if not already present
    for rc in rule_candidates:
        existing = db.query(BusinessRule).filter(
            BusinessRule.project_id == project_id,
            BusinessRule.name == rc["name"]
        ).first()
        if not existing:
            new_rule = BusinessRule(
                project_id=project_id,
                name=rc["name"],
                description=rc["description"],
                rule_type=rc["rule_type"],
                rule_definition=rc["rule_definition"],
                evaluation_scope="authoritative_state",
                checkpoint="after_commit",
                severity="critical",
                source_type="heuristic",
                evidence=rc["evidence"],
                confidence=0.90,
                approval_status="suggested"
            )
            db.add(new_rule)

    run.status = "completed"
    run.completed_at = datetime.now(timezone.utc)
    run.summary = f"Analyzed {len(source_files)} files. Discovered {total_findings} findings and {len(rule_candidates)} invariant candidates."
    project.status = "analyzed"
    db.commit()
    db.refresh(run)

    return run

from app.ai.provider import get_ai_provider, AISuggestionsResponse

@router.post("/api/projects/{project_id}/ai-suggest-rules", response_model=AISuggestionsResponse)
def ai_suggest_rules(project_id: str, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail={"code": "PROJECT_NOT_FOUND", "message": "Project not found."})

    # Gather context
    source_files = db.query(SourceFile).filter(SourceFile.project_id == project_id).all()
    latest_run = db.query(AnalysisRun).filter(AnalysisRun.project_id == project_id).order_by(AnalysisRun.started_at.desc()).first()
    findings_list = [f.description for f in (latest_run.findings if latest_run else [])]

    context = {
        "project_name": project.name,
        "files": [sf.relative_path for sf in source_files],
        "findings": findings_list
    }

    ai_provider = get_ai_provider()
    response = ai_provider.suggest_rules(context)
    return response

@router.get("/api/analysis-runs/{analysis_id}", response_model=AnalysisRunResponse)
def get_analysis_run(analysis_id: str, db: Session = Depends(get_db)):
    run = db.query(AnalysisRun).filter(AnalysisRun.id == analysis_id).first()
    if not run:
        raise HTTPException(status_code=404, detail={"code": "ANALYSIS_RUN_NOT_FOUND", "message": "Analysis run not found."})
    return run
