"""Corrected reference: deduplicates by stable logical operation ID."""
def process_deliveries(initial_stock, deliveries):
    stock = initial_stock
    seen_operation_ids = set()
    for event in deliveries:
        operation_id = event['operation_id']
        if operation_id in seen_operation_ids:
            continue
        seen_operation_ids.add(operation_id)
        stock -= event['quantity']
    return stock
