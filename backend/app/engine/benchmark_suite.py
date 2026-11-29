"""
SyncSentry Benchmark Test Suite - 5 Core Synchronization Error Categories
Implements real backend execution for:
1. Concurrent Inventory Sales (Test 1)
2. Duplicate Event Delivery (Test 2)
3. Out-of-Order Dependencies (Test 3)
4. Booking Capacity Conflict (Test 4)
5. Concurrent Task Version Conflict (Test 5)
"""

from typing import Dict, Any, List
from app.engine.simulator import DeterministicSimulator, SimulationResult
from app.engine.replay.replay_engine import ReplayEngine

BENCHMARK_TEST_DEFINITIONS = [
    {
        "id": "sync_test_1_concurrent_inventory",
        "category": "Concurrent Inventory Sales",
        "name": "Test 1: Concurrent Inventory Sales",
        "description": "Initial stock 10. Device A sells 7, Device B sells 5 offline. Under unsafe merge, stock drops to -2. Under LWW, an update is lost. Under Validated Transactional, stock is preserved >= 0 (Device A accepted, Device B rejected, final stock = 3).",
        "expected_invariant": "Inventory must remain >= 0 (Stock >= 0)",
        "ground_truth_fault_present_in": ["unsafe_additive", "naive_lww"],
        "ground_truth_repaired_in": ["validated_transactional"],
        "default_strategy": "unsafe_additive",
        "repaired_strategy": "validated_transactional",
        "initial_state": {
            "products": {
                "P101": {"name": "Laptop", "stock": 10}
            }
        },
        "device_definitions": [
            {"id": "device_a", "name": "Device A (Field Store)", "initial_state": {"stock": 10}},
            {"id": "device_b", "name": "Device B (Warehouse Store)", "initial_state": {"stock": 10}}
        ],
        "events": [
            {
                "event_id": "evt_sale_a",
                "operation_id": "op_sale_a",
                "device_id": "device_a",
                "scheduled_time": 100,
                "entity_type": "Product",
                "entity_id": "P101",
                "payload": {"delta": -7, "quantity": 7, "local_snapshot": 3}
            },
            {
                "event_id": "evt_sale_b",
                "operation_id": "op_sale_b",
                "device_id": "device_b",
                "scheduled_time": 200,
                "entity_type": "Product",
                "entity_id": "P101",
                "payload": {"delta": -5, "quantity": 5, "local_snapshot": 5}
            }
        ],
        "rules": [
            {
                "id": "rule_inv_non_negative",
                "name": "Inventory Non-Negative",
                "rule_type": "non_negative",
                "rule_definition": {"field": "stock", "minimum": 0, "entity": "Product"},
                "checkpoint": "after_commit",
                "severity": "critical",
                "approval_status": "approved",
                "source_file": "inventory_service.py",
                "start_line": 24,
                "evidence": "def process_sale(laptop_id, quantity): stock -= quantity"
            }
        ]
    },
    {
        "id": "sync_test_2_duplicate_delivery",
        "category": "Duplicate Event Delivery",
        "name": "Test 2: Duplicate Event Delivery",
        "description": "Deliver the same logical sale operation (op_sale_dup) more than once due to network retry. Unwrapped strategy double-deducts. Idempotent wrapper processes operation exactly once.",
        "expected_invariant": "Exactly once application: operation applied only once regardless of redelivery",
        "ground_truth_fault_present_in": ["validated_transactional"],  # without idempotent wrapper, double deducts
        "ground_truth_repaired_in": ["idempotent_wrapper"],
        "default_strategy": "validated_transactional",
        "repaired_strategy": "idempotent_wrapper",
        "initial_state": {
            "products": {
                "P101": {"name": "Laptop", "stock": 10}
            }
        },
        "device_definitions": [
            {"id": "device_a", "name": "Device A (Retail POS)", "initial_state": {"stock": 10}}
        ],
        "events": [
            {
                "event_id": "evt_sale_first",
                "operation_id": "op_sale_dup",
                "device_id": "device_a",
                "scheduled_time": 100,
                "entity_type": "Product",
                "entity_id": "P101",
                "payload": {"delta": -4, "quantity": 4}
            },
            {
                "event_id": "evt_sale_retry",
                "operation_id": "op_sale_dup",
                "device_id": "device_a",
                "scheduled_time": 150,
                "entity_type": "Product",
                "entity_id": "P101",
                "payload": {"delta": -4, "quantity": 4}
            }
        ],
        "rules": [
            {
                "id": "rule_stock_exact",
                "name": "Exactly-Once Operation Processing",
                "rule_type": "exactly_once",
                "rule_definition": {"field": "operation_id"},
                "checkpoint": "after_commit",
                "severity": "critical",
                "approval_status": "approved",
                "source_file": "sync_receiver.py",
                "start_line": 42,
                "evidence": "on_event_received(evt): apply_operation(evt.op_id, evt.payload)"
            }
        ]
    },
    {
        "id": "sync_test_3_out_of_order_dependencies",
        "category": "Out-of-Order Dependencies",
        "name": "Test 3: Out-of-Order Dependencies",
        "description": "Deliver a dependent event before its causal prerequisite. Demonstrates the dependent event is placed in BLOCKED/WAITING state rather than permanently rejected.",
        "expected_invariant": "Causal Dependency Preservation: Dependent events wait for parent before execution",
        "ground_truth_fault_present_in": ["unsafe_additive"],
        "ground_truth_repaired_in": ["validated_transactional"],
        "default_strategy": "unsafe_additive",
        "repaired_strategy": "validated_transactional",
        "initial_state": {
            "products": {
                "P101": {"name": "Laptop", "stock": 10}
            }
        },
        "device_definitions": [
            {"id": "device_a", "name": "Device A", "initial_state": {"stock": 10}}
        ],
        "events": [
            {
                "event_id": "evt_child_fulfillment",
                "operation_id": "op_fulfill_order",
                "device_id": "device_a",
                "scheduled_time": 100,
                "entity_type": "Product",
                "entity_id": "P101",
                "causal_dependencies": ["evt_parent_order"],
                "payload": {"delta": -2, "quantity": 2}
            },
            {
                "event_id": "evt_parent_order",
                "operation_id": "op_create_order",
                "device_id": "device_a",
                "scheduled_time": 200,
                "entity_type": "Product",
                "entity_id": "P101",
                "payload": {"delta": 0, "quantity": 0}
            }
        ],
        "rules": [
            {
                "id": "rule_causal_order",
                "name": "Causal Dependency Preservation",
                "rule_type": "causal_dependency",
                "rule_definition": {"field": "causal_dependencies"},
                "checkpoint": "after_commit",
                "severity": "critical",
                "approval_status": "approved",
                "source_file": "order_pipeline.py",
                "start_line": 55,
                "evidence": "verify_causal_dependencies(event.causal_dependencies)"
            }
        ]
    },
    {
        "id": "sync_test_4_booking_capacity",
        "category": "Booking Capacity Conflict",
        "name": "Test 4: Booking Capacity Conflict",
        "description": "Initial max capacity: 5 confirmed seats. Device A reserves 4 seats, Device B reserves 3 seats concurrently. Confirmed bookings must never exceed defined capacity.",
        "expected_invariant": "Confirmed bookings must remain <= capacity (5)",
        "ground_truth_fault_present_in": ["unsafe_additive"],
        "ground_truth_repaired_in": ["validated_transactional"],
        "default_strategy": "unsafe_additive",
        "repaired_strategy": "validated_transactional",
        "initial_state": {
            "bookings": {
                "FLIGHT-702": {"name": "Flight 702", "confirmed_seats": 0, "max_capacity": 5}
            }
        },
        "device_definitions": [
            {"id": "device_agent_1", "name": "Agent Tablet 1"},
            {"id": "device_agent_2", "name": "Agent Tablet 2"}
        ],
        "events": [
            {
                "event_id": "evt_book_1",
                "operation_id": "op_book_4",
                "device_id": "device_agent_1",
                "scheduled_time": 100,
                "entity_type": "Booking",
                "entity_id": "FLIGHT-702",
                "payload": {"seats": 4, "quantity": 4}
            },
            {
                "event_id": "evt_book_2",
                "operation_id": "op_book_3",
                "device_id": "device_agent_2",
                "scheduled_time": 200,
                "entity_type": "Booking",
                "entity_id": "FLIGHT-702",
                "payload": {"seats": 3, "quantity": 3}
            }
        ],
        "rules": [
            {
                "id": "rule_booking_capacity",
                "name": "Booking Capacity Limit",
                "rule_type": "numeric_maximum",
                "rule_definition": {"field": "confirmed_seats", "maximum": 5, "entity": "Booking"},
                "checkpoint": "after_commit",
                "severity": "critical",
                "approval_status": "approved",
                "source_file": "reservation_service.py",
                "start_line": 88,
                "evidence": "if confirmed_seats + requested > max_capacity: reject()"
            }
        ]
    },
    {
        "id": "sync_test_5_task_version_conflict",
        "category": "Concurrent Task Version Conflict",
        "name": "Test 5: Concurrent Task Version Conflict",
        "description": "Two devices modify the same task using the same expected base version 1. First valid operation succeeds. Stale update is detected and does not silently overwrite the latest state.",
        "expected_invariant": "Optimistic Concurrency: Stale update rejected to prevent silent overwrite",
        "ground_truth_fault_present_in": ["naive_lww"],
        "ground_truth_repaired_in": ["validated_transactional"],
        "default_strategy": "naive_lww",
        "repaired_strategy": "validated_transactional",
        "initial_state": {
            "tasks": {
                "TASK-10": {"title": "Initial Task", "version": 1, "status": "todo"}
            }
        },
        "device_definitions": [
            {"id": "device_user_a", "name": "Device A (Desktop)"},
            {"id": "device_user_b", "name": "Device B (Mobile)"}
        ],
        "events": [
            {
                "event_id": "evt_task_edit_a",
                "operation_id": "op_task_edit_a",
                "device_id": "device_user_a",
                "scheduled_time": 100,
                "entity_type": "Task",
                "entity_id": "TASK-10",
                "base_version": 1,
                "payload": {
                    "expected_version": 1,
                    "updates": {"title": "Task Edited by Device A", "status": "in_progress"},
                    "local_snapshot": {"title": "Task Edited by Device A", "version": 2}
                }
            },
            {
                "event_id": "evt_task_edit_b",
                "operation_id": "op_task_edit_b",
                "device_id": "device_user_b",
                "scheduled_time": 200,
                "entity_type": "Task",
                "entity_id": "TASK-10",
                "base_version": 1,
                "payload": {
                    "expected_version": 1,
                    "updates": {"title": "Task Edited by Device B (Conflicting)", "status": "done"},
                    "local_snapshot": {"title": "Task Edited by Device B (Conflicting)", "version": 2}
                }
            }
        ],
        "rules": [
            {
                "id": "rule_task_optimistic",
                "name": "Preserve Task Operations",
                "rule_type": "exactly_once",
                "rule_definition": {"field": "version", "entity": "Task"},
                "checkpoint": "final_convergence",
                "severity": "critical",
                "approval_status": "approved",
                "source_file": "task_repository.py",
                "start_line": 104,
                "evidence": "UPDATE tasks SET version = version + 1 WHERE id = :id AND version = :expected_version"
            }
        ]
    },
    # Clean Control Examples (Phase 3.F & Phase 4) - valid cases that should NOT be reported as faults
    {
        "id": "clean_control_1_valid_sale",
        "category": "Clean Control Cases",
        "name": "Clean Control 1: Valid Inventory Sale",
        "description": "Stock 10. Device A sells 3 units. Well within inventory limit. Must be cleanly accepted with zero invariant violations.",
        "expected_invariant": "Inventory >= 0 (Consistently preserved)",
        "ground_truth_fault_present_in": [],
        "ground_truth_repaired_in": ["validated_transactional"],
        "default_strategy": "validated_transactional",
        "repaired_strategy": "validated_transactional",
        "initial_state": {
            "products": {
                "P101": {"name": "Laptop", "stock": 10}
            }
        },
        "device_definitions": [
            {"id": "device_a", "name": "Device A (POS)", "initial_state": {"stock": 10}}
        ],
        "events": [
            {
                "event_id": "evt_clean_sale",
                "operation_id": "op_clean_sale_3",
                "device_id": "device_a",
                "scheduled_time": 100,
                "entity_type": "Product",
                "entity_id": "P101",
                "payload": {"delta": -3, "quantity": 3}
            }
        ],
        "rules": [
            {
                "id": "rule_inv_non_negative",
                "name": "Inventory Non-Negative",
                "rule_type": "non_negative",
                "rule_definition": {"field": "stock", "minimum": 0, "entity": "Product"},
                "checkpoint": "after_commit",
                "severity": "critical",
                "approval_status": "approved",
                "source_file": "inventory_service.py",
                "start_line": 24,
                "evidence": "def process_sale(laptop_id, quantity): stock -= quantity"
            }
        ]
    },
    {
        "id": "clean_control_2_valid_booking",
        "category": "Clean Control Cases",
        "name": "Clean Control 2: Valid Booking Within Capacity",
        "description": "Max capacity 5. Device A reserves 2 seats. Capacity preserved at 2/5 confirmed. Must pass without violation.",
        "expected_invariant": "Confirmed seats <= 5 (Capacity maintained)",
        "ground_truth_fault_present_in": [],
        "ground_truth_repaired_in": ["validated_transactional"],
        "default_strategy": "validated_transactional",
        "repaired_strategy": "validated_transactional",
        "initial_state": {
            "bookings": {
                "FLIGHT-702": {"name": "Flight 702", "confirmed_seats": 0, "max_capacity": 5}
            }
        },
        "device_definitions": [
            {"id": "device_agent_1", "name": "Agent Tablet 1"}
        ],
        "events": [
            {
                "event_id": "evt_clean_booking",
                "operation_id": "op_clean_book_2",
                "device_id": "device_agent_1",
                "scheduled_time": 100,
                "entity_type": "Booking",
                "entity_id": "FLIGHT-702",
                "payload": {"seats": 2, "quantity": 2}
            }
        ],
        "rules": [
            {
                "id": "rule_booking_capacity",
                "name": "Booking Capacity Limit",
                "rule_type": "numeric_maximum",
                "rule_definition": {"field": "confirmed_seats", "maximum": 5, "entity": "Booking"},
                "checkpoint": "after_commit",
                "severity": "critical",
                "approval_status": "approved",
                "source_file": "reservation_service.py",
                "start_line": 88,
                "evidence": "if confirmed_seats + requested > max_capacity: reject()"
            }
        ]
    },
    {
        "id": "clean_control_3_valid_task_update",
        "category": "Clean Control Cases",
        "name": "Clean Control 3: Valid Sequential Task Update",
        "description": "Task version 1 updated with matching expected version 1. Increments cleanly to version 2 without stale conflict.",
        "expected_invariant": "Optimistic Concurrency (Clean update accepted)",
        "ground_truth_fault_present_in": [],
        "ground_truth_repaired_in": ["validated_transactional"],
        "default_strategy": "validated_transactional",
        "repaired_strategy": "validated_transactional",
        "initial_state": {
            "tasks": {
                "TASK-10": {"title": "Initial Task", "version": 1, "status": "todo"}
            }
        },
        "device_definitions": [
            {"id": "device_user_a", "name": "Device A (Desktop)"}
        ],
        "events": [
            {
                "event_id": "evt_clean_task_edit",
                "operation_id": "op_clean_task_edit",
                "device_id": "device_user_a",
                "scheduled_time": 100,
                "entity_type": "Task",
                "entity_id": "TASK-10",
                "base_version": 1,
                "payload": {
                    "expected_version": 1,
                    "updates": {"title": "Updated Task Title", "status": "in_progress"}
                }
            }
        ],
        "rules": [
            {
                "id": "rule_task_optimistic",
                "name": "Preserve Task Operations",
                "rule_type": "exactly_once",
                "rule_definition": {"field": "version", "entity": "Task"},
                "checkpoint": "final_convergence",
                "severity": "critical",
                "approval_status": "approved",
                "source_file": "task_repository.py",
                "start_line": 104,
                "evidence": "UPDATE tasks SET version = version + 1 WHERE id = :id AND version = :expected_version"
            }
        ]
    },
    {
        "id": "clean_control_4_unique_event",
        "category": "Clean Control Cases",
        "name": "Clean Control 4: Unique Event Processed Once",
        "description": "Unique operation delivered exactly once. Passes through Idempotent Ledger and transactional commit cleanly.",
        "expected_invariant": "Exactly once application (Clean single execution)",
        "ground_truth_fault_present_in": [],
        "ground_truth_repaired_in": ["idempotent_wrapper"],
        "default_strategy": "idempotent_wrapper",
        "repaired_strategy": "idempotent_wrapper",
        "initial_state": {
            "products": {
                "P101": {"name": "Laptop", "stock": 10}
            }
        },
        "device_definitions": [
            {"id": "device_a", "name": "Device A", "initial_state": {"stock": 10}}
        ],
        "events": [
            {
                "event_id": "evt_unique_1",
                "operation_id": "op_unique_1",
                "device_id": "device_a",
                "scheduled_time": 100,
                "entity_type": "Product",
                "entity_id": "P101",
                "payload": {"delta": -2, "quantity": 2}
            }
        ],
        "rules": [
            {
                "id": "rule_stock_exact",
                "name": "Exactly-Once Operation Processing",
                "rule_type": "exactly_once",
                "rule_definition": {"field": "operation_id"},
                "checkpoint": "after_commit",
                "severity": "critical",
                "approval_status": "approved",
                "source_file": "sync_receiver.py",
                "start_line": 42,
                "evidence": "on_event_received(evt): apply_operation(evt.op_id, evt.payload)"
            }
        ]
    },
    {
        "id": "clean_control_5_ordered_dependencies",
        "category": "Clean Control Cases",
        "name": "Clean Control 5: Valid Causal Order",
        "description": "Parent order creation event arrives before child fulfillment event. Both events accepted in causal sequence without block.",
        "expected_invariant": "Causal Ordering (Dependencies satisfied)",
        "ground_truth_fault_present_in": [],
        "ground_truth_repaired_in": ["validated_transactional"],
        "default_strategy": "validated_transactional",
        "repaired_strategy": "validated_transactional",
        "initial_state": {
            "products": {
                "P101": {"name": "Laptop", "stock": 10}
            }
        },
        "device_definitions": [
            {"id": "device_a", "name": "Device A", "initial_state": {"stock": 10}}
        ],
        "events": [
            {
                "event_id": "evt_parent_order_clean",
                "operation_id": "op_create_order_clean",
                "device_id": "device_a",
                "scheduled_time": 100,
                "entity_type": "Product",
                "entity_id": "P101",
                "payload": {"delta": 0, "quantity": 0}
            },
            {
                "event_id": "evt_child_fulfillment_clean",
                "operation_id": "op_fulfill_order_clean",
                "device_id": "device_a",
                "scheduled_time": 200,
                "entity_type": "Product",
                "entity_id": "P101",
                "causal_dependencies": ["evt_parent_order_clean"],
                "payload": {"delta": -2, "quantity": 2}
            }
        ],
        "rules": [
            {
                "id": "rule_causal_order",
                "name": "Causal Dependency Preservation",
                "rule_type": "causal_dependency",
                "rule_definition": {"field": "causal_dependencies"},
                "checkpoint": "after_commit",
                "severity": "critical",
                "approval_status": "approved",
                "source_file": "order_pipeline.py",
                "start_line": 55,
                "evidence": "verify_causal_dependencies(event.causal_dependencies)"
            }
        ]
    }
]


class BenchmarkSuiteRunner:
    @staticmethod
    def get_test_definitions() -> List[Dict[str, Any]]:
        return BENCHMARK_TEST_DEFINITIONS

    @staticmethod
    def execute_test(test_id: str, strategy_id: str = None, random_seed: int = 42) -> Dict[str, Any]:
        """
        Executes a controlled benchmark test through the real DeterministicSimulator backend.
        Returns verifiable results, traces, violations, and replay status.
        """
        test_def = next((t for t in BENCHMARK_TEST_DEFINITIONS if t["id"] == test_id), None)
        if not test_def:
            raise ValueError(f"Unknown test id '{test_id}'")

        active_strategy = strategy_id or test_def["default_strategy"]

        simulator = DeterministicSimulator(
            initial_state=test_def["initial_state"],
            device_definitions=test_def["device_definitions"],
            approved_rules=test_def["rules"],
            random_seed=random_seed
        )

        sim_result = simulator.run(
            strategy_id=active_strategy,
            scheduled_events=test_def["events"]
        )

        # Ground truth evaluation
        is_known_fault = active_strategy in test_def["ground_truth_fault_present_in"]
        violations_count = len(sim_result.violations)

        # True Positive: Fault was known and detected
        # False Positive: No fault expected, but violation reported
        # False Negative: Fault expected, but not detected
        # True Negative: No fault expected, and none detected
        if is_known_fault:
            true_positive = violations_count > 0 or len(sim_result.rejected_operations) > 0 or len(sim_result.lost_operations) > 0
            false_negative = not true_positive
            false_positive = False
            true_negative = False
        else:
            false_positive = violations_count > 0
            true_negative = violations_count == 0
            true_positive = False
            false_negative = False

        # Execute replay to verify determinism
        replay_result = ReplayEngine.replay_simulation(
            initial_state_snapshot=test_def["initial_state"],
            device_snapshot=test_def["device_definitions"],
            event_snapshot=test_def["events"],
            rule_snapshot=test_def["rules"],
            strategy_id=active_strategy,
            random_seed=random_seed
        )
        is_exact, differences = ReplayEngine.verify_exact_match(sim_result, replay_result)

        return {
            "test_id": test_def["id"],
            "test_name": test_def["name"],
            "category": test_def["category"],
            "strategy_id": active_strategy,
            "random_seed": random_seed,
            "initial_state": sim_result.initial_state,
            "final_state": sim_result.final_state,
            "replay_final_state": replay_result.final_state,
            "violations": [v.model_dump() for v in sim_result.violations],
            "convergence_result": sim_result.convergence_result,
            "accepted_operations": sim_result.accepted_operations,
            "rejected_operations": sim_result.rejected_operations,
            "lost_operations": sim_result.lost_operations,
            "duplicate_deliveries_count": sim_result.duplicate_deliveries_count,
            "trace": [t.to_dict() for t in sim_result.trace],
            "replay_trace": [t.to_dict() for t in replay_result.trace],
            "is_known_fault": is_known_fault,
            "true_positive": true_positive,
            "false_positive": false_positive,
            "false_negative": false_negative,
            "true_negative": true_negative,
            "replay_verified": is_exact,
            "replay_differences": differences,
            "original_run_id": f"orig_{test_def['id']}_{random_seed}",
            "replay_run_id": f"repl_{test_def['id']}_{random_seed}",
            "source_evidence_ref": test_def.get("rules", [{}])[0].get("source_file", "unavailable") if test_def.get("rules") else "unavailable"
        }
