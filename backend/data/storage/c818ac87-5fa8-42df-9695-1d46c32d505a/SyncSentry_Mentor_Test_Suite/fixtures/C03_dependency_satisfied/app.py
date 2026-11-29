"""Clean control: prerequisite already applied before dependent event."""
def can_apply(dependencies, applied):
    return all(dependency in applied for dependency in dependencies)

if __name__ == "__main__":
    print(can_apply(["event-A"], {"event-A"}))
