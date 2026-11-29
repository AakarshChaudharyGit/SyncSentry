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
    rule_name: Optional[str] = None
    severity: str
    violation_type: str
    title: Optional[str] = None
    category: Optional[str] = "invariant_violation"
    affected_entity: Optional[str] = None
    affected_record: Optional[str] = None
    relevant_event_ids: List[str] = []
    device_ids: List[str] = []
    expected_condition: Optional[str] = None
    actual_result: Optional[str] = None
    step_number: Optional[int] = None
    explanation: str
    source_file: Optional[str] = None
    line_number: Optional[int] = None
    code_evidence: Optional[str] = None
    event_sequence: List[Dict[str, Any]] = []
    suggested_steps: List[str] = []
    replay_available: bool = True
    verified_invariant_violation: bool = True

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


# Benchmark Lab Schemas
class BenchmarkCreate(BaseModel):
    name: str
    description: Optional[str] = None
    project_version: Optional[str] = "v1.0.0"
    test_scenario_ids: List[str] = []
    participant_id: Optional[str] = "developer"

class BenchmarkRunCreate(BaseModel):
    repeat_identifier: Optional[str] = "run-1"
    manual_mode: Optional[str] = "timer"  # "timer" or "manual_entry"
    manual_stage_timings: Dict[str, float] = {}
    manual_total_seconds: float = 0.0
    manual_notes: Optional[str] = None
    manual_errors_identified: Optional[int] = 0
    manual_errors_missed: Optional[int] = 0
    manual_root_cause_result: Optional[str] = None
    manual_verification_result: Optional[str] = None
    syncsentry_manual_action_seconds: Optional[float] = 0.0
    execute_syncsentry_suite: Optional[bool] = True

class BenchmarkRunResponse(BaseModel):
    id: str
    benchmark_id: str
    run_number: int
    repeat_identifier: str
    manual_mode: str
    manual_stage_timings: Dict[str, float]
    manual_total_seconds: float
    manual_notes: Optional[str] = None
    manual_errors_identified: int
    manual_errors_missed: int
    manual_root_cause_result: Optional[str] = None
    manual_verification_result: Optional[str] = None
    syncsentry_stage_timings: Dict[str, float]
    syncsentry_total_seconds: float
    syncsentry_manual_action_seconds: float
    syncsentry_findings_count: int
    syncsentry_verified_failures: int
    syncsentry_false_positives: int
    syncsentry_missed_failures: int
    syncsentry_reproductions_count: int
    syncsentry_replay_success_count: int
    test_results: List[Dict[str, Any]]
    time_saved_seconds: Optional[float] = None
    time_saved_percentage: Optional[float] = None
    precision: Optional[float] = None
    recall: Optional[float] = None
    created_at: datetime
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class BenchmarkResponse(BaseModel):
    id: str
    project_id: str
    name: str
    description: Optional[str] = None
    project_version: Optional[str] = None
    test_scenario_ids: List[str]
    participant_id: Optional[str] = None
    status: str
    created_at: datetime
    updated_at: datetime
    runs: List[BenchmarkRunResponse] = []

    class Config:
        from_attributes = True

class BenchmarkListResponse(BaseModel):
    items: List[BenchmarkResponse]
    total: int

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
