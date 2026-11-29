"""Clean control: booking exactly fills remaining capacity without exceeding it."""
def accept_booking(capacity, already_booked, requested):
    return requested > 0 and already_booked + requested <= capacity

if __name__ == "__main__":
    print(accept_booking(5, 2, 3))
