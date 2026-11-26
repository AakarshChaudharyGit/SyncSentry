from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.entities import (
    Project, SourceFile, AnalysisRun, AnalysisFinding,
    BusinessRule, Scenario, SimulationRun, SimulationEvent, Report
)
from app.schemas.schemas import ProjectCreate, BusinessRuleCreate, BusinessRuleUpdate, ScenarioCreate

class ProjectRepository:
    def __init__(self, db: Session):
        self.db = db

    def get(self, project_id: str) -> Optional[Project]:
        return self.db.query(Project).filter(Project.id == project_id).first()

    def list(self, skip: int = 0, limit: int = 100) -> List[Project]:
        return self.db.query(Project).order_by(Project.created_at.desc()).offset(skip).limit(limit).all()

    def count(self) -> int:
        return self.db.query(func.count(Project.id)).scalar() or 0

    def create(self, data: ProjectCreate) -> Project:
        project = Project(
            name=data.name,
            description=data.description,
            is_sample=data.is_sample,
            supported_languages=data.supported_languages,
            status="created"
        )
        self.db.add(project)
        self.db.commit()
        self.db.refresh(project)
        return project

    def delete(self, project_id: str) -> bool:
        project = self.get(project_id)
        if not project:
            return False
        self.db.delete(project)
        self.db.commit()
        return True

    def get_with_counts(self, project: Project) -> dict:
        source_file_count = self.db.query(func.count(SourceFile.id)).filter(SourceFile.project_id == project.id).scalar() or 0
        rule_count = self.db.query(func.count(BusinessRule.id)).filter(BusinessRule.project_id == project.id).scalar() or 0
        scenario_count = self.db.query(func.count(Scenario.id)).filter(Scenario.project_id == project.id).scalar() or 0
        simulation_count = self.db.query(func.count(SimulationRun.id)).join(Scenario).filter(Scenario.project_id == project.id).scalar() or 0
        return {
            "id": project.id,
            "name": project.name,
            "description": project.description,
            "status": project.status,
            "supported_languages": project.supported_languages,
            "is_sample": project.is_sample,
            "source_file_count": source_file_count,
            "rule_count": rule_count,
            "scenario_count": scenario_count,
            "simulation_count": simulation_count,
            "created_at": project.created_at,
            "updated_at": project.updated_at
        }


class RuleRepository:
    def __init__(self, db: Session):
        self.db = db

    def get(self, rule_id: str) -> Optional[BusinessRule]:
        return self.db.query(BusinessRule).filter(BusinessRule.id == rule_id).first()

    def list_by_project(self, project_id: str, status: Optional[str] = None) -> List[BusinessRule]:
        query = self.db.query(BusinessRule).filter(BusinessRule.project_id == project_id)
        if status:
            query = query.filter(BusinessRule.approval_status == status)
        return query.order_by(BusinessRule.created_at.asc()).all()

    def create(self, project_id: str, data: BusinessRuleCreate) -> BusinessRule:
        rule = BusinessRule(
            project_id=project_id,
            name=data.name,
            description=data.description,
            rule_type=data.rule_type,
            rule_definition=data.rule_definition,
            evaluation_scope=data.evaluation_scope,
            checkpoint=data.checkpoint,
            severity=data.severity,
            source_type=data.source_type,
            evidence=data.evidence,
            confidence=data.confidence,
            approval_status=data.approval_status
        )
        self.db.add(rule)
        self.db.commit()
        self.db.refresh(rule)
        return rule

    def update(self, rule: BusinessRule, data: BusinessRuleUpdate) -> BusinessRule:
        update_data = data.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(rule, field, value)
        self.db.commit()
        self.db.refresh(rule)
        return rule

    def delete(self, rule_id: str) -> bool:
        rule = self.get(rule_id)
        if not rule:
            return False
        self.db.delete(rule)
        self.db.commit()
        return True


class ScenarioRepository:
    def __init__(self, db: Session):
        self.db = db

    def get(self, scenario_id: str) -> Optional[Scenario]:
        return self.db.query(Scenario).filter(Scenario.id == scenario_id).first()

    def list_by_project(self, project_id: str) -> List[Scenario]:
        return self.db.query(Scenario).filter(Scenario.project_id == project_id).order_by(Scenario.created_at.desc()).all()

    def create(self, project_id: str, data: ScenarioCreate) -> Scenario:
        scenario = Scenario(
            project_id=project_id,
            name=data.name,
            description=data.description,
            category=data.category,
            initial_state=data.initial_state,
            device_definitions=data.device_definitions,
            event_definitions=data.event_definitions,
            delivery_schedule=data.delivery_schedule,
            configuration=data.configuration,
            selected_rule_ids=data.selected_rule_ids
        )
        self.db.add(scenario)
        self.db.commit()
        self.db.refresh(scenario)
        return scenario


class SimulationRepository:
    def __init__(self, db: Session):
        self.db = db

    def get(self, simulation_id: str) -> Optional[SimulationRun]:
        return self.db.query(SimulationRun).filter(SimulationRun.id == simulation_id).first()

    def list_by_scenario(self, scenario_id: str) -> List[SimulationRun]:
        return self.db.query(SimulationRun).filter(SimulationRun.scenario_id == scenario_id).order_by(SimulationRun.created_at.desc()).all()

    def get_events(self, simulation_id: str) -> List[SimulationEvent]:
        return self.db.query(SimulationEvent).filter(SimulationEvent.simulation_id == simulation_id).order_by(SimulationEvent.sequence_number.asc()).all()


class ReportRepository:
    def __init__(self, db: Session):
        self.db = db

    def get(self, report_id: str) -> Optional[Report]:
        return self.db.query(Report).filter(Report.id == report_id).first()

    def list_by_project(self, project_id: str) -> List[Report]:
        return self.db.query(Report).filter(Report.project_id == project_id).order_by(Report.created_at.desc()).all()
