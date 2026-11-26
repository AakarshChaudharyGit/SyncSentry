from app.engine.events.event import SyncEvent, EventLifecycleState
from app.engine.strategies.base import BaseSyncStrategy, StrategyContext, ProcessingOutcome

class UnsafeAdditiveMergeStrategy(BaseSyncStrategy):
    strategy_id: str = "unsafe_additive"
    name: str = "Unsafe Additive Merge"
    version: str = "1.0.0"

    def process_event(self, context: StrategyContext, event: SyncEvent, logical_time: int) -> ProcessingOutcome:
        # Event is in RECEIVED state; transition to PROCESSING
        event.transition_to(EventLifecycleState.PROCESSING)

        entity_id = event.entity_id
        if "products" not in context.authoritative_state:
            context.authoritative_state["products"] = {}
        if entity_id not in context.authoritative_state["products"]:
            context.authoritative_state["products"][entity_id] = {"stock": 0}

        current_stock = context.authoritative_state["products"][entity_id].get("stock", 0)
        delta = event.payload.get("delta", 0)

        # Unsafe additive: applies delta blindly without checking invariants or limits
        new_stock = current_stock + delta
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
