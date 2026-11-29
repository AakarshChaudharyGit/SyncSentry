"""INTENTIONALLY FAULTY: processes a dependent event even if prerequisites are absent."""
def deliver(event, applied_event_ids):
    return {'status': 'APPLIED', 'event_id': event['event_id']}
