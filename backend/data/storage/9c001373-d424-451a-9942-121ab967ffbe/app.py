"""Faulty inventory merge: initial 10; offline sales 7 and 5; invariant inventory >= 0."""
def merge_offline_sales(initial_stock, device_sales):
    # BUG: blindly subtracts offline sales without validating current stock.
    return initial_stock - sum(device_sales)

if __name__ == "__main__":
    print("Final stock:", merge_offline_sales(10, [7, 5]))
