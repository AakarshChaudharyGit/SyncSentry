from dataclasses import dataclass

@dataclass(frozen=True)
class SaleEvent:
    event_id: str
    operation_id: str
    device_id: str
    quantity: int

@dataclass
class Inventory:
    quantity: int
