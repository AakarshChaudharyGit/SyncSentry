import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.database.session import Base, engine

client = TestClient(app)

@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    yield

def test_full_application_workflow_end_to_end():
    # 1. Create project
    proj_res = client.post("/api/projects", json={
        "name": "E2E Offline Inventory Test",
        "description": "Integration test project",
        "is_sample": True,
        "supported_languages": ["python"]
    })
    assert proj_res.status_code == 201
    project_id = proj_res.json()["id"]

    # 2. Trigger Code Analysis
    analysis_res = client.post(f"/api/projects/{project_id}/analysis-runs")
    assert analysis_res.status_code == 202
    analysis_data = analysis_res.json()
    assert analysis_data["status"] == "completed"

    # 3. Verify rule was discovered and approve it
    rules_res = client.get(f"/api/projects/{project_id}/rules")
    assert rules_res.status_code == 200
    rules = rules_res.json()["items"]
    assert len(rules) >= 1
    rule_id = rules[0]["id"]

    # Approve rule
    approve_res = client.put(f"/api/rules/{rule_id}", json={"approval_status": "approved"})
    assert approve_res.status_code == 200
    assert approve_res.json()["approval_status"] == "approved"

    # 4. Generate conflict scenario
    scen_res = client.post(f"/api/projects/{project_id}/scenarios/generate", json={
        "template": "concurrent_sales_conflict",
        "parameters": {"initial_stock": 10, "sale_a": 7, "sale_b": 5}
    })
    assert scen_res.status_code == 201
    scenario_id = scen_res.json()["id"]

    # 5. Run simulation with Unsafe Additive Strategy (should detect negative stock violation)
    sim_unsafe_res = client.post(f"/api/scenarios/{scenario_id}/simulations", json={
        "strategy_id": "unsafe_additive",
        "random_seed": 42
    })
    assert sim_unsafe_res.status_code == 201
    sim_unsafe = sim_unsafe_res.json()
    assert sim_unsafe["final_state"]["products"]["P101"]["stock"] == -2
    assert len(sim_unsafe["violations"]) > 0

    # 6. Run simulation with Validated Transactional Strategy (should accept sale 7 and reject sale 5)
    sim_valid_res = client.post(f"/api/scenarios/{scenario_id}/simulations", json={
        "strategy_id": "validated_transactional",
        "random_seed": 42
    })
    assert sim_valid_res.status_code == 201
    sim_valid = sim_valid_res.json()
    assert sim_valid["final_state"]["products"]["P101"]["stock"] == 3
    assert len(sim_valid["violations"]) == 0

    # 7. Fetch event timeline
    events_res = client.get(f"/api/simulations/{sim_valid['id']}/events")
    assert events_res.status_code == 200
    trace = events_res.json()["trace"]
    assert len(trace) >= 4

    # 8. Replay simulation
    replay_res = client.post(f"/api/simulations/{sim_valid['id']}/replay", json={})
    assert replay_res.status_code == 201
    replay_data = replay_res.json()
    assert replay_data["final_state"] == sim_valid["final_state"]
    assert replay_data["replay_of_simulation_id"] == sim_valid["id"]

    # 9. Compare simulations
    compare_res = client.post(f"/api/simulations/{sim_unsafe['id']}/compare", json={
        "compare_with_simulation_id": sim_valid["id"]
    })
    assert compare_res.status_code == 200
    diffs = compare_res.json()["differences"]
    assert diffs["state_identical"] is False
    assert diffs["strategy_a"] == "unsafe_additive"
    assert diffs["strategy_b"] == "validated_transactional"

    # 10. List and export report
    reports_res = client.get(f"/api/projects/{project_id}/reports")
    assert reports_res.status_code == 200
    reports = reports_res.json()["items"]
    assert len(reports) >= 1

    report_id = reports[0]["id"]
    export_res = client.get(f"/api/reports/{report_id}/export")
    assert export_res.status_code == 200
    assert "simulation_id" in export_res.json()

    # Clean up project
    client.delete(f"/api/projects/{project_id}")
