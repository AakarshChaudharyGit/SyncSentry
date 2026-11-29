"""Corrected reference: validates each sale against authoritative remaining stock."""
def process_sales(initial_stock, sales):
    stock = initial_stock
    outcomes = []
    for device_id, quantity in sales:
        if quantity <= 0:
            outcomes.append({'device_id': device_id, 'status': 'REJECTED', 'reason': 'quantity must be positive'})
        elif quantity > stock:
            outcomes.append({'device_id': device_id, 'status': 'REJECTED', 'reason': 'insufficient stock'})
        else:
            stock -= quantity
            outcomes.append({'device_id': device_id, 'status': 'ACCEPTED', 'remaining': stock})
    return {'final_stock': stock, 'outcomes': outcomes, 'invariant_passed': stock >= 0}
