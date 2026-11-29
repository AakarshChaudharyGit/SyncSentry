"""Faulty duplicate delivery: separate event IDs represent the same operation ID."""
def apply_deliveries(stock, deliveries):
    # BUG: event IDs differ on redelivery, so the same logical operation runs twice.
    seen_event_ids = set()
    for item in deliveries:
        if item["event_id"] not in seen_event_ids:
            seen_event_ids.add(item["event_id"])
            stock -= item["quantity"]
    return stock

if __name__ == "__main__":
    events = [{"event_id":"delivery-1","operation_id":"sale-42","quantity":4},
              {"event_id":"delivery-2","operation_id":"sale-42","quantity":4}]
    print("Final stock:", apply_deliveries(10, events))
