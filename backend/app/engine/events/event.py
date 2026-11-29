import uuid
from enum import Enum
from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field

class EventLifecycleState(str, Enum):
    CREATED = "CREATED"
    LOCAL_PENDING = "LOCAL_PENDING"
    DELIVERED = "DELIVERED"
    RECEIVED = "RECEIVED"
    PROCESSING = "PROCESSING"
    ACCEPTED = "ACCEPTED"
    REJECTED = "REJECTED"
    BLOCKED = "BLOCKED"
    WAITING = "WAITING"
    APPLIED = "APPLIED"
    RECONCILED = "RECONCILED"

# Valid state transitions
VALID_TRANSITIONS = {
    EventLifecycleState.CREATED: [EventLifecycleState.LOCAL_PENDING],
    EventLifecycleState.LOCAL_PENDING: [EventLifecycleState.DELIVERED],
    EventLifecycleState.DELIVERED: [EventLifecycleState.RECEIVED],
    EventLifecycleState.RECEIVED: [EventLifecycleState.PROCESSING, EventLifecycleState.BLOCKED, EventLifecycleState.WAITING],
    EventLifecycleState.PROCESSING: [
        EventLifecycleState.ACCEPTED,
        EventLifecycleState.REJECTED,
        EventLifecycleState.BLOCKED,
        EventLifecycleState.WAITING
    ],
    EventLifecycleState.BLOCKED: [EventLifecycleState.PROCESSING, EventLifecycleState.WAITING, EventLifecycleState.REJECTED],
    EventLifecycleState.WAITING: [EventLifecycleState.PROCESSING, EventLifecycleState.BLOCKED, EventLifecycleState.REJECTED],
    EventLifecycleState.ACCEPTED: [EventLifecycleState.APPLIED],
    EventLifecycleState.APPLIED: [EventLifecycleState.RECONCILED],
    EventLifecycleState.REJECTED: [EventLifecycleState.RECONCILED],
    EventLifecycleState.RECONCILED: []  # Terminal state
}

class InvalidStateTransitionError(Exception):
    def __init__(self, current_state: EventLifecycleState, new_state: EventLifecycleState, event_id: str):
        super().__init__(
            f"Invalid event transition from '{current_state}' to '{new_state}' for event '{event_id}'."
        )
        self.current_state = current_state
        self.new_state = new_state
        self.event_id = event_id


class SyncEvent(BaseModel):
    event_id: str = Field(default_factory=lambda: f"evt_{uuid.uuid4().hex[:8]}")
    operation_id: str  # Logical business operation ID
    device_id: str
    entity_type: str  # e.g., "Product"
    entity_id: str    # e.g., "P101"
    operation_type: str = "update"  # "create", "update", "delete", "sale"
    payload: Dict[str, Any]
    base_version: int = 1
    logical_clock: int = 0
    causal_dependencies: List[str] = Field(default_factory=list)
    schema_version: str = "1.0.0"
    created_at: int = 0  # Logical simulation time
    state: EventLifecycleState = EventLifecycleState.CREATED
    retry_count: int = 0
    delivery_priority: int = 0

    def transition_to(self, new_state: EventLifecycleState) -> None:
        """Enforces valid event lifecycle transitions per Section 5."""
        if new_state not in VALID_TRANSITIONS.get(self.state, []):
            raise InvalidStateTransitionError(self.state, new_state, self.event_id)
        self.state = new_state
