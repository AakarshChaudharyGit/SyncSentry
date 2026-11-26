import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.database.session import Base, engine, SessionLocal
from app.models.entities import Project

client = TestClient(app)

@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    yield

def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["database"] == "connected"
    assert data["version"] == "3.1.0"

def test_project_crud():
    # 1. Create
    payload = {
        "name": "Test Project",
        "description": "A test project for verification",
        "is_sample": False,
        "supported_languages": ["python", "typescript"]
    }
    create_res = client.post("/api/projects", json=payload)
    assert create_res.status_code == 201
    proj = create_res.json()
    assert proj["name"] == "Test Project"
    proj_id = proj["id"]

    # 2. Get
    get_res = client.get(f"/api/projects/{proj_id}")
    assert get_res.status_code == 200
    assert get_res.json()["id"] == proj_id

    # 3. List
    list_res = client.get("/api/projects")
    assert list_res.status_code == 200
    assert list_res.json()["total"] >= 1

    # 4. Delete
    del_res = client.delete(f"/api/projects/{proj_id}")
    assert del_res.status_code == 200

    # 5. Verify deleted
    get_after_del = client.get(f"/api/projects/{proj_id}")
    assert get_after_del.status_code == 404

def test_business_rules_for_project():
    # Create project
    p = client.post("/api/projects", json={"name": "Rule Test Project"}).json()
    pid = p["id"]

    # Add rule
    rule_payload = {
        "name": "Non-negative stock",
        "description": "Stock must be >= 0",
        "rule_type": "numeric_minimum",
        "rule_definition": {"field": "stock", "minimum": 0},
        "evaluation_scope": "authoritative_state",
        "checkpoint": "after_commit",
        "severity": "critical",
        "source_type": "user",
        "approval_status": "approved"
    }
    res = client.post(f"/api/projects/{pid}/rules", json=rule_payload)
    assert res.status_code == 201
    rule_id = res.json()["id"]

    # Query rules
    rules_res = client.get(f"/api/projects/{pid}/rules")
    assert rules_res.status_code == 200
    assert len(rules_res.json()["items"]) == 1

    # Clean up project
    client.delete(f"/api/projects/{pid}")

def test_dashboard_stats():
    res = client.get("/api/dashboard/stats")
    assert res.status_code == 200
    stats = res.json()
    assert "total_projects" in stats
    assert "total_simulations" in stats
