import json
import hashlib
from typing import Dict, Any
from app.engine.events.event import SyncEvent, EventLifecycleState
from app.engine.strategies.base import BaseSyncStrategy, StrategyContext, ProcessingOutcome, IdempotencyRecord

class IdempotentProcessingWrapper(BaseSyncStrategy):
    """
    Wraps any underlying synchronization strategy with an idempotency ledger
    and duplicate detection layer.
    """
    def __init__(self, inner_strategy: BaseSyncStrategy):
        self.inner_strategy = inner_strategy
        self.strategy_id = f"idempotent_{inner_strategy.strategy_id}"
        self.name = f"Idempotent {inner_strategy.name}"
        self.version = inner_strategy.version

    def _hash_payload(self, payload: Dict[str, Any]) -> str:
        serialized = json.dumps(payload, sort_keys=True)
        return hashlib.sha256(serialized.encode("utf-8")).hexdigest()

    def process_event(self, context: StrategyContext, event: SyncEvent, logical_time: int) -> ProcessingOutcome:
        op_id = event.operation_id
        current_hash = self._hash_payload(event.payload)

        # Check idempotency ledger
        if op_id in context.idempotency_ledger:
            record = context.idempotency_ledger[op_id]
            context.duplicate_deliveries_count += 1

            # Check for idempotency payload conflict
            if record.payload_hash != current_hash:
                # Same operation ID with different payload!
                event.transition_to(EventLifecycleState.PROCESSING)
                event.transition_to(EventLifecycleState.REJECTED)
                return ProcessingOutcome(
                    event_id=event.event_id,
                    operation_id=op_id,
                    processing_status=EventLifecycleState.REJECTED,
                    acceptance_status=False,
                    rejection_reason=f"Idempotency conflict: operation '{op_id}' was previously processed with a different payload.",
                    conflict_details={
                        "original_event_id": record.first_event_id,
                        "conflict_type": "payload_mismatch"
                    },
                    affected_entities=[f"Product:{event.entity_id}"],
                    idempotency_hit=True
                )

            # Legitimate duplicate delivery of the exact same operation
            # Return original outcome without re-applying business effect
            event.transition_to(EventLifecycleState.PROCESSING)
            if record.outcome.acceptance_status:
                event.transition_to(EventLifecycleState.ACCEPTED)
                event.transition_to(EventLifecycleState.APPLIED)
            else:
                event.transition_to(EventLifecycleState.REJECTED)

            return ProcessingOutcome(
                event_id=event.event_id,
                operation_id=op_id,
                processing_status=event.state,
                acceptance_status=record.outcome.acceptance_status,
                applied_changes={},  # Exactly once: no repeated side-effects!
                rejection_reason=record.outcome.rejection_reason,
                conflict_details={"original_event_id": record.first_event_id, "duplicate_delivery": True},
                affected_entities=record.outcome.affected_entities,
                idempotency_hit=True
            )

        # First time seeing this operation_id -> delegate to inner strategy
        outcome = self.inner_strategy.process_event(context, event, logical_time)

        # Record in idempotency ledger
        context.idempotency_ledger[op_id] = IdempotencyRecord(
            operation_id=op_id,
            first_event_id=event.event_id,
            payload_hash=current_hash,
            outcome=outcome,
            execution_time=logical_time
        )

        return outcome
