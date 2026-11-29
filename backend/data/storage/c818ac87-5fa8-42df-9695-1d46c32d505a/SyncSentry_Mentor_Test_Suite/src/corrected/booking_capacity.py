"""Corrected reference: validates and reserves against the latest remaining capacity."""
def reserve_sequentially(capacity, already_booked, requests):
    confirmed = already_booked
    decisions = []
    for device, seats in requests:
        if seats <= 0:
            status, reason = 'REJECTED', 'seat count must be positive'
        elif confirmed + seats > capacity:
            status, reason = 'REJECTED', 'capacity exceeded'
        else:
            confirmed += seats
            status, reason = 'ACCEPTED', 'capacity available'
        decisions.append({'device_id': device, 'seats': seats, 'status': status, 'reason': reason})
    return {'decisions': decisions, 'final_confirmed': confirmed, 'capacity': capacity,
            'invariant_passed': confirmed <= capacity}
