from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.entities import Project, Scenario, BusinessRule
from app.repositories.repos import ScenarioRepository, ProjectRepository
from app.schemas.schemas import ScenarioCreate, ScenarioResponse, ScenarioListResponse, ScenarioGenerateRequest

router = APIRouter(tags=["scenarios"])

@router.get("/api/projects/{project_id}/scenarios", response_model=ScenarioListResponse)
def list_scenarios(project_id: str, db: Session = Depends(get_db)):
    repo = ScenarioRepository(db)
    items = repo.list_by_project(project_id)
    return ScenarioListResponse(items=items, total=len(items))

@router.post("/api/projects/{project_id}/scenarios", response_model=ScenarioResponse, status_code=status.HTTP_201_CREATED)
def create_scenario(project_id: str, data: ScenarioCreate, db: Session = Depends(get_db)):
    p_repo = ProjectRepository(db)
    if not p_repo.get(project_id):
        raise HTTPException(status_code=404, detail={"code": "PROJECT_NOT_FOUND", "message": "Project not found."})
    repo = ScenarioRepository(db)
    return repo.create(project_id, data)

@router.get("/api/scenarios/{scenario_id}", response_model=ScenarioResponse)
def get_scenario(scenario_id: str, db: Session = Depends(get_db)):
    repo = ScenarioRepository(db)
    scen = repo.get(scenario_id)
    if not scen:
        raise HTTPException(status_code=404, detail={"code": "SCENARIO_NOT_FOUND", "message": "Scenario not found."})
    return scen

@router.post("/api/projects/{project_id}/scenarios/generate", response_model=ScenarioResponse, status_code=status.HTTP_201_CREATED)
def generate_scenario(project_id: str, req: ScenarioGenerateRequest, db: Session = Depends(get_db)):
    p_repo = ProjectRepository(db)
    project = p_repo.get(project_id)
    if not project:
        raise HTTPException(status_code=404, detail={"code": "PROJECT_NOT_FOUND", "message": "Project not found."})

    # Find approved rule IDs
    rules = db.query(BusinessRule).filter(
        BusinessRule.project_id == project_id,
        BusinessRule.approval_status == "approved"
    ).all()
    rule_ids = [r.id for r in rules]

    template = req.template
    params = req.parameters

    if template == "concurrent_sales_conflict" or template == "inventory_demo":
        initial_stock = params.get("initial_stock", 10)
        sale_a = params.get("sale_a", 7)
        sale_b = params.get("sale_b", 5)

        scenario_data = ScenarioCreate(
            name="Concurrent Sales Conflict (Inventory V3.1 Demo)",
            description=f"Device A sells {sale_a} and Device B sells {sale_b} offline from initial stock {initial_stock}.",
            category="conflict",
            initial_state={
                "products": {
                    "P101": {"name": "Laptop", "stock": initial_stock}
                }
            },
            device_definitions=[
                {"id": "device_a", "name": "Device A (Field Store)", "initial_state": {"stock": initial_stock}},
                {"id": "device_b", "name": "Device B (Warehouse Store)", "initial_state": {"stock": initial_stock}}
            ],
            event_definitions=[
                {
                    "event_id": "evt_sale_a",
                    "operation_id": "op_sale_a",
                    "device_id": "device_a",
                    "scheduled_time": 100,
                    "payload": {"delta": -sale_a, "quantity": sale_a, "local_snapshot": initial_stock - sale_a}
                },
                {
                    "event_id": "evt_sale_b",
                    "operation_id": "op_sale_b",
                    "device_id": "device_b",
                    "scheduled_time": 200,
                    "payload": {"delta": -sale_b, "quantity": sale_b, "local_snapshot": initial_stock - sale_b}
                }
            ],
            delivery_schedule=[
                {"event_id": "evt_sale_a", "delivery_time": 100},
                {"event_id": "evt_sale_b", "delivery_time": 200}
            ],
            configuration={"random_seed": params.get("random_seed", 42)},
            selected_rule_ids=rule_ids
        )
    elif template == "duplicate_delivery_retry":
        initial_stock = params.get("initial_stock", 10)
        sale_qty = params.get("sale_quantity", 7)
        scenario_data = ScenarioCreate(
            name="Duplicate Delivery & Retry Scenario",
            description=f"Device A creates sale of {sale_qty} laptops. Network retry causes duplicate event delivery.",
            category="idempotency",
            initial_state={"products": {"P101": {"name": "Laptop", "stock": initial_stock}}},
            device_definitions=[{"id": "device_a", "name": "Device A", "initial_state": {"stock": initial_stock}}],
            event_definitions=[
                {
                    "event_id": "evt_sale_1",
                    "operation_id": "op_sale_dup",
                    "device_id": "device_a",
                    "scheduled_time": 100,
                    "payload": {"delta": -sale_qty, "quantity": sale_qty}
                },
                {
                    "event_id": "evt_sale_retry",
                    "operation_id": "op_sale_dup",
                    "device_id": "device_a",
                    "scheduled_time": 150,
                    "payload": {"delta": -sale_qty, "quantity": sale_qty}
                }
            ],
            delivery_schedule=[
                {"event_id": "evt_sale_1", "delivery_time": 100},
                {"event_id": "evt_sale_retry", "delivery_time": 150}
            ],
            configuration={"random_seed": 42},
            selected_rule_ids=rule_ids
        )
    else:
        # Default scenario
        scenario_data = ScenarioCreate(
            name=f"Generated Scenario ({template})",
            description="Custom synchronization conflict scenario.",
            category="custom",
            initial_state={"products": {"P101": {"name": "Laptop", "stock": 10}}},
            device_definitions=[{"id": "device_a", "name": "Device A"}],
            event_definitions=[],
            delivery_schedule=[],
            configuration={},
            selected_rule_ids=rule_ids
        )

    repo = ScenarioRepository(db)
    return repo.create(project_id, scenario_data)
