from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.entities import Scenario, SimulationRun, SimulationEvent, BusinessRule, Report
from app.engine.simulator import DeterministicSimulator
from app.engine.replay.replay_engine import ReplayEngine
from app.schemas.schemas import (
    SimulationRunCreate, SimulationRunResponse, SimulationTraceResponse,
    SimulationTraceStep, ReplayRequest, CompareRequest, CompareResponse
)

router = APIRouter(tags=["simulations"])

@router.post("/api/scenarios/{scenario_id}/simulations", response_model=SimulationRunResponse, status_code=status.HTTP_201_CREATED)
def run_simulation(scenario_id: str, data: SimulationRunCreate, db: Session = Depends(get_db)):
    scenario = db.query(Scenario).filter(Scenario.id == scenario_id).first()
    if not scenario:
        raise HTTPException(status_code=404, detail={"code": "SCENARIO_NOT_FOUND", "message": "Scenario not found."})

    # Fetch approved rules for this project
    rules = db.query(BusinessRule).filter(
        BusinessRule.project_id == scenario.project_id,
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

    random_seed = data.random_seed or 42

    # Instantiate deterministic simulator
    simulator = DeterministicSimulator(
        initial_state=scenario.initial_state,
        device_definitions=scenario.device_definitions,
        approved_rules=rule_dicts,
        random_seed=random_seed
    )

    # Execute simulation
    sim_result = simulator.run(
        strategy_id=data.strategy_id,
        scheduled_events=scenario.event_definitions
    )

    # Convert violations to serializable dicts
    violations_data = [v.model_dump() for v in sim_result.violations]

    # Persist SimulationRun
    sim_run = SimulationRun(
        scenario_id=scenario_id,
        status="completed",
        strategy_id=data.strategy_id,
        engine_version="1.0.0",
        strategy_version="1.0.0",
        random_seed=random_seed,
        initial_state_snapshot=scenario.initial_state,
        device_snapshot=scenario.device_definitions,
        event_snapshot=scenario.event_definitions,
        delivery_schedule_snapshot=scenario.delivery_schedule,
        rule_snapshot=rule_dicts,
        configuration_snapshot=scenario.configuration,
        final_state=sim_result.final_state,
        violations=violations_data,
        convergence_result=sim_result.convergence_result,
        completed_at=datetime.now(timezone.utc)
    )
    db.add(sim_run)
    db.flush()

    # Persist simulation trace events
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

    # Auto-generate report
    report_content = {
        "simulation_id": sim_run.id,
        "project_id": scenario.project_id,
        "scenario_name": scenario.name,
        "strategy_id": data.strategy_id,
        "final_state": sim_result.final_state,
        "convergence": sim_result.convergence_result,
        "violations": violations_data,
        "trace": [s.to_dict() for s in sim_result.trace]
    }
    report = Report(
        project_id=scenario.project_id,
        simulation_id=sim_run.id,
        report_data=report_content,
        export_format="json"
    )
    db.add(report)

    db.commit()
    db.refresh(sim_run)
    return sim_run


@router.get("/api/simulations/{simulation_id}", response_model=SimulationRunResponse)
def get_simulation(simulation_id: str, db: Session = Depends(get_db)):
    sim = db.query(SimulationRun).filter(SimulationRun.id == simulation_id).first()
    if not sim:
        raise HTTPException(status_code=404, detail={"code": "SIMULATION_NOT_FOUND", "message": "Simulation not found."})
    return sim


@router.get("/api/simulations/{simulation_id}/events", response_model=SimulationTraceResponse)
def get_simulation_events(simulation_id: str, db: Session = Depends(get_db)):
    sim = db.query(SimulationRun).filter(SimulationRun.id == simulation_id).first()
    if not sim:
        raise HTTPException(status_code=404, detail={"code": "SIMULATION_NOT_FOUND", "message": "Simulation not found."})

    events = db.query(SimulationEvent).filter(SimulationEvent.simulation_id == simulation_id).order_by(SimulationEvent.sequence_number.asc()).all()

    trace_steps = [
        SimulationTraceStep(
            step=e.sequence_number,
            logical_time=e.sequence_number * 50,
            event_id=e.event_id,
            operation_id=e.operation_id,
            device_id=e.device_id,
            action=e.event_type,
            status=e.processing_status,
            details=e.event_payload or {}
        )
        for e in events
    ]
    return SimulationTraceResponse(simulation_id=simulation_id, trace=trace_steps)


@router.post("/api/simulations/{simulation_id}/replay", response_model=SimulationRunResponse, status_code=status.HTTP_201_CREATED)
def replay_simulation(simulation_id: str, req: ReplayRequest, db: Session = Depends(get_db)):
    orig = db.query(SimulationRun).filter(SimulationRun.id == simulation_id).first()
    if not orig:
        raise HTTPException(status_code=404, detail={"code": "SIMULATION_NOT_FOUND", "message": "Original simulation not found."})

    strategy_id = req.strategy_id or orig.strategy_id

    # Execute replay using exact saved snapshots
    sim_result = ReplayEngine.replay_simulation(
        initial_state_snapshot=orig.initial_state_snapshot,
        device_snapshot=orig.device_snapshot,
        event_snapshot=orig.event_snapshot,
        rule_snapshot=orig.rule_snapshot,
        strategy_id=strategy_id,
        random_seed=orig.random_seed
    )

    violations_data = [v.model_dump() for v in sim_result.violations]

    # Create new replay SimulationRun linked to original
    replay_run = SimulationRun(
        scenario_id=orig.scenario_id,
        status="completed",
        strategy_id=strategy_id,
        engine_version=orig.engine_version,
        strategy_version=orig.strategy_version,
        random_seed=orig.random_seed,
        initial_state_snapshot=orig.initial_state_snapshot,
        device_snapshot=orig.device_snapshot,
        event_snapshot=orig.event_snapshot,
        delivery_schedule_snapshot=orig.delivery_schedule_snapshot,
        rule_snapshot=orig.rule_snapshot,
        configuration_snapshot=orig.configuration_snapshot,
        final_state=sim_result.final_state,
        violations=violations_data,
        convergence_result=sim_result.convergence_result,
        replay_of_simulation_id=orig.id,
        completed_at=datetime.now(timezone.utc)
    )
    db.add(replay_run)
    db.flush()

    for step_rec in sim_result.trace:
        sim_evt = SimulationEvent(
            simulation_id=replay_run.id,
            sequence_number=step_rec.step,
            event_id=step_rec.event_id,
            operation_id=step_rec.operation_id,
            device_id=step_rec.device_id,
            event_type=step_rec.action,
            event_payload=step_rec.details,
            processing_status=step_rec.status
        )
        db.add(sim_evt)

    db.commit()
    db.refresh(replay_run)
    return replay_run


@router.post("/api/simulations/{simulation_id}/compare", response_model=CompareResponse)
def compare_simulations(simulation_id: str, req: CompareRequest, db: Session = Depends(get_db)):
    sim_a = db.query(SimulationRun).filter(SimulationRun.id == simulation_id).first()
    sim_b = db.query(SimulationRun).filter(SimulationRun.id == req.compare_with_simulation_id).first()

    if not sim_a or not sim_b:
        raise HTTPException(status_code=404, detail={"code": "SIMULATION_NOT_FOUND", "message": "One or both simulations not found."})

    diffs = {
        "strategy_a": sim_a.strategy_id,
        "strategy_b": sim_b.strategy_id,
        "final_state_a": sim_a.final_state,
        "final_state_b": sim_b.final_state,
        "violations_a_count": len(sim_a.violations or []),
        "violations_b_count": len(sim_b.violations or []),
        "convergence_a": sim_a.convergence_result,
        "convergence_b": sim_b.convergence_result,
        "state_identical": sim_a.final_state == sim_b.final_state
    }

    return CompareResponse(
        simulation_a=sim_a,
        simulation_b=sim_b,
        differences=diffs
    )
