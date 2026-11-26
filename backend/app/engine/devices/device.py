from typing import Dict, Any, List, Optional
from app.engine.events.event import SyncEvent, EventLifecycleState

class Device:
    def __init__(self, device_id: str, name: str, initial_state: Optional[Dict[str, Any]] = None):
        self.device_id = device_id
        self.name = name
        self.is_online = False
        self.local_state = dict(initial_state or {})
        self.pending_outbox: List[SyncEvent] = []
        self.reconciled_history: List[Dict[str, Any]] = []

    def record_offline_operation(
        self,
        operation_id: str,
        entity_type: str,
        entity_id: str,
        operation_type: str,
        payload: Dict[str, Any],
        logical_time: int,
        causal_dependencies: Optional[List[str]] = None,
        base_version: int = 1
    ) -> SyncEvent:
        """
        Device creates an event and records it locally.
        State transitions: CREATED -> LOCAL_PENDING.
        Updates device local state optimistically.
        """
        event = SyncEvent(
            operation_id=operation_id,
            device_id=self.device_id,
            entity_type=entity_type,
            entity_id=entity_id,
            operation_type=operation_type,
            payload=payload,
            base_version=base_version,
            logical_clock=logical_time,
            causal_dependencies=causal_dependencies or [],
            created_at=logical_time,
            state=EventLifecycleState.CREATED
        )

        # Optimistic local update
        if entity_type == "Product":
            current_stock = self.local_state.get("stock", 0)
            delta = payload.get("delta", 0)
            self.local_state["stock"] = current_stock + delta

        # Transition to LOCAL_PENDING
        event.transition_to(EventLifecycleState.LOCAL_PENDING)
        self.pending_outbox.append(event)
        return event

    def reconcile_authoritative_state(self, authoritative_state: Dict[str, Any], operation_outcome: Dict[str, Any]) -> None:
        """
        Reconciles the device state with the authoritative central state.
        Transitions pending operations to RECONCILED.
        """
        self.reconciled_history.append(operation_outcome)
        # Device adopts the authoritative view after synchronization
        self.local_state = dict(authoritative_state)
