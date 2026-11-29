import unittest
from src.models import SaleEvent
from src.merge_strategies import unsafe_additive_merge, validated_transactional_processing
from src.idempotency import process_event

class InventoryDemoTests(unittest.TestCase):
    def test_unsafe_merge_can_violate_non_negative_inventory(self):
        events = [
            SaleEvent("evt1", "op1", "A", 7),
            SaleEvent("evt2", "op2", "B", 5),
        ]
        result = unsafe_additive_merge(10, events)
        self.assertEqual(result.quantity, -2)

    def test_validated_processing_preserves_non_negative_inventory(self):
        events = [
            SaleEvent("evt1", "op1", "A", 7),
            SaleEvent("evt2", "op2", "B", 5),
        ]
        inventory, decisions = validated_transactional_processing(10, events)
        self.assertEqual(inventory.quantity, 3)
        self.assertEqual([x["status"] for x in decisions], ["ACCEPTED", "REJECTED"])

    def test_duplicate_operation_is_not_applied_twice(self):
        event = SaleEvent("evt1", "op1", "A", 7)
        processed = set()
        quantity, first = process_event(10, event, processed)
        quantity, second = process_event(quantity, event, processed)
        self.assertEqual(quantity, 3)
        self.assertEqual(first, "ACCEPTED")
        self.assertEqual(second, "DUPLICATE_IGNORED")

if __name__ == "__main__":
    unittest.main()
