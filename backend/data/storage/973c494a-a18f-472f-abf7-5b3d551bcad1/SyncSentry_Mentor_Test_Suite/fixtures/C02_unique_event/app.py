"""Clean control: unique logical operation delivered once."""
def apply_unique_operation(stock, operation_id, processed, quantity):
    if operation_id in processed:
        return stock, False
    processed.add(operation_id)
    return stock - quantity, True

if __name__ == "__main__":
    print(apply_unique_operation(10, "sale-unique", set(), 4))
