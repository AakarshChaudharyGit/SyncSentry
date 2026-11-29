import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.models.entities import Project
from app.database.session import SessionLocal

client = TestClient(app)

@pytest.fixture
def test_project():
    db = SessionLocal()
    proj = Project(name="Benchmark Testing Project", description="Test suite", supported_languages=["python"])
    db.add(proj)
    db.commit()
    db.refresh(proj)
    proj_id = proj.id
    db.close()
    yield proj_id

    db = SessionLocal()
    p = db.query(Project).filter(Project.id == proj_id).first()
    if p:
        db.delete(p)
        db.commit()
    db.close()

def test_get_benchmark_test_suite_definitions():
    res = client.get("/api/benchmarks/test-suite-definitions")
    assert res.status_code == 200
    defs = res.json()
    assert len(defs) == 10  # 5 core + 5 clean controls
    assert defs[0]["id"] == "sync_test_1_concurrent_inventory"

def test_evaluate_accuracy_endpoint():
    res = client.post("/api/benchmarks/evaluate-accuracy")
    assert res.status_code == 200
    data = res.json()
    assert data["total_cases"] == 10
    assert data["faulty_cases_count"] == 5
    assert data["clean_cases_count"] == 5
    assert data["true_positives"] >= 4
    assert data["false_positives"] == 0
    assert data["accuracy"] is not None
    assert data["precision"] is not None
    assert data["recall"] is not None
    assert data["f1_score"] is not None
    assert "confusion_matrix" in data

def test_benchmark_creation_and_run(test_project):
    # 1. Create Benchmark
    create_res = client.post(
        f"/api/projects/{test_project}/benchmarks",
        json={
            "name": "Phase 2 Benchmark Test",
            "description": "Comparing manual vs SyncSentry",
            "project_version": "v1.2.0",
            "test_scenario_ids": ["sync_test_1_concurrent_inventory", "sync_test_2_duplicate_delivery"],
            "participant_id": "evaluator_1"
        }
    )
    assert create_res.status_code == 201
    bench = create_res.json()
    bench_id = bench["id"]
    assert bench["name"] == "Phase 2 Benchmark Test"

    # 2. Record Benchmark Run with timer timings
    run_res = client.post(
        f"/api/benchmarks/{bench_id}/runs",
        json={
            "repeat_identifier": "run-1",
            "manual_mode": "timer",
            "manual_stage_timings": {
                "understand_project": 120.0,
                "find_sync_logic": 180.0,
                "identify_business_rule": 90.0,
                "create_execute_test": 300.0,
                "investigate_failure": 240.0,
                "reproduce_verify": 180.0
            },
            "manual_total_seconds": 1110.0,
            "manual_errors_identified": 1,
            "manual_errors_missed": 1,
            "manual_notes": "Manual reproduction took considerable time constructing concurrent timing.",
            "syncsentry_manual_action_seconds": 15.0,
            "execute_syncsentry_suite": True
        }
    )
    assert run_res.status_code == 201
    run_data = run_res.json()
    assert run_data["run_number"] == 1
    assert run_data["manual_total_seconds"] == 1110.0
    assert run_data["syncsentry_total_seconds"] > 0
    assert run_data["time_saved_seconds"] > 0
    assert run_data["time_saved_percentage"] > 0
    assert len(run_data["test_results"]) == 2

    # 3. Test list benchmarks
    list_res = client.get(f"/api/projects/{test_project}/benchmarks")
    assert list_res.status_code == 200
    assert list_res.json()["total"] >= 1

    # 4. Get specific benchmark
    get_res = client.get(f"/api/benchmarks/{bench_id}")
    assert get_res.status_code == 200
    assert len(get_res.json()["runs"]) == 1
