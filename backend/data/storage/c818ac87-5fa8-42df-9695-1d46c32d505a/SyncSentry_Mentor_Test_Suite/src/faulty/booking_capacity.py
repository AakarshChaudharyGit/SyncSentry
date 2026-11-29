"""INTENTIONALLY FAULTY: both devices decide using the same stale capacity snapshot."""
def resolve_parallel_requests(capacity, already_booked, requests):
    snapshot_available = capacity - already_booked
    decisions = [{'device_id': device, 'seats': seats, 'status': 'ACCEPTED' if seats <= snapshot_available else 'REJECTED'}
                 for device, seats in requests]
    accepted = sum(x['seats'] for x in decisions if x['status'] == 'ACCEPTED')
    return {'decisions': decisions, 'final_confirmed': already_booked + accepted, 'capacity': capacity,
            'invariant_passed': already_booked + accepted <= capacity}
