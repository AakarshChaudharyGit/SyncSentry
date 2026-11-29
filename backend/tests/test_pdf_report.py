"""
Comprehensive Automated Tests for SyncSentry Complete Project PDF Report Generator
Covers all 16 specified test cases:
1. Project with no findings
2. Project with multiple findings
3. Project with one simulation
4. Project with many simulations
5. Project containing passed and failed simulations
6. Project containing blocked events
7. Project with replay records
8. Project with accuracy evaluation data
9. Project without accuracy data
10. Project without benchmark data
11. Large report with many simulation traces
12. Date range filtering
13. Project isolation and authorization
14. PDF download
15. PDF text and pagination
16. Empty and missing optional fields
"""

import io
import pytest
from datetime import datetime, timezone, timedelta
import pymupdf as fitz
from fastapi.testclient import TestClient

from app.main import app
from app.database.session import SessionLocal, Base, engine
from app.models.entities import (
    Project, SourceFile, AnalysisRun, AnalysisFinding,
    BusinessRule, Scenario, SimulationRun, SimulationEvent,
    Benchmark, BenchmarkRun
)
from app.reports.data_collector import ProjectReportDataCollector
from app.reports.pdf_builder import ProjectReportPdfBuilder


@pytest.fixture(scope="function")
def db():
    connection = engine.connect()
    transaction = connection.begin()
    session = SessionLocal(bind=connection)
    try:
        yield session
    finally:
        session.close()
        transaction.rollback()
        connection.close()


@pytest.fixture(scope="function")
def client():
    return TestClient(app)


def create_test_project(db, name="Test Project", is_sample=False, desc=None):
    proj = Project(
        name=name,
        description=desc,
        status="analyzed",
        supported_languages=["python", "typescript"],
        is_sample=is_sample,
        created_at=datetime(2026, 11, 20, 10, 0, 0, tzinfo=timezone.utc),
        updated_at=datetime(2026, 11, 28, 12, 0, 0, tzinfo=timezone.utc)
    )
    db.add(proj)
    db.flush()
    return proj


def test_1_project_with_no_findings(db):
    """Test 1: Project with no findings produces a clean report without errors."""
    proj = create_test_project(db, name="Clean Empty Project")
    collector = ProjectReportDataCollector(db, proj.id)
    data = collector.collect_all_data()

    assert data["project"]["name"] == "Clean Empty Project"
    assert len(data["findings_register"]) == 0
    assert data["overview_counts"]["total_findings"] == 0

    builder = ProjectReportPdfBuilder(data)
    pdf_buf = builder.build_pdf()
    assert len(pdf_buf.getvalue()) > 1000

    doc = fitz.open(stream=pdf_buf.getvalue(), filetype="pdf")
    assert len(doc) >= 2
    full_text = " ".join(page.get_text() for page in doc)
    assert "Clean Empty Project" in full_text
    assert "No findings or errors recorded" in full_text


def test_2_project_with_multiple_findings(db):
    """Test 2: Project with multiple static findings & invariant candidates."""
    proj = create_test_project(db, name="Findings Heavy Project")
    sf = SourceFile(
        project_id=proj.id,
        relative_path="src/inventory/stock.py",
        language="python",
        content_hash="abc123hash",
        storage_path="/tmp/stock.py",
        file_size=1024,
        analysis_status="analyzed"
    )
    db.add(sf)
    db.flush()

    run = AnalysisRun(project_id=proj.id, status="completed", summary="Analysis complete")
    db.add(run)
    db.flush()

    f1 = AnalysisFinding(
        analysis_run_id=run.id,
        source_file_id=sf.id,
        finding_type="concurrency_risk",
        description="Unprotected read-modify-write on local inventory cache.",
        start_line=45,
        end_line=52,
        evidence="stock -= qty",
        confidence=0.95
    )
    f2 = AnalysisFinding(
        analysis_run_id=run.id,
        source_file_id=sf.id,
        finding_type="state_mutation",
        description="Direct mutation in offline sync queue handler.",
        start_line=110,
        end_line=115,
        evidence="queue.append(evt)",
        confidence=0.90
    )
    db.add_all([f1, f2])

    rule = BusinessRule(
        project_id=proj.id,
        name="Stock Non-Negative Invariant",
        description="Product stock must never fall below zero.",
        rule_type="numeric_minimum",
        rule_definition={"field": "stock", "minimum": 0},
        severity="critical",
        approval_status="approved"
    )
    db.add(rule)
    db.commit()

    collector = ProjectReportDataCollector(db, proj.id)
    data = collector.collect_all_data()

    assert len(data["findings_register"]) >= 3
    builder = ProjectReportPdfBuilder(data)
    pdf_buf = builder.build_pdf()
    doc = fitz.open(stream=pdf_buf.getvalue(), filetype="pdf")
    full_text = " ".join(page.get_text() for page in doc)
    assert "Unprotected read-modify-write" in full_text
    assert "Stock Non-Negative" in full_text
    assert "stock" in full_text
    assert "src/inventory" in full_text


def test_3_project_with_one_simulation(db):
    """Test 3: Project with one simulation run."""
    proj = create_test_project(db, name="Single Sim Project")
    scen = Scenario(
        project_id=proj.id,
        name="Single Device Sync Scenario",
        initial_state={"stock": 10},
        device_definitions=[{"id": "device_1"}],
        event_definitions=[{"event_id": "e1", "operation_id": "op1"}]
    )
    db.add(scen)
    db.flush()

    sim = SimulationRun(
        scenario_id=scen.id,
        status="completed",
        strategy_id="naive_lww",
        initial_state_snapshot={"stock": 10},
        final_state={"stock": 7},
        violations=[],
        convergence_result="converged_clean"
    )
    db.add(sim)
    db.flush()

    collector = ProjectReportDataCollector(db, proj.id)
    data = collector.collect_all_data()
    assert len(data["simulations"]) == 1
    assert data["simulations"][0]["execution_status"] == "PASSED"

    builder = ProjectReportPdfBuilder(data)
    pdf_buf = builder.build_pdf()
    doc = fitz.open(stream=pdf_buf.getvalue(), filetype="pdf")
    full_text = " ".join(page.get_text() for page in doc)
    assert "Single Device Sync Scenario" in full_text
    assert "PASSED" in full_text


def test_4_project_with_many_simulations(db):
    """Test 4: Project with many simulations across scenarios."""
    proj = create_test_project(db, name="Multi Sim Project")
    scen = Scenario(
        project_id=proj.id,
        name="Concurrent Multi-Strategy Scenario",
        initial_state={"counter": 0}
    )
    db.add(scen)
    db.flush()

    for i in range(8):
        sim = SimulationRun(
            scenario_id=scen.id,
            status="completed",
            strategy_id="naive_lww" if i % 2 == 0 else "validated_transactional",
            initial_state_snapshot={"counter": 0},
            final_state={"counter": i},
            violations=[],
            convergence_result="converged_clean"
        )
        db.add(sim)
    db.commit()

    collector = ProjectReportDataCollector(db, proj.id)
    data = collector.collect_all_data()
    assert len(data["simulations"]) == 8

    builder = ProjectReportPdfBuilder(data)
    pdf_buf = builder.build_pdf()
    doc = fitz.open(stream=pdf_buf.getvalue(), filetype="pdf")
    assert len(doc) >= 4


def test_5_project_containing_passed_and_failed_simulations(db):
    """Test 5: Project containing both passed and failed simulations with violation records."""
    proj = create_test_project(db, name="Passed and Failed Project")
    scen = Scenario(project_id=proj.id, name="Conflict Testing Scenario")
    db.add(scen)
    db.flush()

    sim_pass = SimulationRun(
        scenario_id=scen.id,
        status="completed",
        strategy_id="validated_transactional",
        initial_state_snapshot={"stock": 5},
        final_state={"stock": 0},
        violations=[],
        convergence_result="converged_clean"
    )
    sim_fail = SimulationRun(
        scenario_id=scen.id,
        status="completed",
        strategy_id="unsafe_additive",
        initial_state_snapshot={"stock": 5},
        final_state={"stock": -2},
        violations=[
            {
                "rule_id": "r_stock",
                "rule_name": "Non-negative Stock",
                "severity": "critical",
                "violation_type": "invariant_breach",
                "title": "Inventory Underflow Violation",
                "expected_condition": "stock >= 0",
                "actual_result": "stock is -2",
                "explanation": "Concurrent sales exceeded available stock by 2 units.",
                "verified_invariant_violation": True
            }
        ],
        convergence_result="converged_with_violations"
    )
    db.add_all([sim_pass, sim_fail])
    db.commit()

    collector = ProjectReportDataCollector(db, proj.id)
    data = collector.collect_all_data()

    assert data["final_summary"]["successful_simulations"] == 1
    assert data["final_summary"]["failed_simulations"] == 1
    assert len(data["investigation_records"]) == 1

    builder = ProjectReportPdfBuilder(data)
    pdf_buf = builder.build_pdf()
    doc = fitz.open(stream=pdf_buf.getvalue(), filetype="pdf")
    full_text = " ".join(page.get_text() for page in doc)
    assert "Inventory Underflow Violation" in full_text
    assert "stock is -2" in full_text


def test_6_project_containing_blocked_events(db):
    """Test 6: Project containing blocked operations marked as BLOCKED status."""
    proj = create_test_project(db, name="Blocked Events Project")
    scen = Scenario(project_id=proj.id, name="Network Drop Scenario")
    db.add(scen)
    db.flush()

    sim = SimulationRun(
        scenario_id=scen.id,
        status="completed",
        strategy_id="naive_lww",
        final_state={},
        violations=[]
    )
    db.add(sim)
    db.flush()

    evt1 = SimulationEvent(
        simulation_id=sim.id,
        sequence_number=1,
        event_id="e1",
        operation_id="op1",
        device_id="devA",
        event_type="sale",
        event_payload={"qty": 1},
        processing_status="BLOCKED"
    )
    db.add(evt1)
    db.commit()

    collector = ProjectReportDataCollector(db, proj.id)
    data = collector.collect_all_data()
    assert data["simulations"][0]["execution_status"] == "BLOCKED"
    assert data["final_summary"]["blocked_simulations"] == 1

    builder = ProjectReportPdfBuilder(data)
    pdf_buf = builder.build_pdf()
    doc = fitz.open(stream=pdf_buf.getvalue(), filetype="pdf")
    full_text = " ".join(page.get_text() for page in doc)
    assert "BLOCKED" in full_text


def test_7_project_with_replay_records(db):
    """Test 7: Project with deterministic replay records and comparison."""
    proj = create_test_project(db, name="Replay Project")
    scen = Scenario(project_id=proj.id, name="Deterministic Test Scenario")
    db.add(scen)
    db.flush()

    sim_orig = SimulationRun(
        scenario_id=scen.id,
        status="completed",
        strategy_id="naive_lww",
        random_seed=42,
        initial_state_snapshot={"x": 10},
        final_state={"x": 5},
        violations=[]
    )
    db.add(sim_orig)
    db.flush()

    sim_replay = SimulationRun(
        scenario_id=scen.id,
        status="completed",
        strategy_id="naive_lww",
        random_seed=42,
        initial_state_snapshot={"x": 10},
        final_state={"x": 5},
        violations=[],
        replay_of_simulation_id=sim_orig.id
    )
    db.add(sim_replay)
    db.commit()

    collector = ProjectReportDataCollector(db, proj.id)
    data = collector.collect_all_data()
    assert len(data["replays"]) == 1
    assert data["replays"][0]["is_successful"] is True

    builder = ProjectReportPdfBuilder(data)
    pdf_buf = builder.build_pdf()
    doc = fitz.open(stream=pdf_buf.getvalue(), filetype="pdf")
    full_text = " ".join(page.get_text() for page in doc)
    assert "100% REPRODUCED" in full_text
    assert "Exact final state" in full_text
    assert "verified bit-for-bit" in full_text


def test_8_project_with_accuracy_evaluation_data(db):
    """Test 8: Project with actual labelled evaluation metrics in BenchmarkRun."""
    proj = create_test_project(db, name="Accuracy Evaluated Project")
    bm = Benchmark(
        project_id=proj.id,
        name="Standard Accuracy Audit",
        test_scenario_ids=["sync_test_1", "clean_control_1"],
        status="completed"
    )
    db.add(bm)
    db.flush()

    bm_run = BenchmarkRun(
        benchmark_id=bm.id,
        run_number=1,
        manual_mode="timer",
        manual_total_seconds=120.0,
        syncsentry_total_seconds=4.5,
        syncsentry_verified_failures=5,
        syncsentry_false_positives=0,
        syncsentry_missed_failures=0,
        test_results=[
            {"case_code": "B01", "test_name": "Inventory Conflict", "expected_ground_truth": "FAULTY", "predicted_class": "FAULTY", "classification": "TP", "replay_verified": True},
            {"case_code": "C01", "test_name": "Valid Inventory", "expected_ground_truth": "CLEAN", "predicted_class": "CLEAN", "classification": "TN", "true_negative": True, "replay_verified": True},
        ]
    )
    db.add(bm_run)
    db.commit()

    collector = ProjectReportDataCollector(db, proj.id)
    data = collector.collect_all_data()
    assert data["accuracy_evaluation"] is not None
    assert data["accuracy_evaluation"]["status"] == "Evaluated"
    assert data["accuracy_evaluation"]["accuracy"] == 100.0

    builder = ProjectReportPdfBuilder(data)
    pdf_buf = builder.build_pdf()
    doc = fitz.open(stream=pdf_buf.getvalue(), filetype="pdf")
    full_text = " ".join(page.get_text() for page in doc)
    assert "CONFUSION MATRIX" in full_text
    assert "100.0%" in full_text


def test_9_project_without_accuracy_data(db):
    """Test 9: Project without accuracy data displays 'Not Evaluated'."""
    proj = create_test_project(db, name="No Accuracy Project")
    collector = ProjectReportDataCollector(db, proj.id)
    data = collector.collect_all_data()

    assert data["accuracy_evaluation"] is None
    assert data["final_summary"]["accuracy_evaluation_status"] == "Not Evaluated"

    builder = ProjectReportPdfBuilder(data)
    pdf_buf = builder.build_pdf()
    doc = fitz.open(stream=pdf_buf.getvalue(), filetype="pdf")
    full_text = " ".join(page.get_text() for page in doc)
    assert "Not Evaluated" in full_text


def test_10_project_without_benchmark_data(db):
    """Test 10: Project without benchmark timings displays 'Not Measured'."""
    proj = create_test_project(db, name="No Benchmark Project")
    collector = ProjectReportDataCollector(db, proj.id)
    data = collector.collect_all_data()

    assert data["benchmark_measurements"] is None
    assert data["final_summary"]["benchmark_status"] == "Not Measured"

    builder = ProjectReportPdfBuilder(data)
    pdf_buf = builder.build_pdf()
    doc = fitz.open(stream=pdf_buf.getvalue(), filetype="pdf")
    full_text = " ".join(page.get_text() for page in doc)
    assert "Not Measured" in full_text


def test_11_large_report_with_many_simulation_traces(db):
    """Test 11: Large report with multiple simulation runs and long trace events in appendix."""
    proj = create_test_project(db, name="Large Forensics Project")
    scen = Scenario(project_id=proj.id, name="Massive Trace Scenario")
    db.add(scen)
    db.flush()

    sim = SimulationRun(
        scenario_id=scen.id,
        status="completed",
        strategy_id="naive_lww",
        final_state={"sales": 25}
    )
    db.add(sim)
    db.flush()

    # Create 30 events to trigger Appendix placement
    for i in range(30):
        evt = SimulationEvent(
            simulation_id=sim.id,
            sequence_number=i + 1,
            event_id=f"evt_{i+1}",
            operation_id=f"op_{i+1}",
            device_id=f"device_{i % 3}",
            event_type="sale_operation",
            event_payload={"item_id": "laptop_1", "qty": i + 1, "client_ts": 1000 + i * 50},
            processing_status="ACCEPTED" if i % 4 != 0 else "REJECTED"
        )
        db.add(evt)
    db.commit()

    collector = ProjectReportDataCollector(db, proj.id)
    data = collector.collect_all_data()

    builder = ProjectReportPdfBuilder(data)
    pdf_buf = builder.build_pdf()
    doc = fitz.open(stream=pdf_buf.getvalue(), filetype="pdf")
    full_text = " ".join(page.get_text() for page in doc)
    assert "APPENDIX" in full_text
    assert "Massive Trace Scenario" in full_text


def test_12_date_range_filtering(db):
    """Test 12: Date range filtering correctly isolates records."""
    proj = create_test_project(db, name="Date Filtered Project")
    scen = Scenario(project_id=proj.id, name="Date Scenario")
    db.add(scen)
    db.flush()

    # Simulation 1: Old (Nov 1)
    sim_old = SimulationRun(
        scenario_id=scen.id,
        status="completed",
        strategy_id="naive_lww",
        created_at=datetime(2026, 11, 1, 10, 0, 0, tzinfo=timezone.utc),
        final_state={}
    )
    # Simulation 2: Recent (Nov 25)
    sim_recent = SimulationRun(
        scenario_id=scen.id,
        status="completed",
        strategy_id="validated_transactional",
        created_at=datetime(2026, 11, 25, 10, 0, 0, tzinfo=timezone.utc),
        final_state={}
    )
    db.add_all([sim_old, sim_recent])
    db.commit()

    # Case A: All History
    col_all = ProjectReportDataCollector(db, proj.id)
    d_all = col_all.collect_all_data()
    assert len(d_all["simulations"]) == 2

    # Case B: Filter strictly to Nov 20 - Nov 30
    col_filtered = ProjectReportDataCollector(db, proj.id, start_date="2026-11-20", end_date="2026-11-30")
    d_filtered = col_filtered.collect_all_data()
    assert len(d_filtered["simulations"]) == 1
    assert d_filtered["simulations"][0]["strategy_id"] == "validated_transactional"


def test_13_project_isolation_and_authorization(client, db):
    """Test 13: Project isolation - requests for non-existent project return 404."""
    res = client.get("/api/projects/non-existent-uuid-12345/reports/pdf-preview")
    assert res.status_code == 404
    assert res.json()["detail"]["code"] == "PROJECT_NOT_FOUND"

    res_post = client.post("/api/projects/non-existent-uuid-12345/reports/generate-pdf", json={})
    assert res_post.status_code == 404


def test_14_pdf_download_endpoint(client):
    """Test 14: PDF download endpoints return application/pdf binary with headers."""
    # Create project via API so client sees it
    create_res = client.post("/api/projects", json={"name": "API Download Project"})
    assert create_res.status_code == 201
    proj_id = create_res.json()["id"]

    # POST endpoint
    res_post = client.post(f"/api/projects/{proj_id}/reports/generate-pdf", json={})
    assert res_post.status_code == 200
    assert res_post.headers["content-type"] == "application/pdf"
    assert "attachment; filename=" in res_post.headers["content-disposition"]
    assert len(res_post.content) > 1000

    # GET endpoint
    res_get = client.get(f"/api/projects/{proj_id}/reports/generate-pdf")
    assert res_get.status_code == 200
    assert res_get.headers["content-type"] == "application/pdf"
    assert "attachment; filename=" in res_get.headers["content-disposition"]


def test_15_pdf_text_and_pagination(db):
    """Test 15: PDF pagination, NumberedCanvas header and footer rendering."""
    proj = create_test_project(db, name="Pagination Verification Project")
    scen = Scenario(project_id=proj.id, name="Paging Scenario")
    db.add(scen)
    db.flush()

    for i in range(5):
        sim = SimulationRun(
            scenario_id=scen.id,
            status="completed",
            strategy_id="naive_lww",
            final_state={"run": i}
        )
        db.add(sim)
    db.commit()

    collector = ProjectReportDataCollector(db, proj.id)
    data = collector.collect_all_data()
    builder = ProjectReportPdfBuilder(data)
    pdf_buf = builder.build_pdf()

    doc = fitz.open(stream=pdf_buf.getvalue(), filetype="pdf")
    page_count = len(doc)
    assert page_count >= 3

    # Verify Page 1 (Cover) has title and no header string
    p1_text = doc[0].get_text()
    assert "COMPLETE PROJECT REPORT" in p1_text

    # Verify subsequent pages have page numbers e.g. "Page 2 of N"
    p2_text = doc[1].get_text()
    assert f"Page 2 of {page_count}" in p2_text
    assert "SYNCSENTRY" in p2_text


def test_16_empty_and_missing_optional_fields(db):
    """Test 16: Empty and missing optional fields handle None gracefully without exceptions."""
    proj = Project(
        name="Barebones Project",
        description=None,
        supported_languages=None
    )
    db.add(proj)
    db.flush()

    # Scenario with None/empty snapshots
    scen = Scenario(
        project_id=proj.id,
        name="Empty Fields Scenario",
        description=None,
        initial_state={},
        device_definitions=[],
        event_definitions=[]
    )
    db.add(scen)
    db.flush()

    sim = SimulationRun(
        scenario_id=scen.id,
        status="running",
        strategy_id="unknown_strategy",
        initial_state_snapshot={},
        final_state=None,
        violations=None,
        convergence_result=None,
        completed_at=None
    )
    db.add(sim)
    db.commit()

    collector = ProjectReportDataCollector(db, proj.id)
    data = collector.collect_all_data()

    assert data["project"]["description"] == "Not Available"
    assert data["simulations"][0]["execution_status"] == "NOT COMPLETED"
    assert data["simulations"][0]["final_state"] == {}

    builder = ProjectReportPdfBuilder(data)
    pdf_buf = builder.build_pdf()
    assert len(pdf_buf.getvalue()) > 1000

    doc = fitz.open(stream=pdf_buf.getvalue(), filetype="pdf")
    assert len(doc) >= 2


def test_17_downloadable_pdf_signature_and_exact_headers(client):
    """Test 17: Strict verification of PDF binary signature, application/pdf MIME, and filename."""
    create_res = client.post("/api/projects", json={"name": "Download Verification Project"})
    assert create_res.status_code == 201
    proj_id = create_res.json()["id"]

    res = client.post(f"/api/projects/{proj_id}/reports/generate-pdf")
    assert res.status_code == 200
    assert res.headers["content-type"] == "application/pdf"
    assert res.headers["content-disposition"] == 'attachment; filename="SyncSentry_Project_Report.pdf"'

    content = res.content
    assert content.startswith(b"%PDF-"), "Binary file must start with valid PDF signature %PDF-"
    assert len(content) > 2000, "PDF content must not be empty"

    # Verify PyMuPDF can parse it without error
    doc = fitz.open(stream=content, filetype="pdf")
    assert len(doc) >= 2
    full_text = " ".join(page.get_text() for page in doc)
    assert "SYNCSENTRY" in full_text
    assert "Download Verification Project" in full_text
    assert "Page 2 of" in full_text
