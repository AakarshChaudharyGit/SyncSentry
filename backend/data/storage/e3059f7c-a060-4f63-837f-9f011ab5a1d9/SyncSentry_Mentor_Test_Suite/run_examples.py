from src.faulty.inventory_conflict import apply_offline_sales
from src.corrected.inventory_conflict import process_sales
from src.faulty.duplicate_delivery import process_deliveries as faulty_deliveries
from src.corrected.duplicate_delivery import process_deliveries as safe_deliveries
from src.faulty.out_of_order import deliver as faulty_deliver
from src.corrected.out_of_order import deliver as safe_deliver
from src.faulty.booking_capacity import resolve_parallel_requests
from src.corrected.booking_capacity import reserve_sequentially
from src.faulty.task_version import blind_update
from src.corrected.task_version import compare_and_swap_update


def main():
    print('=== SYNCSENTRY MENTOR EXAMPLES ===')
    print('\nB01 INVENTORY CONFLICT')
    bad = apply_offline_sales(10, [7, 5])
    good = process_sales(10, [('device-a', 7), ('device-b', 5)])
    print(f'Faulty additive result: {bad} (expected to expose negative-stock defect)')
    print(f'Corrected A-first result: {good}')

    print('\nB02 DUPLICATE DELIVERY')
    events = [
        {'event_id': 'delivery-1', 'operation_id': 'sale-42', 'quantity': 4},
        {'event_id': 'delivery-2', 'operation_id': 'sale-42', 'quantity': 4},
    ]
    print(f'Faulty event-id-only result: {faulty_deliveries(10, events)}')
    print(f'Corrected operation-id result: {safe_deliveries(10, events)}')

    print('\nB03 OUT-OF-ORDER DEPENDENCY')
    dependent = {'event_id': 'event-B', 'depends_on': ['event-A']}
    print(f'Faulty result: {faulty_deliver(dependent, set())}')
    print(f'Corrected result: {safe_deliver(dependent, set())}')
    print(f'Corrected after prerequisite: {safe_deliver(dependent, {'event-A'})}')

    print('\nB04 BOOKING CAPACITY')
    requests = [('device-a', 3), ('device-b', 3)]
    print(f'Faulty concurrent decision result: {resolve_parallel_requests(5, 2, requests)}')
    print(f'Corrected sequential result: {reserve_sequentially(5, 2, requests)}')

    print('\nB05 TASK VERSION CONFLICT')
    initial = {'title': 'Draft', 'completed': False, 'version': 0}
    print(f'Faulty blind update result: {blind_update(initial, [
        {'expected_version': 0, 'title': 'Device A edit'},
        {'expected_version': 0, 'title': 'Device B edit'},
    ])}')
    print(f'Corrected compare-and-swap result: {compare_and_swap_update(initial, [
        {'expected_version': 0, 'title': 'Device A edit'},
        {'expected_version': 0, 'title': 'Device B edit'},
    ])}')

    print('\nCLEAN CONTROL CASES')
    print('C01 valid inventory sale: 10 ->', process_sales(10, [('device-a', 4)])['final_stock'])
    print('C02 unique event: 10 ->', safe_deliveries(10, [{'event_id':'delivery-3','operation_id':'sale-43','quantity':4}]))
    print('C03 dependency satisfied:', safe_deliver(dependent, {'event-A'}))
    print('C04 valid booking:', reserve_sequentially(5, 2, [('device-a', 3)]))
    print('C05 valid task update:', compare_and_swap_update(initial, [{'expected_version':0,'title':'Updated task'}]))


if __name__ == '__main__':
    main()
