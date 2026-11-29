from .models import SaleEvent
from .merge_strategies import (
    last_write_wins_merge,
    unsafe_additive_merge,
    validated_transactional_processing,
)
from .idempotency import process_event

def run_demo():
    initial = 10
    event_a = SaleEvent("evt-A-001", "op-A-001", "Device A", 7)
    event_b = SaleEvent("evt-B-001", "op-B-001", "Device B", 5)
    events = [event_a, event_b]

    print("\\n=== SyncSentry Offline Inventory Demo ===")
    print(f"Initial inventory: {initial}")

    # Each device started from the same stale snapshot.
    snapshot_a = initial - event_a.quantity  # 3
    snapshot_b = initial - event_b.quantity  # 5

    print("\\n1) Naive last-write-wins snapshot merge")
    print("Device A snapshot:", snapshot_a)
    print("Device B snapshot:", snapshot_b)
    print("Final inventory (B snapshot wins):",
          last_write_wins_merge([("A", snapshot_a), ("B", snapshot_b)]).quantity)
    print("Note: A's sale is lost from the final snapshot.")

    print("\\n2) Unsafe additive merge")
    unsafe = unsafe_additive_merge(initial, events)
    print("Final inventory:", unsafe.quantity)
    print("Invariant inventory >= 0:", unsafe.quantity >= 0)

    print("\\n3) Validated transactional processing")
    safe_inventory, decisions = validated_transactional_processing(initial, events)
    print("Decisions:", decisions)
    print("Final inventory:", safe_inventory.quantity)
    print("Invariant inventory >= 0:", safe_inventory.quantity >= 0)

    print("\\n4) Duplicate delivery / idempotency")
    processed = set()
    quantity, first = process_event(initial, event_a, processed)
    quantity, second = process_event(quantity, event_a, processed)
    print("First delivery:", first)
    print("Second delivery:", second)
    print("Final inventory after redelivery:", quantity)

    print("\\nDemo complete.")
