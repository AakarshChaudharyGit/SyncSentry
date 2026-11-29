import unittest
from src.faulty.inventory_conflict import apply_offline_sales
from src.corrected.inventory_conflict import process_sales
from src.faulty.duplicate_delivery import process_deliveries as bad_duplicate
from src.corrected.duplicate_delivery import process_deliveries as good_duplicate
from src.faulty.out_of_order import deliver as bad_dependency
from src.corrected.out_of_order import deliver as good_dependency
from src.faulty.booking_capacity import resolve_parallel_requests
from src.corrected.booking_capacity import reserve_sequentially
from src.faulty.task_version import blind_update
from src.corrected.task_version import compare_and_swap_update
from src.clean.valid_examples import valid_inventory_sale, valid_unique_event, valid_dependency, valid_booking, valid_task_update

class MentorExamples(unittest.TestCase):
    def test_b01_inventory_bug_and_corrected_result(self):
        self.assertEqual(apply_offline_sales(10, [7, 5]), -2)
        result = process_sales(10, [('A', 7), ('B', 5)])
        self.assertEqual(result['final_stock'], 3)
        self.assertEqual([x['status'] for x in result['outcomes']], ['ACCEPTED', 'REJECTED'])
        self.assertTrue(result['invariant_passed'])

    def test_b02_duplicate_delivery(self):
        events = [{'event_id':'d1','operation_id':'op1','quantity':4}, {'event_id':'d2','operation_id':'op1','quantity':4}]
        self.assertEqual(bad_duplicate(10, events), 2)
        self.assertEqual(good_duplicate(10, events), 6)

    def test_b03_dependency_waits(self):
        event = {'event_id':'B','depends_on':['A']}
        self.assertEqual(bad_dependency(event, set())['status'], 'APPLIED')
        self.assertEqual(good_dependency(event, set())['status'], 'BLOCKED')
        self.assertEqual(good_dependency(event, {'A'})['status'], 'APPLIED')

    def test_b04_capacity_race(self):
        requests = [('A',3),('B',3)]
        self.assertFalse(resolve_parallel_requests(5,2,requests)['invariant_passed'])
        safe = reserve_sequentially(5,2,requests)
        self.assertTrue(safe['invariant_passed'])
        self.assertEqual(safe['final_confirmed'], 5)
        self.assertEqual([x['status'] for x in safe['decisions']], ['ACCEPTED','REJECTED'])

    def test_b05_stale_task_update(self):
        initial = {'title':'Draft','completed':False,'version':0}
        updates = [{'expected_version':0,'title':'A edit'}, {'expected_version':0,'title':'B edit'}]
        bad = blind_update(initial, updates)
        good = compare_and_swap_update(initial, updates)
        self.assertEqual(bad['accepted_updates'], 2)
        self.assertEqual([x['status'] for x in good['outcomes']], ['ACCEPTED','REJECTED'])
        self.assertEqual(good['task']['version'], 1)
        self.assertEqual(good['task']['title'], 'A edit')

    def test_clean_controls(self):
        self.assertEqual(valid_inventory_sale(10, 4), 6)
        self.assertEqual(valid_unique_event(10, 'op1', set(), 4), (6, True))
        self.assertTrue(valid_dependency(['A'], {'A'}))
        self.assertTrue(valid_booking(5, 2, 3))
        self.assertTrue(valid_task_update(2, 2))

if __name__ == '__main__':
    unittest.main()
