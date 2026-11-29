"""INTENTIONALLY FAULTY: blindly subtracts every offline sale."""
def apply_offline_sales(initial_stock, sales):
    return initial_stock - sum(sales)
