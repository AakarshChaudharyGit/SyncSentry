from .models import SaleEvent

def process_event(
    current_quantity: int,
    event: SaleEvent,
    processed_operation_ids: set[str],
) -> tuple[int, str]:
    """Apply a logical operation at most once using operation_id.

    event_id identifies a delivery/message; operation_id identifies the business action.
    A redelivery may have a new event_id but the same operation_id.
    """
    if event.operation_id in processed_operation_ids:
        return current_quantity, "DUPLICATE_IGNORED"

    processed_operation_ids.add(event.operation_id)

    if event.quantity > current_quantity:
        return current_quantity, "REJECTED_INSUFFICIENT_INVENTORY"

    return current_quantity - event.quantity, "ACCEPTED"
