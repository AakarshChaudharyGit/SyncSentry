from .models import Inventory, SaleEvent

def last_write_wins_merge(device_snapshots: list[tuple[str, int]]) -> Inventory:
    """Naive snapshot merge: the last supplied snapshot wins.

    This can lose another device's update because it replaces the whole value.
    """
    if not device_snapshots:
        raise ValueError("At least one snapshot is required")
    _, final_quantity = device_snapshots[-1]
    return Inventory(quantity=final_quantity)

def unsafe_additive_merge(initial_quantity: int, events: list[SaleEvent]) -> Inventory:
    """Naively subtract every delivered sale, without validating available stock."""
    quantity = initial_quantity
    for event in events:
        quantity -= event.quantity
    return Inventory(quantity=quantity)

def validated_transactional_processing(
    initial_quantity: int, events: list[SaleEvent]
) -> tuple[Inventory, list[dict]]:
    """Apply each sale only if enough stock remains."""
    inventory = Inventory(quantity=initial_quantity)
    results = []
    for event in events:
        if event.quantity <= inventory.quantity:
            inventory.quantity -= event.quantity
            results.append({"event_id": event.event_id, "status": "ACCEPTED"})
        else:
            results.append({"event_id": event.event_id, "status": "REJECTED",
                            "reason": "INSUFFICIENT_INVENTORY"})
    return inventory, results
