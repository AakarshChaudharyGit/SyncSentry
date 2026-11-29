from abc import ABC, abstractmethod
from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field
from app.engine.events.event import SyncEvent, EventLifecycleState

class ProcessingOutcome(BaseModel):
    event_id: str
    operation_id: str
    processing_status: EventLifecycleState  # ACCEPTED, REJECTED, or APPLIED
    acceptance_status: bool
    applied_changes: Dict[str, Any] = Field(default_factory=dict)
    rejection_reason: Optional[str] = None
    conflict_details: Optional[Dict[str, Any]] = None
    affected_entities: List[str] = Field(default_factory=list)
    idempotency_hit: bool = False


class IdempotencyRecord(BaseModel):
    operation_id: str
    first_event_id: str
    payload_hash: str
    outcome: ProcessingOutcome
    execution_time: int


class StrategyContext:
    def __init__(self, authoritative_state: Dict[str, Any], approved_rules: Optional[List[Dict[str, Any]]] = None):
        self.authoritative_state: Dict[str, Any] = dict(authoritative_state)
        self.approved_rules: List[Dict[str, Any]] = list(approved_rules or [])
        self.idempotency_ledger: Dict[str, IdempotencyRecord] = {}
        self.processed_events: List[str] = []
        self.accepted_operations: List[str] = []
        self.rejected_operations: List[str] = []
        self.lost_operations: List[str] = []
        self.duplicate_deliveries_count: int = 0
        self.out_of_order_events: List[Dict[str, Any]] = []


class BaseSyncStrategy(ABC):
    strategy_id: str = "base"
    name: str = "Base Strategy"
    version: str = "1.0.0"

    @abstractmethod
    def process_event(self, context: StrategyContext, event: SyncEvent, logical_time: int) -> ProcessingOutcome:
        """
        Executes conflict resolution and applies changes if accepted.
        Must transition event state properly:
        RECEIVED -> PROCESSING -> ACCEPTED/REJECTED -> APPLIED
        """
        pass
