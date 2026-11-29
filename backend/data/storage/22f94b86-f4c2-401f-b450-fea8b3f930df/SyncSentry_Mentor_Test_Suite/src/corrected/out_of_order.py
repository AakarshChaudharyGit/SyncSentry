"""Corrected reference: leaves dependent events waiting for prerequisites."""
def deliver(event, applied_event_ids):
    missing = [dependency for dependency in event.get('depends_on', []) if dependency not in applied_event_ids]
    if missing:
        return {'status': 'BLOCKED', 'event_id': event['event_id'], 'missing_dependencies': missing}
    return {'status': 'APPLIED', 'event_id': event['event_id']}
