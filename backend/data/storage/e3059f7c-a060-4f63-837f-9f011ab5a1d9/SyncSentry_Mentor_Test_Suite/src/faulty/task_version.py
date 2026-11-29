"""INTENTIONALLY FAULTY: ignores expected_version and permits stale writes."""
def blind_update(initial_task, updates):
    task = dict(initial_task)
    accepted = 0
    for update in updates:
        task['title'] = update['title']
        task['version'] += 1
        accepted += 1
    return {'task': task, 'accepted_updates': accepted, 'stale_rejected': 0}
