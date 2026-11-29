"""Faulty dependency handling: applies a dependent event before its prerequisite."""
def process_event(event, applied_event_ids):
    # BUG: dependencies are ignored and the event is applied immediately.
    return {"status":"APPLIED", "event_id":event["event_id"]}

if __name__ == "__main__":
    print(process_event({"event_id":"event-B","depends_on":["event-A"]}, set()))
