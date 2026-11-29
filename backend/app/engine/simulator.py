import copy
import random
from typing import Dict, Any, List, Optional
from app.engine.events.event import SyncEvent, EventLifecycleState
from app.engine.devices.device import Device
from app.engine.strategies.base import BaseSyncStrategy, StrategyContext, ProcessingOutcome
from app.engine.strategies.naive_lww import NaiveLastWriteWinsStrategy
from app.engine.strategies.unsafe_additive import UnsafeAdditiveMergeStrategy
from app.engine.strategies.validated_transactional import ValidatedTransactionalStrategy
from app.engine.strategies.idempotent_wrapper import IdempotentProcessingWrapper
from app.engine.invariants.evaluator import InvariantEngine, InvariantViolation

class SimulationStepRecord:
    def __init__(
        self,
        step: int,
        logical_time: int,
        event_id: str,
        operation_id: str,
        device_id: str,
        action: str,
        status: str,
        details: Dict[str, Any],
        previous_state: Dict[str, Any],
        resulting_state: Dict[str, Any],
        explanation: str
    ):
        self.step = step
        self.logical_time = logical_time
        self.event_id = event_id
        self.operation_id = operation_id
        self.device_id = device_id
        self.action = action
        self.status = status
        self.details = details
        self.previous_state = copy.deepcopy(previous_state)
        self.resulting_state = copy.deepcopy(resulting_state)
        self.explanation = explanation

    def to_dict(self) -> Dict[str, Any]:
        return {
            "step": self.step,
            "logical_time": self.logical_time,
            "event_id": self.event_id,
            "operation_id": self.operation_id,
            "device_id": self.device_id,
            "action": self.action,
            "status": self.status,
            "details": self.details,
            "previous_state": self.previous_state,
            "resulting_state": self.resulting_state,
            "explanation": self.explanation
        }


class SimulationResult:
    def __init__(
        self,
        strategy_id: str,
        random_seed: int,
        initial_state: Dict[str, Any],
        final_state: Dict[str, Any],
        device_states: Dict[str, Dict[str, Any]],
        trace: List[SimulationStepRecord],
        violations: List[InvariantViolation],
        convergence_result: str,
        accepted_operations: List[str],
        rejected_operations: List[str],
        lost_operations: List[str],
        duplicate_deliveries_count: int
    ):
        self.strategy_id = strategy_id
        self.random_seed = random_seed
        self.initial_state = initial_state
        self.final_state = final_state
        self.device_states = device_states
        self.trace = trace
        self.violations = violations
        self.convergence_result = convergence_result
        self.accepted_operations = accepted_operations
        self.rejected_operations = rejected_operations
        self.lost_operations = lost_operations
        self.duplicate_deliveries_count = duplicate_deliveries_count


class DeterministicSimulator:
    def __init__(
        self,
        initial_state: Dict[str, Any],
        device_definitions: List[Dict[str, Any]],
        approved_rules: Optional[List[Dict[str, Any]]] = None,
        random_seed: int = 42
    ):
        self.initial_state = copy.deepcopy(initial_state)
        self.authoritative_state = copy.deepcopy(initial_state)
        self.approved_rules = list(approved_rules or [])
        self.random_seed = random_seed
        self.rng = random.Random(random_seed)

        # Initialize devices
        self.devices: Dict[str, Device] = {}
        for d_def in device_definitions:
            d_id = d_def["id"]
            d_name = d_def.get("name", d_id)
            # Offline devices start with a copy of initial product stock
            initial_dev_state = d_def.get("initial_state", copy.deepcopy(initial_state.get("products", {}).get("P101", {})))
            self.devices[d_id] = Device(device_id=d_id, name=d_name, initial_state=initial_dev_state)

        self.invariant_engine = InvariantEngine(self.approved_rules)

    def _get_strategy(self, strategy_id: str) -> BaseSyncStrategy:
        if strategy_id == "naive_lww":
            return NaiveLastWriteWinsStrategy()
        elif strategy_id == "unsafe_additive":
            return UnsafeAdditiveMergeStrategy()
        elif strategy_id == "validated_transactional":
            return ValidatedTransactionalStrategy()
        elif strategy_id.startswith("idempotent_"):
            inner_id = strategy_id.replace("idempotent_", "")
            inner = self._get_strategy(inner_id)
            return IdempotentProcessingWrapper(inner)
        elif strategy_id == "idempotent_wrapper":
            return IdempotentProcessingWrapper(ValidatedTransactionalStrategy())
        else:
            return ValidatedTransactionalStrategy()

    def run(
        self,
        strategy_id: str,
        scheduled_events: List[Dict[str, Any]]
    ) -> SimulationResult:
        """
        Executes a deterministic discrete-event simulation run.
        """
        strategy = self._get_strategy(strategy_id)
        context = StrategyContext(
            authoritative_state=self.authoritative_state,
            approved_rules=self.approved_rules
        )

        trace: List[SimulationStepRecord] = []
        all_violations: List[InvariantViolation] = []
        step_counter = 0

        # Sort scheduled events by deterministic ordering:
        # 1. Scheduled delivery time
        # 2. Delivery priority
        # 3. Sequence number / index
        # 4. Event ID as stable tie-breaker
        sorted_events = sorted(
            scheduled_events,
            key=lambda e: (
                e.get("scheduled_time", 0),
                e.get("priority", 0),
                e.get("sequence_number", 0),
                e.get("event_id", "")
            )
        )

        # Phase 1: Device Offline Creation
        for item in sorted_events:
            step_counter += 1
            d_id = item["device_id"]
            device = self.devices.get(d_id)
            prev_dev_state = copy.deepcopy(device.local_state if device else {})

            # Device records offline operation
            event = SyncEvent(
                event_id=item["event_id"],
                operation_id=item["operation_id"],
                device_id=d_id,
                entity_type=item.get("entity_type", "Product"),
                entity_id=item.get("entity_id", "P101"),
                operation_type=item.get("operation_type", "sale"),
                payload=item.get("payload", {}),
                base_version=item.get("base_version", 1),
                logical_clock=item.get("scheduled_time", 0),
                causal_dependencies=item.get("causal_dependencies", []),
                created_at=item.get("scheduled_time", 0),
                state=EventLifecycleState.CREATED
            )

            if device:
                # Optimistic offline update on device
                delta = event.payload.get("delta", 0)
                device.local_state["stock"] = device.local_state.get("stock", 10) + delta
                event.transition_to(EventLifecycleState.LOCAL_PENDING)

            trace.append(SimulationStepRecord(
                step=step_counter,
                logical_time=item.get("scheduled_time", 0),
                event_id=event.event_id,
                operation_id=event.operation_id,
                device_id=d_id,
                action="OFFLINE_SALE_RECORDED",
                status=event.state.value,
                details={"delta": event.payload.get("delta"), "local_stock": device.local_state.get("stock") if device else None},
                previous_state={"device_stock": prev_dev_state.get("stock")},
                resulting_state={"device_stock": device.local_state.get("stock") if device else None},
                explanation=f"Device {d_id} recorded offline operation {event.operation_id} (delta {event.payload.get('delta')})."
            ))

        # Phase 2: Network Delivery and Authoritative Processing
        for item in sorted_events:
            step_counter += 1
            d_id = item["device_id"]
            event_id = item["event_id"]
            op_id = item["operation_id"]
            logical_time = item.get("scheduled_time", 0)

            event = SyncEvent(
                event_id=event_id,
                operation_id=op_id,
                device_id=d_id,
                entity_type=item.get("entity_type", "Product"),
                entity_id=item.get("entity_id", "P101"),
                operation_type=item.get("operation_type", "sale"),
                payload=item.get("payload", {}),
                base_version=item.get("base_version", 1),
                logical_clock=logical_time,
                causal_dependencies=item.get("causal_dependencies", []),
                created_at=logical_time,
                state=EventLifecycleState.LOCAL_PENDING
            )

            # 1. Delivery
            event.transition_to(EventLifecycleState.DELIVERED)
            event.transition_to(EventLifecycleState.RECEIVED)

            prev_auth_state = copy.deepcopy(context.authoritative_state)

            # 2. Process via selected strategy
            if event.causal_dependencies:
                missing = [d for d in event.causal_dependencies if d not in context.processed_events]
                if missing:
                    context.out_of_order_events.append({"event_id": event.event_id, "missing": missing[0]})

            outcome = strategy.process_event(context, event, logical_time)

            # 3. Check invariants at after_commit checkpoint
            step_violations = self.invariant_engine.evaluate(
                checkpoint="after_commit",
                authoritative_state=context.authoritative_state,
                step_number=step_counter,
                context_data={
                    "lost_operations": context.lost_operations,
                    "accepted_operations": context.accepted_operations,
                    "rejected_operations": context.rejected_operations,
                    "out_of_order_events": context.out_of_order_events
                }
            )
            all_violations.extend(step_violations)

            action_desc = "ACCEPTED_AND_APPLIED" if outcome.acceptance_status else "TRANSACTION_REJECTED"
            trace.append(SimulationStepRecord(
                step=step_counter,
                logical_time=logical_time,
                event_id=event_id,
                operation_id=op_id,
                device_id=d_id,
                action=action_desc,
                status=outcome.processing_status.value,
                details={
                    "acceptance": outcome.acceptance_status,
                    "applied": outcome.applied_changes,
                    "rejection_reason": outcome.rejection_reason,
                    "idempotency_hit": outcome.idempotency_hit
                },
                previous_state=prev_auth_state,
                resulting_state=copy.deepcopy(context.authoritative_state),
                explanation=outcome.rejection_reason or f"Operation {op_id} applied: stock is now {context.authoritative_state.get('products', {}).get('P101', {}).get('stock')}."
            ))

        # Phase 3: Quiescence & Device Reconciliation
        step_counter += 1
        for d_id, device in self.devices.items():
            device.reconcile_authoritative_state(
                authoritative_state=context.authoritative_state.get("products", {}).get("P101", {}),
                operation_outcome={"status": "reconciled"}
            )

        # Invariants at quiescence / final_convergence checkpoint
        quiescence_violations = self.invariant_engine.evaluate(
            checkpoint="final_convergence",
            authoritative_state=context.authoritative_state,
            step_number=step_counter,
            context_data={
                "lost_operations": context.lost_operations,
                "accepted_operations": context.accepted_operations
            }
        )
        all_violations.extend(quiescence_violations)

        # Enrich all violations with event sequence summary and trace context
        trace_summary = [
            {
                "step": t.step,
                "logical_time": t.logical_time,
                "event_id": t.event_id,
                "operation_id": t.operation_id,
                "device_id": t.device_id,
                "action": t.action,
                "status": t.status,
                "explanation": t.explanation
            }
            for t in trace
        ]
        for v in all_violations:
            if not v.event_sequence:
                v.event_sequence = trace_summary
            if not v.relevant_event_ids:
                v.relevant_event_ids = [t.event_id for t in trace if t.action != "OFFLINE_SALE_RECORDED"]
            if not v.device_ids:
                v.device_ids = list(self.devices.keys())

        # Attach source file and evidence location when available
        for v in all_violations:
            rule_match = next((r for r in self.approved_rules if r.get("id") == v.rule_id or r.get("name") == v.rule_name), None)
            if rule_match and rule_match.get("source_file"):
                v.source_file = rule_match.get("source_file")
                v.line_number = rule_match.get("start_line")
            elif not v.source_file:
                # Explicitly indicate when source file was not pinpointed via static AST
                v.source_file = "Evidence location not available in static AST"

        # Convergence analysis
        # Check if devices reached expected consistent view
        auth_stock = context.authoritative_state.get("products", {}).get("P101", {}).get("stock")
        devices_converged = all(d.local_state.get("stock") == auth_stock for d in self.devices.values())

        if not devices_converged:
            convergence_result = "diverged"
        elif len(all_violations) > 0:
            convergence_result = "converged_with_violations"
        else:
            convergence_result = "converged_clean"

        return SimulationResult(
            strategy_id=strategy_id,
            random_seed=self.random_seed,
            initial_state=self.initial_state,
            final_state=context.authoritative_state,
            device_states={d_id: d.local_state for d_id, d in self.devices.items()},
            trace=trace,
            violations=all_violations,
            convergence_result=convergence_result,
            accepted_operations=context.accepted_operations,
            rejected_operations=context.rejected_operations,
            lost_operations=context.lost_operations,
            duplicate_deliveries_count=context.duplicate_deliveries_count
        )
