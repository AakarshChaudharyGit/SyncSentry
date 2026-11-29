"""Corrected reference: compare-and-swap rejects stale updates."""
def compare_and_swap_update(initial_task, updates):
    task = dict(initial_task)
    outcomes = []
    for update in updates:
        if update['expected_version'] != task['version']:
            outcomes.append({'status': 'REJECTED', 'reason': 'stale version', 'current_version': task['version']})
        else:
            task['title'] = update['title']
            task['version'] += 1
            outcomes.append({'status': 'ACCEPTED', 'new_version': task['version']})
    return {'task': task, 'outcomes': outcomes}
