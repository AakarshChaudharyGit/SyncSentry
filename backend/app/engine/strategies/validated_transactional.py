from app.engine.events.event import SyncEvent, EventLifecycleState
from app.engine.strategies.base import BaseSyncStrategy, StrategyContext, ProcessingOutcome

class ValidatedTransactionalStrategy(BaseSyncStrategy):
    strategy_id: str = "validated_transactional"
    name: str = "Validated Transactional Processing"
    version: str = "1.0.0"

    def process_event(self, context: StrategyContext, event: SyncEvent, logical_time: int) -> ProcessingOutcome:
        # Event is in RECEIVED state; transition to PROCESSING
        event.transition_to(EventLifecycleState.PROCESSING)

        # 1. Verify causal dependencies
        missing_deps = [dep for dep in event.causal_dependencies if dep not in context.processed_events]
        if missing_deps:
            rejection_reason = f"Missing causal dependencies: {', '.join(missing_deps)}"
            event.transition_to(EventLifecycleState.REJECTED)
            context.rejected_operations.append(event.operation_id)
            context.processed_events.append(event.event_id)
            return ProcessingOutcome(
                event_id=event.event_id,
                operation_id=event.operation_id,
                processing_status=EventLifecycleState.REJECTED,
                acceptance_status=False,
                rejection_reason=rejection_reason,
                conflict_details={"missing_dependencies": missing_deps},
                affected_entities=[f"Product:{event.entity_id}"]
            )

        # 2. Validate transaction against authoritative business constraints
        entity_id = event.entity_id
        if "products" not in context.authoritative_state:
            context.authoritative_state["products"] = {}
        if entity_id not in context.authoritative_state["products"]:
            context.authoritative_state["products"][entity_id] = {"stock": 0}

        current_stock = context.authoritative_state["products"][entity_id].get("stock", 0)
        delta = event.payload.get("delta", 0)
        quantity = abs(delta) if delta < 0 else event.payload.get("quantity", 0)

        # Check stock rule
        new_stock = current_stock + delta
        if new_stock < 0:
            rejection_reason = f"Insufficient stock: requested {quantity}, available {current_stock}"
            event.transition_to(EventLifecycleState.REJECTED)
            context.rejected_operations.append(event.operation_id)
            context.processed_events.append(event.event_id)

            return ProcessingOutcome(
                event_id=event.event_id,
                operation_id=event.operation_id,
                processing_status=EventLifecycleState.REJECTED,
                acceptance_status=False,
                rejection_reason=rejection_reason,
                conflict_details={"available_stock": current_stock, "requested": quantity},
                affected_entities=[f"Product:{entity_id}"]
            )

        # 3. Constraint satisfied -> ACCEPT and APPLY atomically
        context.authoritative_state["products"][entity_id]["stock"] = new_stock
        event.transition_to(EventLifecycleState.ACCEPTED)
        event.transition_to(EventLifecycleState.APPLIED)

        context.accepted_operations.append(event.operation_id)
        context.processed_events.append(event.event_id)

        return ProcessingOutcome(
            event_id=event.event_id,
            operation_id=event.operation_id,
            processing_status=EventLifecycleState.APPLIED,
            acceptance_status=True,
            applied_changes={"stock": new_stock, "delta": delta},
            affected_entities=[f"Product:{entity_id}"]
        )
