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
            # Out-of-order dependency: Mark as BLOCKED / WAITING rather than permanently rejected
            rejection_reason = f"Prerequisite dependency missing: {', '.join(missing_deps)}. Event placed in WAITING / BLOCKED state."
            event.transition_to(EventLifecycleState.BLOCKED)
            context.rejected_operations.append(event.operation_id)
            context.processed_events.append(event.event_id)
            return ProcessingOutcome(
                event_id=event.event_id,
                operation_id=event.operation_id,
                processing_status=EventLifecycleState.BLOCKED,
                acceptance_status=False,
                rejection_reason=rejection_reason,
                conflict_details={"missing_dependencies": missing_deps, "state": "BLOCKED", "resumable": True},
                affected_entities=[f"Product:{event.entity_id}"]
            )

        # 2. Validate transaction against authoritative business constraints
        entity_id = event.entity_id
        entity_type = event.entity_type or "Product"

        # Special handling for Task Version Conflict (optimistic concurrency / stale version check)
        if entity_type == "Task" or "version" in event.payload or event.base_version > 1:
            tasks = context.authoritative_state.setdefault("tasks", {})
            current_task = tasks.get(entity_id, {"title": "Task", "version": 1, "status": "open"})
            expected_version = event.payload.get("expected_version", event.base_version)
            current_version = current_task.get("version", 1)

            if expected_version != current_version:
                rejection_reason = f"Stale update conflict on Task {entity_id}: expected version {expected_version}, but authoritative version is {current_version}."
                event.transition_to(EventLifecycleState.REJECTED)
                context.rejected_operations.append(event.operation_id)
                context.processed_events.append(event.event_id)
                return ProcessingOutcome(
                    event_id=event.event_id,
                    operation_id=event.operation_id,
                    processing_status=EventLifecycleState.REJECTED,
                    acceptance_status=False,
                    rejection_reason=rejection_reason,
                    conflict_details={"expected_version": expected_version, "current_version": current_version, "conflict": "stale_version"},
                    affected_entities=[f"Task:{entity_id}"]
                )

            # Valid version -> apply update and bump version
            new_version = current_version + 1
            updated_task = {**current_task, **event.payload.get("updates", {}), "version": new_version}
            context.authoritative_state["tasks"][entity_id] = updated_task
            event.transition_to(EventLifecycleState.ACCEPTED)
            event.transition_to(EventLifecycleState.APPLIED)
            context.accepted_operations.append(event.operation_id)
            context.processed_events.append(event.event_id)
            return ProcessingOutcome(
                event_id=event.event_id,
                operation_id=event.operation_id,
                processing_status=EventLifecycleState.APPLIED,
                acceptance_status=True,
                applied_changes=updated_task,
                affected_entities=[f"Task:{entity_id}"]
            )

        # Handling for Booking Capacity Conflict
        if entity_type == "Booking" or "capacity" in context.authoritative_state.get("bookings", {}).get(entity_id, {}):
            bookings = context.authoritative_state.setdefault("bookings", {})
            booking_res = bookings.setdefault(entity_id, {"confirmed_seats": 0, "max_capacity": 5})
            requested_seats = event.payload.get("seats", event.payload.get("quantity", 1))
            current_seats = booking_res.get("confirmed_seats", 0)
            capacity = booking_res.get("max_capacity", 5)

            if current_seats + requested_seats > capacity:
                rejection_reason = f"Capacity exceeded for Booking {entity_id}: requested {requested_seats} seat(s), but only {capacity - current_seats} of {capacity} remaining."
                event.transition_to(EventLifecycleState.REJECTED)
                context.rejected_operations.append(event.operation_id)
                context.processed_events.append(event.event_id)
                return ProcessingOutcome(
                    event_id=event.event_id,
                    operation_id=event.operation_id,
                    processing_status=EventLifecycleState.REJECTED,
                    acceptance_status=False,
                    rejection_reason=rejection_reason,
                    conflict_details={"requested_seats": requested_seats, "available": capacity - current_seats, "max_capacity": capacity},
                    affected_entities=[f"Booking:{entity_id}"]
                )

            booking_res["confirmed_seats"] = current_seats + requested_seats
            event.transition_to(EventLifecycleState.ACCEPTED)
            event.transition_to(EventLifecycleState.APPLIED)
            context.accepted_operations.append(event.operation_id)
            context.processed_events.append(event.event_id)
            return ProcessingOutcome(
                event_id=event.event_id,
                operation_id=event.operation_id,
                processing_status=EventLifecycleState.APPLIED,
                acceptance_status=True,
                applied_changes={"confirmed_seats": booking_res["confirmed_seats"]},
                affected_entities=[f"Booking:{entity_id}"]
            )

        # Standard Product Stock Inventory Handling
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
