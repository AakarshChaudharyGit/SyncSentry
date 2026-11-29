"""Faulty version handling: ignores expected_version and accepts stale updates."""
def apply_updates(task, updates):
    # BUG: expected_version is never checked; stale writes overwrite newer state.
    for update in updates:
        task["title"] = update["title"]
        task["version"] += 1
    return task

if __name__ == "__main__":
    task = {"title":"Draft", "version":0}
    updates = [{"expected_version":0,"title":"Device A"},
               {"expected_version":0,"title":"Device B"}]
    print(apply_updates(task, updates))
