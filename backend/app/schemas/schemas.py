from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


# Health
class HealthResponse(BaseModel):
    status: str = "healthy"
    version: str = "3.1.0"
    database: str = "connected"
    timestamp: datetime


# Project
class ProjectCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    is_sample: bool = False
    supported_languages: List[str] = ["python"]

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None

class SourceFileSummary(BaseModel):
    id: str
    relative_path: str
    language: str
    file_size: int
    content_hash: str
    analysis_status: str

    class Config:
        from_attributes = True

class ProjectResponse(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    status: str
    supported_languages: List[str]
    is_sample: bool
    source_file_count: int = 0
    rule_count: int = 0
    scenario_count: int = 0
    simulation_count: int = 0
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class ProjectDetailResponse(ProjectResponse):
    source_files: List[SourceFileSummary] = []

class ProjectListResponse(BaseModel):
    items: List[ProjectResponse]
    total: int


# Upload
class FileUploadResult(BaseModel):
    id: str
    relative_path: str
    language: str
    file_size: int
    content_hash: str

class UploadResponse(BaseModel):
    project_id: str
    files_extracted: int
    files: List[FileUploadResult]


# Analysis
class AnalysisFindingResponse(BaseModel):
    id: str
    finding_type: str
    description: str
    source_file_id: Optional[str] = None
    start_line: Optional[int] = None
    end_line: Optional[int] = None
    evidence: Optional[str] = None
    detection_method: str
    confidence: float
    limitations: List[str] = []

    class Config:
        from_attributes = True

class AnalysisRunResponse(BaseModel):
    id: str
    project_id: str
    status: str
    summary: Optional[str] = None
    started_at: datetime
    completed_at: Optional[datetime] = None
    error_message: Optional[str] = None
    analyzer_version: str
    findings: List[AnalysisFindingResponse] = []

    class Config:
        from_attributes = True


# Business Rules
class BusinessRuleCreate(BaseModel):
    name: str
    description: str
    rule_type: str
    rule_definition: Dict[str, Any]
    evaluation_scope: str = "authoritative_state"
    checkpoint: str = "after_commit"
    severity: str = "critical"
    source_type: str = "user"
    evidence: Optional[str] = None
    confidence: float = 1.0
    approval_status: str = "suggested"

class BusinessRuleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    rule_definition: Optional[Dict[str, Any]] = None
    evaluation_scope: Optional[str] = None
    checkpoint: Optional[str] = None
    severity: Optional[str] = None
    approval_status: Optional[str] = None

class BusinessRuleResponse(BaseModel):
    id: str
    project_id: str
    name: str
    description: str
    rule_type: str
    rule_definition: Dict[str, Any]
    evaluation_scope: str
    checkpoint: str
    severity: str
    source_type: str
    evidence: Optional[str] = None
    confidence: float
    approval_status: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class BusinessRuleListResponse(BaseModel):
    items: List[BusinessRuleResponse]
    total: int


# Scenarios
class ScenarioCreate(BaseModel):
    name: str
    description: Optional[str] = None
    category: str = "conflict"
    initial_state: Dict[str, Any]
    device_definitions: List[Dict[str, Any]]
    event_definitions: List[Dict[str, Any]]
    delivery_schedule: List[Dict[str, Any]]
    configuration: Dict[str, Any] = {}
    selected_rule_ids: List[str] = []

class ScenarioResponse(BaseModel):
    id: str
    project_id: str
    name: str
    description: Optional[str] = None
    category: str
    initial_state: Dict[str, Any]
    device_definitions: List[Dict[str, Any]]
    event_definitions: List[Dict[str, Any]]
    delivery_schedule: List[Dict[str, Any]]
    configuration: Dict[str, Any]
    selected_rule_ids: List[str]
    schema_version: str
    created_at: datetime

    class Config:
        from_attributes = True

class ScenarioListResponse(BaseModel):
    items: List[ScenarioResponse]
    total: int

class ScenarioGenerateRequest(BaseModel):
    template: str
    parameters: Dict[str, Any] = {}


# Simulation
class SimulationRunCreate(BaseModel):
    strategy_id: str  # "naive_lww", "unsafe_additive", "validated_transactional", "idempotent_wrapper"
    random_seed: Optional[int] = 42

class SimulationViolation(BaseModel):
    rule_id: str
    severity: str
    violation_type: str
    affected_entity: Optional[str] = None
    affected_record: Optional[str] = None
    expected_condition: Optional[str] = None
    actual_result: Optional[str] = None
    step_number: Optional[int] = None
    explanation: str

class SimulationEventResponse(BaseModel):
    sequence_number: int
    event_id: str
    operation_id: str
    device_id: str
    event_type: str
    event_payload: Dict[str, Any]
    processing_status: str
    created_at: datetime

    class Config:
        from_attributes = True

class SimulationRunResponse(BaseModel):
    id: str
    scenario_id: str
    status: str
    strategy_id: str
    engine_version: str
    strategy_version: str
    random_seed: int
    initial_state_snapshot: Dict[str, Any]
    final_state: Optional[Dict[str, Any]] = None
    violations: List[Dict[str, Any]] = []
    convergence_result: Optional[str] = None
    replay_of_simulation_id: Optional[str] = None
    created_at: datetime
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class SimulationTraceStep(BaseModel):
    step: int
    logical_time: int
    event_id: str
    operation_id: str
    device_id: str
    action: str
    status: str
    details: Dict[str, Any] = {}
    previous_state: Optional[Dict[str, Any]] = None
    resulting_state: Optional[Dict[str, Any]] = None
    explanation: Optional[str] = None

class SimulationTraceResponse(BaseModel):
    simulation_id: str
    trace: List[SimulationTraceStep]

class ReplayRequest(BaseModel):
    strategy_id: Optional[str] = None  # If omitted, uses original strategy

class CompareRequest(BaseModel):
    compare_with_simulation_id: str

class CompareResponse(BaseModel):
    simulation_a: SimulationRunResponse
    simulation_b: SimulationRunResponse
    differences: Dict[str, Any]


# Reports
class ReportResponse(BaseModel):
    id: str
    project_id: str
    simulation_id: str
    report_data: Dict[str, Any]
    export_format: str
    created_at: datetime

    class Config:
        from_attributes = True

class ReportListResponse(BaseModel):
    items: List[ReportResponse]
    total: int


# Dashboard
class DashboardStatsResponse(BaseModel):
    total_projects: int
    analyzed_projects: int
    total_simulations: int
    passed_simulations: int
    failed_simulations: int
    confirmed_violations: int
    recent_activity: List[Dict[str, Any]] = []
