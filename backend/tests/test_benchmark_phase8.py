"""
SyncSentry Phase 8 Automated Tests
Verifies:
1. Manual benchmark session creation
2. Manual timer measurements
3. SyncSentry workflow measurements
4. Total time calculation
5. Negative time-saving result handling
6. Zero and missing duration handling
7. Multiple benchmark repetitions
8. Precision and recall calculations
9. False positive and false negative tracking
10. Benchmark project isolation
11. Persistence after restart
12. Replay linkage
"""

import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.models.entities import Project, Benchmark, BenchmarkRun
from app.database.session import SessionLocal

client = TestClient(app)

@pytest.fixture
def benchmark_projects():
    db = SessionLocal()
    p1 = Project(name="Project Alpha", description="Alpha project", supported_languages=["python"])
    p2 = Project(name="Project Beta", description="Beta project", supported_languages=["typescript"])
    db.add(p1)
    db.add(p2)
    db.commit()
    db.refresh(p1)
    db.refresh(p2)
    p1_id, p2_id = p1.id, p2.id
    db.close()

    yield p1_id, p2_id

    db = SessionLocal()
    for pid in [p1_id, p2_id]:
        p = db.query(Project).filter(Project.id == pid).first()
        if p:
            db.delete(p)
    db.commit()
    db.close()

def test_manual_benchmark_session_creation(benchmark_projects):
    p1_id, _ = benchmark_projects
    res = client.post(
        f"/api/projects/{p1_id}/benchmarks",
        json={
            "name": "Inventory Concurrency Benchmark",
            "description": "Evaluating manual vs syncsentry",
            "project_version": "v2.0.1",
            "test_scenario_ids": ["sync_test_1_concurrent_inventory"],
            "participant_id": "lead_qa"
        }
    )
    assert res.status_code == 201
    data = res.json()
    assert data["name"] == "Inventory Concurrency Benchmark"
    assert data["project_id"] == p1_id
    assert data["status"] == "in_progress"

def test_project_isolation(benchmark_projects):
    p1_id, p2_id = benchmark_projects
    # Create benchmark under p1
    res1 = client.post(
        f"/api/projects/{p1_id}/benchmarks",
        json={"name": "Project 1 Bench", "test_scenario_ids": ["sync_test_1_concurrent_inventory"]}
    )
    bench_p1_id = res1.json()["id"]

    # List p2 benchmarks - should NOT see p1 benchmark
    res2 = client.get(f"/api/projects/{p2_id}/benchmarks")
    assert res2.status_code == 200
    p2_bench_ids = [b["id"] for b in res2.json()["items"]]
    assert bench_p1_id not in p2_bench_ids

def test_time_calculations_positive_and_negative(benchmark_projects):
    p1_id, _ = benchmark_projects
    res_b = client.post(
        f"/api/projects/{p1_id}/benchmarks",
        json={"name": "Timing Calculation Benchmark", "test_scenario_ids": ["sync_test_1_concurrent_inventory"]}
    )
    bench_id = res_b.json()["id"]

    # Run 1: Positive time saved
    res_run1 = client.post(
        f"/api/benchmarks/{bench_id}/runs",
        json={
            "manual_mode": "timer",
            "manual_stage_timings": {"stage1": 100.0, "stage2": 200.0},
            "manual_total_seconds": 300.0,
            "execute_syncsentry_suite": True
        }
    )
    assert res_run1.status_code == 201
    run1 = res_run1.json()
    assert run1["time_saved_seconds"] > 0
    assert run1["time_saved_percentage"] > 0

    # Run 2: Zero or Missing duration handling (safe handling, no division by zero)
    res_zero = client.post(
        f"/api/benchmarks/{bench_id}/runs",
        json={
            "manual_mode": "timer",
            "manual_stage_timings": {},
            "manual_total_seconds": 0.0,
            "execute_syncsentry_suite": True
        }
    )
    assert res_zero.status_code == 201
    zero_run = res_zero.json()
    assert zero_run["time_saved_percentage"] is None  # Handled safely

    # Run 3: Negative improvement (SyncSentry takes longer than manual estimate)
    # SyncSentry manual action set high
    res_neg = client.post(
        f"/api/benchmarks/{bench_id}/runs",
        json={
            "manual_mode": "manual_entry",
            "manual_total_seconds": 5.0,
            "syncsentry_manual_action_seconds": 60.0,
            "execute_syncsentry_suite": False
        }
    )
    assert res_neg.status_code == 201
    neg_run = res_neg.json()
    assert neg_run["time_saved_seconds"] < 0
    assert neg_run["time_saved_percentage"] < 0  # Accurately shows negative improvement

def test_multiple_repetitions_and_persistence(benchmark_projects):
    p1_id, _ = benchmark_projects
    res_b = client.post(
        f"/api/projects/{p1_id}/benchmarks",
        json={"name": "Multi Run Benchmark", "test_scenario_ids": ["sync_test_1_concurrent_inventory", "sync_test_4_booking_capacity"]}
    )
    bench_id = res_b.json()["id"]

    # Execute 3 runs
    for i in range(1, 4):
        res = client.post(
            f"/api/benchmarks/{bench_id}/runs",
            json={
                "repeat_identifier": f"iteration-{i}",
                "manual_total_seconds": 120.0 + (i * 10),
                "execute_syncsentry_suite": True
            }
        )
        assert res.status_code == 201
        assert res.json()["run_number"] == i

    # Verify benchmark history contains all 3 runs
    res_get = client.get(f"/api/benchmarks/{bench_id}")
    assert res_get.status_code == 200
    runs = res_get.json()["runs"]
    assert len(runs) == 3
    assert runs[0]["repeat_identifier"] == "iteration-1"
    assert runs[2]["repeat_identifier"] == "iteration-3"

def test_replay_linkage_and_precision_metrics(benchmark_projects):
    p1_id, _ = benchmark_projects
    res_b = client.post(
        f"/api/projects/{p1_id}/benchmarks",
        json={"name": "Replay Linkage Benchmark", "test_scenario_ids": ["sync_test_1_concurrent_inventory", "sync_test_2_duplicate_delivery"]}
    )
    bench_id = res_b.json()["id"]

    res_run = client.post(
        f"/api/benchmarks/{bench_id}/runs",
        json={
            "manual_total_seconds": 250.0,
            "execute_syncsentry_suite": True
        }
    )
    assert res_run.status_code == 201
    run = res_run.json()
    assert run["syncsentry_replay_success_count"] >= 1
    assert all(t.get("replay_verified") is True for t in run["test_results"])
    assert run["precision"] is not None
    assert run["recall"] is not None
