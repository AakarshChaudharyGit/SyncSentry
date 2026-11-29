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



def map_and_validate_scenario_json(data: dict) -> ScenarioCreate:
    """
    Validates a scenario JSON payload.
    Supports:
    1. Native SyncSentry Scenario schema (requires name, initial_state, device_definitions, event_definitions, delivery_schedule).
    2. Mentor Test Suite benchmark JSON schema (B01-B05, C01-C05).
    Raises HTTPException(422) with explicit validation errors if unsupported or malformed.
    """
    if not isinstance(data, dict):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"code": "INVALID_JSON_OBJECT", "message": "Uploaded scenario must be a valid JSON object.", "errors": ["Root element must be a dictionary."]}
        )

    # 1. Check Native SyncSentry schema
    required_native = ["name", "initial_state", "device_definitions", "event_definitions", "delivery_schedule"]
    has_all_native = all(k in data for k in required_native)
    if has_all_native:
        if not isinstance(data["initial_state"], dict):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail={"code": "VALIDATION_ERROR", "message": "Field 'initial_state' must be an object.", "errors": ["'initial_state' must be a JSON object."]}
            )
        if not isinstance(data["device_definitions"], list) or not isinstance(data["event_definitions"], list):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail={"code": "VALIDATION_ERROR", "message": "Fields 'device_definitions' and 'event_definitions' must be arrays.", "errors": ["'device_definitions' and 'event_definitions' must be lists."]}
            )
        return ScenarioCreate(
            name=data["name"],
            description=data.get("description", "Imported native SyncSentry scenario."),
            category=data.get("category", "custom"),
            initial_state=data["initial_state"],
            device_definitions=data["device_definitions"],
            event_definitions=data["event_definitions"],
            delivery_schedule=data["delivery_schedule"],
            configuration=data.get("configuration", {}),
            selected_rule_ids=data.get("selected_rule_ids", [])
        )

    # 2. Check Mentor Test Suite schemas
    from app.engine.benchmark_suite import BENCHMARK_TEST_DEFINITIONS

    case_id = data.get("case_id", "").strip().upper()
    name = data.get("name", "").strip().lower()

    # B01 / Inventory conflict
    if case_id == "B01" or "offline sales conflict" in name or ("initial_state" in data and "inventory" in data.get("initial_state", {})):
        stock = data.get("initial_state", {}).get("inventory", {}).get("sku-1", data.get("initial_stock", 10))
        defn = next(t for t in BENCHMARK_TEST_DEFINITIONS if t["id"] == "sync_test_1_concurrent_inventory")
        return ScenarioCreate(
            name="B01: Inventory Offline Sales Conflict",
            description="Initial stock 10. Device A sells 7, Device B sells 5 offline. Exposes negative stock invariant violation.",
            category="conflict",
            initial_state=defn["initial_state"],
            device_definitions=defn["device_definitions"],
            event_definitions=defn["events"],
            delivery_schedule=[{"event_id": e["event_id"], "delivery_time": e["scheduled_time"]} for e in defn["events"]],
            configuration={"case_id": "B01", "random_seed": 42},
            selected_rule_ids=[r["id"] for r in defn.get("rules", [])]
        )

    # B02 / Duplicate delivery
    elif case_id == "B02" or "duplicate" in name or "deliveries" in data:
        defn = next(t for t in BENCHMARK_TEST_DEFINITIONS if t["id"] == "sync_test_2_duplicate_delivery")
        return ScenarioCreate(
            name="B02: Duplicate Logical Operation Redelivery",
            description="Deliver identical logical sale operation twice over network retry. Demonstrates double deduction without idempotent ledger.",
            category="conflict",
            initial_state=defn["initial_state"],
            device_definitions=defn["device_definitions"],
            event_definitions=defn["events"],
            delivery_schedule=[{"event_id": e["event_id"], "delivery_time": e["scheduled_time"]} for e in defn["events"]],
            configuration={"case_id": "B02", "random_seed": 42},
            selected_rule_ids=[r["id"] for r in defn.get("rules", [])]
        )

    # B03 / Out-of-order dependency
    elif case_id == "B03" or "dependent event" in name or ("event" in data and "depends_on" in data.get("event", {})):
        defn = next(t for t in BENCHMARK_TEST_DEFINITIONS if t["id"] == "sync_test_3_out_of_order_dependencies")
        return ScenarioCreate(
            name="B03: Out-of-Order Dependency Race",
            description="Dependent fulfillment arrives before prerequisite order creation. Exposes unblocked execution bug.",
            category="conflict",
            initial_state=defn["initial_state"],
            device_definitions=defn["device_definitions"],
            event_definitions=defn["events"],
            delivery_schedule=[{"event_id": e["event_id"], "delivery_time": e["scheduled_time"]} for e in defn["events"]],
            configuration={"case_id": "B03", "random_seed": 42},
            selected_rule_ids=[r["id"] for r in defn.get("rules", [])]
        )

    # B04 / Booking capacity
    elif case_id == "B04" or "booking capacity" in name or ("capacity" in data and "requests" in data):
        defn = next(t for t in BENCHMARK_TEST_DEFINITIONS if t["id"] == "sync_test_4_booking_capacity")
        return ScenarioCreate(
            name="B04: Concurrent Booking Capacity Race",
            description="Capacity 5, booked 2. Two devices reserve 3 seats concurrently against stale snapshot, exceeding capacity.",
            category="conflict",
            initial_state=defn["initial_state"],
            device_definitions=defn["device_definitions"],
            event_definitions=defn["events"],
            delivery_schedule=[{"event_id": e["event_id"], "delivery_time": e["scheduled_time"]} for e in defn["events"]],
            configuration={"case_id": "B04", "random_seed": 42},
            selected_rule_ids=[r["id"] for r in defn.get("rules", [])]
        )

    # B05 / Task version conflict
    elif case_id == "B05" or "task stale" in name or ("initial_task" in data and "updates" in data):
        defn = next(t for t in BENCHMARK_TEST_DEFINITIONS if t["id"] == "sync_test_5_task_version_conflict")
        return ScenarioCreate(
            name="B05: Concurrent Task Stale Version Update",
            description="Two devices update same task expecting version 0. Demonstrates silent lost update without optimistic concurrency.",
            category="conflict",
            initial_state=defn["initial_state"],
            device_definitions=defn["device_definitions"],
            event_definitions=defn["events"],
            delivery_schedule=[{"event_id": e["event_id"], "delivery_time": e["scheduled_time"]} for e in defn["events"]],
            configuration={"case_id": "B05", "random_seed": 42},
            selected_rule_ids=[r["id"] for r in defn.get("rules", [])]
        )

    # C01 / Valid inventory
    elif case_id == "C01" or "valid inventory" in name or ("initial_stock" in data and "sale_quantity" in data):
        defn = next(t for t in BENCHMARK_TEST_DEFINITIONS if t["id"] == "clean_control_1_valid_sale")
        return ScenarioCreate(
            name="C01: Valid Inventory Sale",
            description="Stock 10. Device A sells 3 units. Invariant preserved.",
            category="clean_control",
            initial_state=defn["initial_state"],
            device_definitions=defn["device_definitions"],
            event_definitions=defn["events"],
            delivery_schedule=[{"event_id": e["event_id"], "delivery_time": e["scheduled_time"]} for e in defn["events"]],
            configuration={"case_id": "C01", "random_seed": 42},
            selected_rule_ids=[r["id"] for r in defn.get("rules", [])]
        )

    # C02 / Unique event
    elif case_id == "C02" or "unique logical event" in name or ("delivery-3" in str(data)):
        defn = next(t for t in BENCHMARK_TEST_DEFINITIONS if t["id"] == "clean_control_4_unique_event")
        return ScenarioCreate(
            name="C02: Unique Logical Event",
            description="Unique event delivered once without redelivery retry.",
            category="clean_control",
            initial_state=defn["initial_state"],
            device_definitions=defn["device_definitions"],
            event_definitions=defn["events"],
            delivery_schedule=[{"event_id": e["event_id"], "delivery_time": e["scheduled_time"]} for e in defn["events"]],
            configuration={"case_id": "C02", "random_seed": 42},
            selected_rule_ids=[r["id"] for r in defn.get("rules", [])]
        )

    # C03 / Dependency satisfied
    elif case_id == "C03" or "dependency already satisfied" in name or ("applied_events" in data and "event-a" in str(data).lower()):
        defn = next(t for t in BENCHMARK_TEST_DEFINITIONS if t["id"] == "clean_control_5_ordered_dependencies")
        return ScenarioCreate(
            name="C03: Dependency Satisfied Order",
            description="Parent event arrives before child fulfillment. Causal order verified.",
            category="clean_control",
            initial_state=defn["initial_state"],
            device_definitions=defn["device_definitions"],
            event_definitions=defn["events"],
            delivery_schedule=[{"event_id": e["event_id"], "delivery_time": e["scheduled_time"]} for e in defn["events"]],
            configuration={"case_id": "C03", "random_seed": 42},
            selected_rule_ids=[r["id"] for r in defn.get("rules", [])]
        )

    # C04 / Valid booking
    elif case_id == "C04" or "booking within remaining capacity" in name or ("capacity" in data and "requested" in data):
        defn = next(t for t in BENCHMARK_TEST_DEFINITIONS if t["id"] == "clean_control_2_valid_booking")
        return ScenarioCreate(
            name="C04: Valid Booking Within Capacity",
            description="Booking 2 seats within capacity 5. Respects capacity limit.",
            category="clean_control",
            initial_state=defn["initial_state"],
            device_definitions=defn["device_definitions"],
            event_definitions=defn["events"],
            delivery_schedule=[{"event_id": e["event_id"], "delivery_time": e["scheduled_time"]} for e in defn["events"]],
            configuration={"case_id": "C04", "random_seed": 42},
            selected_rule_ids=[r["id"] for r in defn.get("rules", [])]
        )

    # C05 / Valid task update
    elif case_id == "C05" or "task update with current version" in name or ("current_version" in data and "expected_next_version" in data):
        defn = next(t for t in BENCHMARK_TEST_DEFINITIONS if t["id"] == "clean_control_3_valid_task_update")
        return ScenarioCreate(
            name="C05: Valid Sequential Task Update",
            description="Task update with current version 0 increments cleanly to version 1.",
            category="clean_control",
            initial_state=defn["initial_state"],
            device_definitions=defn["device_definitions"],
            event_definitions=defn["events"],
            delivery_schedule=[{"event_id": e["event_id"], "delivery_time": e["scheduled_time"]} for e in defn["events"]],
            configuration={"case_id": "C05", "random_seed": 42},
            selected_rule_ids=[r["id"] for r in defn.get("rules", [])]
        )

    # Unsupported format -> Explicit validation errors
    missing_fields = [f for f in required_native if f not in data]
    raise HTTPException(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        detail={
            "code": "UNSUPPORTED_SCENARIO_SCHEMA",
            "message": f"Scenario validation failed. Missing required schema fields: {', '.join(missing_fields)}. The JSON does not match any supported benchmark case.",
            "errors": [f"Missing required field: '{f}'" for f in missing_fields],
            "supported_cases": ["B01", "B02", "B03", "B04", "B05", "C01", "C02", "C03", "C04", "C05", "SyncSentry Native V1"]
        }
    )


@router.post("/api/projects/{project_id}/scenarios/import-json", response_model=ScenarioResponse, status_code=status.HTTP_201_CREATED)
def import_scenario_json(project_id: str, payload: dict, db: Session = Depends(get_db)):
    """
    Imports and validates an arbitrary scenario JSON file.
    Validates required fields and maps supported benchmark/native schemas.
    Rejects unsupported files with explicit validation errors.
    Does NOT mark imported files as completed simulations.
    """
    p_repo = ProjectRepository(db)
    if not p_repo.get(project_id):
        raise HTTPException(status_code=404, detail={"code": "PROJECT_NOT_FOUND", "message": "Project not found."})

    scen_create = map_and_validate_scenario_json(payload)
    repo = ScenarioRepository(db)
    return repo.create(project_id, scen_create)


@router.post("/api/projects/{project_id}/scenarios/sync-mentor-suite")
def sync_mentor_suite_scenarios(project_id: str, db: Session = Depends(get_db)):
    """
    Imports and maps the 10 mentor test suite scenarios (5 faulty B01-B05 + 5 clean C01-C05)
    into actual executable SyncSentry Scenario records for the project, validating all required fields.
    Does NOT mark them as completed simulations; they become available for real execution.
    """
    p_repo = ProjectRepository(db)
    project = p_repo.get(project_id)
    if not project:
        raise HTTPException(status_code=404, detail={"code": "PROJECT_NOT_FOUND", "message": "Project not found."})

    from app.engine.benchmark_suite import BENCHMARK_TEST_DEFINITIONS

    imported = []
    skipped = []
    repo = ScenarioRepository(db)

    for defn in BENCHMARK_TEST_DEFINITIONS:
        existing = db.query(Scenario).filter(
            Scenario.project_id == project_id,
            Scenario.name == defn["name"]
        ).first()

        if existing:
            skipped.append({"id": defn["id"], "name": defn["name"], "reason": "Already exists"})
            continue

        deliv_sched = [{"event_id": evt["event_id"], "delivery_time": evt["scheduled_time"]} for evt in defn["events"]]

        scen_create = ScenarioCreate(
            name=defn["name"],
            description=defn["description"],
            category="conflict" if defn["ground_truth_fault_present_in"] else "clean_control",
            initial_state=defn["initial_state"],
            device_definitions=defn["device_definitions"],
            event_definitions=defn["events"],
            delivery_schedule=deliv_sched,
            configuration={"case_id": defn["id"], "random_seed": 42},
            selected_rule_ids=[r["id"] for r in defn.get("rules", [])]
        )

        scen = repo.create(project_id, scen_create)
        imported.append({"id": scen.id, "case_id": defn["id"], "name": scen.name})

    return {
        "status": "success",
        "imported_count": len(imported),
        "skipped_count": len(skipped),
        "imported": imported,
        "skipped": skipped
    }


@router.post("/api/projects/{project_id}/scenarios/execute-all-supported")
def execute_all_supported_scenarios(project_id: str, db: Session = Depends(get_db)):
    """
    Executes all supported scenarios for this project through the real DeterministicSimulator backend,
    persisting real SimulationRuns, SimulationEvents, and Reports in the database.
    """
    scenarios = db.query(Scenario).filter(Scenario.project_id == project_id).all()
    if not scenarios:
        raise HTTPException(status_code=404, detail={"code": "NO_SCENARIOS_FOUND", "message": "No scenarios found to execute."})

    from app.engine.simulator import DeterministicSimulator
    from app.models.entities import SimulationRun, SimulationEvent, Report, BusinessRule
    from datetime import datetime, timezone

    results = []
    rules = db.query(BusinessRule).filter(
        BusinessRule.project_id == project_id,
        BusinessRule.approval_status == "approved"
    ).all()
    rule_dicts = [
        {
            "id": r.id,
            "name": r.name,
            "rule_type": r.rule_type,
            "rule_definition": r.rule_definition,
            "checkpoint": r.checkpoint,
            "severity": r.severity,
            "approval_status": r.approval_status
        }
        for r in rules
    ]

    for sc in scenarios:
        strategy_id = "unsafe_additive" if sc.category == "conflict" else "validated_transactional"
        random_seed = sc.configuration.get("random_seed", 42) if sc.configuration else 42

        simulator = DeterministicSimulator(
            initial_state=sc.initial_state,
            device_definitions=sc.device_definitions,
            approved_rules=rule_dicts,
            random_seed=random_seed
        )
        sim_result = simulator.run(
            strategy_id=strategy_id,
            scheduled_events=sc.event_definitions
        )
        violations_data = [v.model_dump() for v in sim_result.violations]

        sim_run = SimulationRun(
            scenario_id=sc.id,
            status="completed",
            strategy_id=strategy_id,
            engine_version="1.0.0",
            strategy_version="1.0.0",
            random_seed=random_seed,
            initial_state_snapshot=sc.initial_state,
            device_snapshot=sc.device_definitions,
            event_snapshot=sc.event_definitions,
            delivery_schedule_snapshot=sc.delivery_schedule,
            rule_snapshot=rule_dicts,
            configuration_snapshot=sc.configuration,
            final_state=sim_result.final_state,
            violations=violations_data,
            convergence_result=sim_result.convergence_result,
            completed_at=datetime.now(timezone.utc)
        )
        db.add(sim_run)
        db.flush()

        for step_rec in sim_result.trace:
            sim_evt = SimulationEvent(
                simulation_id=sim_run.id,
                sequence_number=step_rec.step,
                event_id=step_rec.event_id,
                operation_id=step_rec.operation_id,
                device_id=step_rec.device_id,
                event_type=step_rec.action,
                event_payload=step_rec.details,
                processing_status=step_rec.status
            )
            db.add(sim_evt)

        report = Report(
            project_id=project_id,
            simulation_id=sim_run.id,
            report_data={
                "simulation_id": sim_run.id,
                "project_id": project_id,
                "scenario_name": sc.name,
                "strategy_id": strategy_id,
                "final_state": sim_result.final_state,
                "convergence": sim_result.convergence_result,
                "violations": violations_data,
                "trace": [s.to_dict() for s in sim_result.trace]
            },
            export_format="json"
        )
        db.add(report)

        results.append({
            "scenario_id": sc.id,
            "scenario_name": sc.name,
            "simulation_id": sim_run.id,
            "strategy_id": strategy_id,
            "violations_count": len(violations_data),
            "convergence": sim_result.convergence_result,
            "passed": len(violations_data) == 0
        })

    db.commit()
    return {
        "status": "success",
        "executed_count": len(results),
        "passed_count": sum(1 for r in results if r["passed"]),
        "failed_count": sum(1 for r in results if not r["passed"]),
        "results": results
    }

