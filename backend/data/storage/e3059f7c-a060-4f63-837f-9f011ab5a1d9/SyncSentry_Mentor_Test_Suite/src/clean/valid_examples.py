"""Clean control examples: these valid actions should not trigger target bug findings."""
def valid_inventory_sale(stock, quantity):
    if quantity <= 0 or quantity > stock:
        raise ValueError('invalid sale')
    return stock - quantity

def valid_unique_event(stock, operation_id, already_processed, quantity):
    if operation_id in already_processed:
        return stock, False
    return stock - quantity, True

def valid_dependency(dependencies, applied_ids):
    return all(dep in applied_ids for dep in dependencies)

def valid_booking(capacity, booked, requested):
    return requested > 0 and booked + requested <= capacity

def valid_task_update(current_version, expected_version):
    return current_version == expected_version
