"""INTENTIONALLY FAULTY: event IDs differ on redelivery, so the logical sale repeats."""
def process_deliveries(initial_stock, deliveries):
    stock = initial_stock
    seen_event_ids = set()
    for event in deliveries:
        if event['event_id'] in seen_event_ids:
            continue
        seen_event_ids.add(event['event_id'])
        stock -= event['quantity']
    return stock
