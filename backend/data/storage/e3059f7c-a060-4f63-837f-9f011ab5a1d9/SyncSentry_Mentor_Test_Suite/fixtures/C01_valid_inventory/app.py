"""Clean control: valid inventory sale within available stock."""
def apply_sale(stock, quantity):
    if quantity <= 0 or quantity > stock:
        raise ValueError("invalid sale")
    return stock - quantity

if __name__ == "__main__":
    print(apply_sale(10, 4))
