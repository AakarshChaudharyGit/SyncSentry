from app.engine.events.event import SyncEvent, EventLifecycleState
from app.engine.strategies.base import BaseSyncStrategy, StrategyContext, ProcessingOutcome

class NaiveLastWriteWinsStrategy(BaseSyncStrategy):
    strategy_id: str = "naive_lww"
    name: str = "Naive Last-Write-Wins"
    version: str = "1.0.0"

    def process_event(self, context: StrategyContext, event: SyncEvent, logical_time: int) -> ProcessingOutcome:
        # Event is in RECEIVED state; transition to PROCESSING
        event.transition_to(EventLifecycleState.PROCESSING)

        entity_id = event.entity_id
        current_entity_state = context.authoritative_state.get("products", {}).get(entity_id, {})

        # In Naive LWW, devices send their local snapshot view
        # or overwrites state based on who arrives last without transactional accounting.
        # Payload may contain 'local_snapshot' or 'delta'
        snapshot_val = event.payload.get("local_snapshot")
        if snapshot_val is not None:
            # Overwrite snapshot blindly
            applied_stock = snapshot_val
        else:
            delta = event.payload.get("delta", 0)
            applied_stock = current_entity_state.get("stock", 0) + delta

        # Apply snapshot overwrite
        if "products" not in context.authoritative_state:
            context.authoritative_state["products"] = {}
        if entity_id not in context.authoritative_state["products"]:
            context.authoritative_state["products"][entity_id] = {}

        context.authoritative_state["products"][entity_id]["stock"] = applied_stock
        context.authoritative_state["products"][entity_id]["last_device"] = event.device_id
        context.authoritative_state["products"][entity_id]["last_operation_id"] = event.operation_id

        # Mark accepted and applied
        event.transition_to(EventLifecycleState.ACCEPTED)
        event.transition_to(EventLifecycleState.APPLIED)

        # In Naive LWW snapshot merging, earlier operations that were overwritten without being combined
        # are detected as lost operations!
        if len(context.accepted_operations) > 0 and snapshot_val is not None:
            # The earlier accepted operation was overwritten by this snapshot!
            context.lost_operations.append(context.accepted_operations[-1])

        context.accepted_operations.append(event.operation_id)
        context.processed_events.append(event.event_id)

        return ProcessingOutcome(
            event_id=event.event_id,
            operation_id=event.operation_id,
            processing_status=EventLifecycleState.APPLIED,
            acceptance_status=True,
            applied_changes={"stock": applied_stock},
            affected_entities=[f"Product:{entity_id}"]
        )
