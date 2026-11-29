import csv
import statistics
import sys
from collections import defaultdict
from pathlib import Path

STAGES = ['setup_sec','understand_source_sec','identify_rule_sec','create_run_test_sec','investigate_sec','reproduce_verify_sec']

def main(path):
    rows = list(csv.DictReader(Path(path).open(newline='', encoding='utf-8-sig')))
    grouped = defaultdict(list)
    incomplete = 0
    for row in rows:
        method = row.get('method','').strip().upper()
        if method not in {'MANUAL','SYNCSENTRY'}:
            continue
        try:
            values = [float(row[s]) for s in STAGES]
            if any(v < 0 for v in values): raise ValueError('negative duration')
        except (ValueError, TypeError, KeyError):
            incomplete += 1
            continue
        grouped[(row.get('case_id','').strip(), method)].append(sum(values))
    case_ids = sorted({case for case, _ in grouped})
    print('MANUAL VS SYNCSENTRY TIMING COMPARISON')
    for case in case_ids:
        manual = grouped.get((case,'MANUAL'), [])
        sync = grouped.get((case,'SYNCSENTRY'), [])
        print(f'\n{case}:')
        if not manual or not sync:
            print(f'  INCOMPLETE PAIR — manual runs={len(manual)}, SyncSentry runs={len(sync)}')
            continue
        # Compare medians, and disclose run counts.
        m = statistics.median(manual)
        s = statistics.median(sync)
        saved = m - s
        pct = None if m == 0 else saved / m * 100
        print(f'  Manual median:    {m:.1f} sec ({len(manual)} runs)')
        print(f'  SyncSentry median:{s:.1f} sec ({len(sync)} runs)')
        print(f'  Time difference:  {saved:.1f} sec')
        print(f'  Time saved:       {pct:.2f}%' if pct is not None else '  Time saved: N/A (manual time is zero)')
    if incomplete:
        print(f'\nIncomplete/invalid rows skipped: {incomplete}')
    if not grouped:
        print('No complete measurements found yet.')

if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('Usage: python evaluation/compare_benchmark.py evaluation/benchmark_results.csv')
    main(sys.argv[1])
