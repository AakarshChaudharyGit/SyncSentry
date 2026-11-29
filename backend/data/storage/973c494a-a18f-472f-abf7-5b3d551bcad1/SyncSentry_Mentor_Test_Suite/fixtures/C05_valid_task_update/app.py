"""Clean control: task update uses current version."""
def version_matches(current_version, expected_version):
    return current_version == expected_version

if __name__ == "__main__":
    print(version_matches(0, 0))
