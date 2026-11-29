"""Faulty capacity race: two devices decide against the same stale capacity snapshot."""
def approve_parallel(capacity, already_booked, requests):
    # BUG: every request checks the same stale available-seat count.
    available_snapshot = capacity - already_booked
    approved = [seats for seats in requests if seats <= available_snapshot]
    return already_booked + sum(approved)

if __name__ == "__main__":
    print("Confirmed seats:", approve_parallel(5, 2, [3, 3]))
