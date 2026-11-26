import pytest
from app.engine.simulator import DeterministicSimulator
from app.engine.replay.replay_engine import ReplayEngine
from app.engine.events.event import SyncEvent, EventLifecycleState, InvalidStateTransitionError

@pytest.fixture
def inventory_initial_state():
    return {
        "products": {
            "P101": {
                "name": "Laptop",
                "stock": 10
            }
        }
    }

@pytest.fixture
def inventory_devices():
    return [
        {"id": "device_a", "name": "Device A (Field Store)", "initial_state": {"stock": 10}},
        {"id": "device_b", "name": "Device B (Warehouse)", "initial_state": {"stock": 10}}
    ]

@pytest.fixture
def inventory_rules():
    return [
        {
            "id": "rule_non_negative_stock",
            "name": "Non-negative inventory",
            "rule_type": "non_negative",
            "rule_definition": {"field": "stock"},
            "checkpoint": "after_commit",
            "severity": "critical",
            "approval_status": "approved"
        },
        {
            "id": "rule_accounting",
            "name": "Exactly-once operation accounting",
            "rule_type": "exactly_once",
            "rule_definition": {},
            "checkpoint": "final_convergence",
            "severity": "critical",
            "approval_status": "approved"
        }
    ]

# -------------------------------------------------------------
# Demonstration 1: Lost Update under Naive Last-Write-Wins
# -------------------------------------------------------------
def test_demo_1_lost_update_naive_lww(inventory_initial_state, inventory_devices, inventory_rules):
    # Device A sells 7 (local view becomes 3)
    # Device B sells 5 (local view becomes 5)
    events = [
        {
            "event_id": "evt_sale_a",
            "operation_id": "op_sale_a",
            "device_id": "device_a",
            "scheduled_time": 100,
            "payload": {"delta": -7, "quantity": 7, "local_snapshot": 3}
        },
        {
            "event_id": "evt_sale_b",
            "operation_id": "op_sale_b",
            "device_id": "device_b",
            "scheduled_time": 200,
            "payload": {"delta": -5, "quantity": 5, "local_snapshot": 5}
        }
    ]

    sim = DeterministicSimulator(
        initial_state=inventory_initial_state,
        device_definitions=inventory_devices,
        approved_rules=inventory_rules,
        random_seed=42
    )
    result = sim.run(strategy_id="naive_lww", scheduled_events=events)

    # In Naive LWW, Device B's snapshot (5) overwrote Device A's snapshot (3)
    # Final stock became 5 (meaning 5 laptops appear in stock instead of 10 - 7 - 5)
    # Device A's operation was lost from transaction accounting!
    assert result.final_state["products"]["P101"]["stock"] == 5
    assert "op_sale_a" in result.lost_operations
    assert any(v.violation_type == "lost_update" for v in result.violations)

# -------------------------------------------------------------
# Demonstration 2: Negative Inventory under Unsafe Additive Merge
# -------------------------------------------------------------
def test_demo_2_negative_inventory_unsafe_additive(inventory_initial_state, inventory_devices, inventory_rules):
    # Both sales applied additively without constraint validation: 10 - 7 - 5 = -2
    events = [
        {
            "event_id": "evt_sale_a",
            "operation_id": "op_sale_a",
            "device_id": "device_a",
            "scheduled_time": 100,
            "payload": {"delta": -7, "quantity": 7}
        },
        {
            "event_id": "evt_sale_b",
            "operation_id": "op_sale_b",
            "device_id": "device_b",
            "scheduled_time": 200,
            "payload": {"delta": -5, "quantity": 5}
        }
    ]

    sim = DeterministicSimulator(
        initial_state=inventory_initial_state,
        device_definitions=inventory_devices,
        approved_rules=inventory_rules,
        random_seed=42
    )
    result = sim.run(strategy_id="unsafe_additive", scheduled_events=events)

    # Stock dropped to -2
    assert result.final_state["products"]["P101"]["stock"] == -2
    # Invariant engine detected negative stock violation
    negative_stock_violations = [v for v in result.violations if v.violation_type == "negative_inventory"]
    assert len(negative_stock_violations) > 0
    assert result.convergence_result == "converged_with_violations"

# -------------------------------------------------------------
# Demonstration 3: Validated Transactional Processing (Both Orders)
# -------------------------------------------------------------
def test_demo_3a_transactional_acceptance_and_rejection_order_1(inventory_initial_state, inventory_devices, inventory_rules):
    # Order 1: Sale of 7 arrives first at t=100, Sale of 5 arrives second at t=200
    events = [
        {
            "event_id": "evt_sale_a",
            "operation_id": "op_sale_a",
            "device_id": "device_a",
            "scheduled_time": 100,
            "payload": {"delta": -7, "quantity": 7}
        },
        {
            "event_id": "evt_sale_b",
            "operation_id": "op_sale_b",
            "device_id": "device_b",
            "scheduled_time": 200,
            "payload": {"delta": -5, "quantity": 5}
        }
    ]

    sim = DeterministicSimulator(
        initial_state=inventory_initial_state,
        device_definitions=inventory_devices,
        approved_rules=inventory_rules,
        random_seed=42
    )
    result = sim.run(strategy_id="validated_transactional", scheduled_events=events)

    # Sale of 7 ACCEPTED, stock becomes 3
    # Sale of 5 REJECTED due to insufficient stock (requested 5, available 3)
    # Final stock remains 3
    assert result.final_state["products"]["P101"]["stock"] == 3
    assert "op_sale_a" in result.accepted_operations
    assert "op_sale_b" in result.rejected_operations
    # No negative stock violations
    assert not any(v.violation_type == "negative_inventory" for v in result.violations)

def test_demo_3b_transactional_acceptance_and_rejection_order_2(inventory_initial_state, inventory_devices, inventory_rules):
    # Order 2: Sale of 5 arrives first at t=100, Sale of 7 arrives second at t=200
    events = [
        {
            "event_id": "evt_sale_b",
            "operation_id": "op_sale_b",
            "device_id": "device_b",
            "scheduled_time": 100,
            "payload": {"delta": -5, "quantity": 5}
        },
        {
            "event_id": "evt_sale_a",
            "operation_id": "op_sale_a",
            "device_id": "device_a",
            "scheduled_time": 200,
            "payload": {"delta": -7, "quantity": 7}
        }
    ]

    sim = DeterministicSimulator(
        initial_state=inventory_initial_state,
        device_definitions=inventory_devices,
        approved_rules=inventory_rules,
        random_seed=42
    )
    result = sim.run(strategy_id="validated_transactional", scheduled_events=events)

    # Sale of 5 ACCEPTED, stock becomes 5
    # Sale of 7 REJECTED (requested 7, available 5)
    # Final stock remains 5
    assert result.final_state["products"]["P101"]["stock"] == 5
    assert "op_sale_b" in result.accepted_operations
    assert "op_sale_a" in result.rejected_operations
    assert not any(v.violation_type == "negative_inventory" for v in result.violations)

# -------------------------------------------------------------
# Demonstration 4: Duplicate Delivery without Duplicate Business Effect
# -------------------------------------------------------------
def test_demo_4_duplicate_delivery_idempotency(inventory_initial_state, inventory_devices, inventory_rules):
    # Device A sells 7. Due to network retry, the same event is delivered twice.
    events = [
        {
            "event_id": "evt_sale_a_1",
            "operation_id": "op_sale_a",
            "device_id": "device_a",
            "scheduled_time": 100,
            "payload": {"delta": -7, "quantity": 7}
        },
        {
            "event_id": "evt_sale_a_retry",
            "operation_id": "op_sale_a",
            "device_id": "device_a",
            "scheduled_time": 150,
            "payload": {"delta": -7, "quantity": 7}
        }
    ]

    sim = DeterministicSimulator(
        initial_state=inventory_initial_state,
        device_definitions=inventory_devices,
        approved_rules=inventory_rules,
        random_seed=42
    )
    result = sim.run(strategy_id="idempotent_validated_transactional", scheduled_events=events)

    # Exactly-once business effect: 10 - 7 = 3 (NOT 10 - 7 - 7 = -4!)
    assert result.final_state["products"]["P101"]["stock"] == 3
    assert result.duplicate_deliveries_count == 1
    assert len(result.accepted_operations) == 1
    assert result.convergence_result == "converged_clean"

# -------------------------------------------------------------
# Demonstration 5: Missing Causal Dependencies
# -------------------------------------------------------------
def test_demo_5_missing_causal_dependencies(inventory_initial_state, inventory_devices, inventory_rules):
    # Event references a preceding event that was not delivered
    events = [
        {
            "event_id": "evt_child",
            "operation_id": "op_child",
            "device_id": "device_a",
            "scheduled_time": 100,
            "causal_dependencies": ["evt_parent_missing"],
            "payload": {"delta": -2, "quantity": 2}
        }
    ]

    sim = DeterministicSimulator(
        initial_state=inventory_initial_state,
        device_definitions=inventory_devices,
        approved_rules=inventory_rules,
        random_seed=42
    )
    result = sim.run(strategy_id="validated_transactional", scheduled_events=events)

    # Missing causal dependency causes operation to be rejected safely
    assert "op_child" in result.rejected_operations
    # State unmodified
    assert result.final_state["products"]["P101"]["stock"] == 10

# -------------------------------------------------------------
# Demonstration 6: Exact Deterministic Replay
# -------------------------------------------------------------
def test_demo_6_exact_deterministic_replay(inventory_initial_state, inventory_devices, inventory_rules):
    events = [
        {
            "event_id": "evt_sale_a",
            "operation_id": "op_sale_a",
            "device_id": "device_a",
            "scheduled_time": 100,
            "payload": {"delta": -7, "quantity": 7}
        },
        {
            "event_id": "evt_sale_b",
            "operation_id": "op_sale_b",
            "device_id": "device_b",
            "scheduled_time": 200,
            "payload": {"delta": -5, "quantity": 5}
        }
    ]

    # Original simulation run
    sim1 = DeterministicSimulator(
        initial_state=inventory_initial_state,
        device_definitions=inventory_devices,
        approved_rules=inventory_rules,
        random_seed=999
    )
    original_result = sim1.run(strategy_id="validated_transactional", scheduled_events=events)

    # Replay simulation run using saved snapshots
    replay_result = ReplayEngine.replay_simulation(
        initial_state_snapshot=inventory_initial_state,
        device_snapshot=inventory_devices,
        event_snapshot=events,
        rule_snapshot=inventory_rules,
        strategy_id="validated_transactional",
        random_seed=999
    )

    # Verify exact match
    is_exact, differences = ReplayEngine.verify_exact_match(original_result, replay_result)
    assert is_exact is True
    assert len(differences) == 0
    assert original_result.final_state == replay_result.final_state

# -------------------------------------------------------------
# Event Lifecycle Validation Test
# -------------------------------------------------------------
def test_event_lifecycle_invalid_transition():
    event = SyncEvent(
        operation_id="op_1",
        device_id="dev_1",
        entity_type="Product",
        entity_id="P101",
        payload={"delta": -1}
    )
    assert event.state == EventLifecycleState.CREATED

    # Cannot transition directly from CREATED to ACCEPTED without processing
    with pytest.raises(InvalidStateTransitionError):
        event.transition_to(EventLifecycleState.ACCEPTED)
