from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.repositories.repos import RuleRepository, ProjectRepository
from app.schemas.schemas import BusinessRuleCreate, BusinessRuleUpdate, BusinessRuleResponse, BusinessRuleListResponse

router = APIRouter(tags=["rules"])

@router.get("/api/projects/{project_id}/rules", response_model=BusinessRuleListResponse)
def list_rules(
    project_id: str,
    status: Optional[str] = Query(None, description="Filter by approval status: suggested, approved, rejected"),
    db: Session = Depends(get_db)
):
    project_repo = ProjectRepository(db)
    if not project_repo.get(project_id):
        raise HTTPException(status_code=404, detail={"code": "PROJECT_NOT_FOUND", "message": "Project not found."})
    
    rule_repo = RuleRepository(db)
    rules = rule_repo.list_by_project(project_id, status=status)
    return BusinessRuleListResponse(items=rules, total=len(rules))

@router.post("/api/projects/{project_id}/rules", response_model=BusinessRuleResponse, status_code=status.HTTP_201_CREATED)
def create_rule(
    project_id: str,
    data: BusinessRuleCreate,
    db: Session = Depends(get_db)
):
    project_repo = ProjectRepository(db)
    if not project_repo.get(project_id):
        raise HTTPException(status_code=404, detail={"code": "PROJECT_NOT_FOUND", "message": "Project not found."})
    
    rule_repo = RuleRepository(db)
    rule = rule_repo.create(project_id, data)
    return rule

@router.put("/api/rules/{rule_id}", response_model=BusinessRuleResponse)
def update_rule(
    rule_id: str,
    data: BusinessRuleUpdate,
    db: Session = Depends(get_db)
):
    rule_repo = RuleRepository(db)
    rule = rule_repo.get(rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail={"code": "RULE_NOT_FOUND", "message": "Rule not found."})
    
    updated = rule_repo.update(rule, data)
    return updated

@router.delete("/api/rules/{rule_id}", status_code=status.HTTP_200_OK)
def delete_rule(rule_id: str, db: Session = Depends(get_db)):
    rule_repo = RuleRepository(db)
    success = rule_repo.delete(rule_id)
    if not success:
        raise HTTPException(status_code=404, detail={"code": "RULE_NOT_FOUND", "message": "Rule not found."})
    return {"message": f"Rule {rule_id} deleted successfully."}
