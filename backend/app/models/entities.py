import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Text, Integer, Float, Boolean, DateTime, ForeignKey, JSON, Index
)
from sqlalchemy.orm import relationship
from app.database.session import Base

def generate_uuid() -> str:
    return str(uuid.uuid4())

def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class Project(Base):
    __tablename__ = "projects"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    status = Column(String(50), nullable=False, default="created")  # created, analyzed, error
    supported_languages = Column(JSON, nullable=False, default=list)  # ["python", "javascript", "typescript"]
    is_sample = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    # Relationships
    source_files = relationship("SourceFile", back_populates="project", cascade="all, delete-orphan")
    analysis_runs = relationship("AnalysisRun", back_populates="project", cascade="all, delete-orphan")
    rules = relationship("BusinessRule", back_populates="project", cascade="all, delete-orphan")
    scenarios = relationship("Scenario", back_populates="project", cascade="all, delete-orphan")
    reports = relationship("Report", back_populates="project", cascade="all, delete-orphan")
    benchmarks = relationship("Benchmark", back_populates="project", cascade="all, delete-orphan")


class SourceFile(Base):
    __tablename__ = "source_files"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    project_id = Column(String(36), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    relative_path = Column(String(500), nullable=False)
    language = Column(String(50), nullable=False)
    content_hash = Column(String(64), nullable=False)
    storage_path = Column(String(500), nullable=False)
    file_size = Column(Integer, nullable=False)
    analysis_status = Column(String(50), default="pending")  # pending, analyzed, failed
    created_at = Column(DateTime, default=utc_now)

    project = relationship("Project", back_populates="source_files")
    findings = relationship("AnalysisFinding", back_populates="source_file", cascade="all, delete-orphan")


class AnalysisRun(Base):
    __tablename__ = "analysis_runs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    project_id = Column(String(36), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(String(50), nullable=False, default="queued")  # queued, running, completed, failed
    summary = Column(Text, nullable=True)
    started_at = Column(DateTime, default=utc_now)
    completed_at = Column(DateTime, nullable=True)
    error_message = Column(Text, nullable=True)
    analyzer_version = Column(String(50), default="1.0.0")

    project = relationship("Project", back_populates="analysis_runs")
    findings = relationship("AnalysisFinding", back_populates="analysis_run", cascade="all, delete-orphan")


class AnalysisFinding(Base):
    __tablename__ = "analysis_findings"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    analysis_run_id = Column(String(36), ForeignKey("analysis_runs.id", ondelete="CASCADE"), nullable=False, index=True)
    source_file_id = Column(String(36), ForeignKey("source_files.id", ondelete="CASCADE"), nullable=True)
    finding_type = Column(String(100), nullable=False)  # state_mutation, sync_handler, model_definition, concurrency_risk
    description = Column(Text, nullable=False)
    start_line = Column(Integer, nullable=True)
    end_line = Column(Integer, nullable=True)
    evidence = Column(Text, nullable=True)
    detection_method = Column(String(50), default="parser")  # parser, heuristic, llm, user
    confidence = Column(Float, default=1.0)
    limitations = Column(JSON, default=list)

    analysis_run = relationship("AnalysisRun", back_populates="findings")
    source_file = relationship("SourceFile", back_populates="findings")


class BusinessRule(Base):
    __tablename__ = "business_rules"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    project_id = Column(String(36), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    rule_type = Column(String(50), nullable=False)  # numeric_minimum, numeric_maximum, non_negative, unique_identifier, required_field, allowed_transition, exactly_once, referential_integrity, custom_comparison
    rule_definition = Column(JSON, nullable=False)  # {"field": "stock", "minimum": 0, "entity": "Product"}
    evaluation_scope = Column(String(50), default="authoritative_state")  # intermediate_state, authoritative_state, after_commit, quiescence, final_convergence
    checkpoint = Column(String(50), default="after_commit")  # intermediate, commit, quiescence, convergence
    severity = Column(String(50), default="critical")  # critical, major, warning, info
    source_type = Column(String(50), default="heuristic")  # parser, heuristic, llm, user
    evidence = Column(Text, nullable=True)
    confidence = Column(Float, default=1.0)
    approval_status = Column(String(50), default="suggested")  # suggested, approved, rejected
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    project = relationship("Project", back_populates="rules")


class Scenario(Base):
    __tablename__ = "scenarios"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    project_id = Column(String(36), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    category = Column(String(100), default="conflict")  # conflict, ordering, idempotency, failure, custom
    initial_state = Column(JSON, nullable=False, default=dict)
    device_definitions = Column(JSON, nullable=False, default=list)
    event_definitions = Column(JSON, nullable=False, default=list)
    delivery_schedule = Column(JSON, nullable=False, default=list)
    configuration = Column(JSON, nullable=False, default=dict)
    selected_rule_ids = Column(JSON, default=list)
    schema_version = Column(String(50), default="1.0.0")
    created_at = Column(DateTime, default=utc_now)

    project = relationship("Project", back_populates="scenarios")
    simulations = relationship("SimulationRun", back_populates="scenario", cascade="all, delete-orphan")


class SimulationRun(Base):
    __tablename__ = "simulation_runs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    scenario_id = Column(String(36), ForeignKey("scenarios.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(String(50), nullable=False, default="pending")  # pending, running, completed, failed
    strategy_id = Column(String(100), nullable=False)  # naive_lww, unsafe_additive, validated_transactional, idempotent_wrapper
    engine_version = Column(String(50), default="1.0.0")
    strategy_version = Column(String(50), default="1.0.0")
    random_seed = Column(Integer, default=42)
    
    # Snapshots for exact deterministic replay
    initial_state_snapshot = Column(JSON, nullable=False, default=dict)
    device_snapshot = Column(JSON, nullable=False, default=list)
    event_snapshot = Column(JSON, nullable=False, default=list)
    delivery_schedule_snapshot = Column(JSON, nullable=False, default=list)
    rule_snapshot = Column(JSON, nullable=False, default=list)
    configuration_snapshot = Column(JSON, nullable=False, default=dict)

    # Outcomes
    final_state = Column(JSON, nullable=True)
    violations = Column(JSON, default=list)
    convergence_result = Column(String(100), nullable=True)  # converged_clean, converged_with_violations, non_converged, diverged
    replay_of_simulation_id = Column(String(36), ForeignKey("simulation_runs.id"), nullable=True)
    
    created_at = Column(DateTime, default=utc_now)
    completed_at = Column(DateTime, nullable=True)

    scenario = relationship("Scenario", back_populates="simulations")
    events = relationship("SimulationEvent", back_populates="simulation", cascade="all, delete-orphan")
    reports = relationship("Report", back_populates="simulation", cascade="all, delete-orphan")


class SimulationEvent(Base):
    __tablename__ = "simulation_events"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    simulation_id = Column(String(36), ForeignKey("simulation_runs.id", ondelete="CASCADE"), nullable=False, index=True)
    sequence_number = Column(Integer, nullable=False)
    event_id = Column(String(100), nullable=False, index=True)
    operation_id = Column(String(100), nullable=False, index=True)
    device_id = Column(String(100), nullable=False)
    event_type = Column(String(100), nullable=False)
    event_payload = Column(JSON, nullable=False)
    processing_status = Column(String(50), nullable=False)  # CREATED, LOCAL_PENDING, DELIVERED, RECEIVED, PROCESSING, ACCEPTED, REJECTED, APPLIED, RECONCILED
    created_at = Column(DateTime, default=utc_now)

    simulation = relationship("SimulationRun", back_populates="events")


class Report(Base):
    __tablename__ = "reports"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    project_id = Column(String(36), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    simulation_id = Column(String(36), ForeignKey("simulation_runs.id", ondelete="CASCADE"), nullable=False, index=True)
    report_data = Column(JSON, nullable=False)
    export_format = Column(String(20), default="json")
    created_at = Column(DateTime, default=utc_now)

    project = relationship("Project", back_populates="reports")
    simulation = relationship("SimulationRun", back_populates="reports")


class Benchmark(Base):
    __tablename__ = "benchmarks"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    project_id = Column(String(36), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    project_version = Column(String(100), nullable=True, default="v1.0.0")
    test_scenario_ids = Column(JSON, nullable=False, default=list)  # List of test case / scenario IDs
    participant_id = Column(String(100), nullable=True, default="developer")
    status = Column(String(50), nullable=False, default="draft")  # draft, in_progress, completed
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    project = relationship("Project", back_populates="benchmarks")
    runs = relationship("BenchmarkRun", back_populates="benchmark", cascade="all, delete-orphan")


class BenchmarkRun(Base):
    __tablename__ = "benchmark_runs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    benchmark_id = Column(String(36), ForeignKey("benchmarks.id", ondelete="CASCADE"), nullable=False, index=True)
    run_number = Column(Integer, nullable=False, default=1)
    repeat_identifier = Column(String(100), nullable=False, default="run-1")
    
    # Manual Workflow Measurements
    manual_mode = Column(String(50), default="timer")  # "timer" or "manual_entry"
    manual_stage_timings = Column(JSON, nullable=False, default=dict)  # {stage_name: seconds}
    manual_total_seconds = Column(Float, nullable=False, default=0.0)
    manual_notes = Column(Text, nullable=True)
    manual_errors_identified = Column(Integer, default=0)
    manual_errors_missed = Column(Integer, default=0)
    manual_root_cause_result = Column(String(255), nullable=True)
    manual_verification_result = Column(String(255), nullable=True)

    # SyncSentry Workflow Measurements (actual backend recorded timestamps)
    syncsentry_stage_timings = Column(JSON, nullable=False, default=dict)  # {stage_name: seconds}
    syncsentry_total_seconds = Column(Float, nullable=False, default=0.0)
    syncsentry_manual_action_seconds = Column(Float, default=0.0)
    syncsentry_findings_count = Column(Integer, default=0)
    syncsentry_verified_failures = Column(Integer, default=0)
    syncsentry_false_positives = Column(Integer, default=0)
    syncsentry_missed_failures = Column(Integer, default=0)
    syncsentry_reproductions_count = Column(Integer, default=0)
    syncsentry_replay_success_count = Column(Integer, default=0)

    # Detailed test case results
    test_results = Column(JSON, nullable=False, default=list)

    # Calculated metrics
    time_saved_seconds = Column(Float, nullable=True)
    time_saved_percentage = Column(Float, nullable=True)
    precision = Column(Float, nullable=True)
    recall = Column(Float, nullable=True)

    created_at = Column(DateTime, default=utc_now)
    completed_at = Column(DateTime, nullable=True)

    benchmark = relationship("Benchmark", back_populates="runs")
