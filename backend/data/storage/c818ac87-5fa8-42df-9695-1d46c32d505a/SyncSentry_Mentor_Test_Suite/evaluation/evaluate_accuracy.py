import csv
import sys
from pathlib import Path

VALID = {'FAULTY', 'CLEAN'}

def pct(n, d):
    return None if d == 0 else (n / d) * 100

def fmt(value):
    return 'N/A' if value is None else f'{value:.2f}%'

def evaluate(path):
    rows = list(csv.DictReader(Path(path).open(newline='', encoding='utf-8-sig')))
    tp = fp = fn = tn = skipped = 0
    for row in rows:
        expected = row.get('expected_class', '').strip().upper()
        predicted = row.get('predicted_class', '').strip().upper()
        if predicted in {'', 'NOT_RUN', 'UNSUPPORTED'}:
            skipped += 1
            continue
        if expected not in VALID or predicted not in VALID:
            raise ValueError(f"Invalid label in case {row.get('case_id')}: expected={expected}, predicted={predicted}")
        if expected == 'FAULTY' and predicted == 'FAULTY': tp += 1
        elif expected == 'CLEAN' and predicted == 'FAULTY': fp += 1
        elif expected == 'FAULTY' and predicted == 'CLEAN': fn += 1
        else: tn += 1
    total = tp + fp + fn + tn
    accuracy = pct(tp + tn, total)
    precision = pct(tp, tp + fp)
    recall = pct(tp, tp + fn)
    f1 = None if precision is None or recall is None or (precision + recall) == 0 else 2 * precision * recall / (precision + recall)
    print('SYNCSENTRY LABELLED DETECTION EVALUATION')
    print(f'Completed cases: {total} | Not run/unsupported: {skipped} | Total rows: {len(rows)}')
    print(f'TP={tp}  FP={fp}  FN={fn}  TN={tn}')
    print(f'Accuracy:  {fmt(accuracy)}')
    print(f'Precision: {fmt(precision)}')
    print(f'Recall:    {fmt(recall)}')
    print(f'F1 Score:  {fmt(f1)}')
    if skipped:
        print('WARNING: Evaluation is incomplete. Do not present this as the final score.')
    if total == 0:
        print('No completed cases yet.')
    return {'tp':tp,'fp':fp,'fn':fn,'tn':tn,'skipped':skipped,'accuracy':accuracy,'precision':precision,'recall':recall,'f1':f1}

if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('Usage: python evaluation/evaluate_accuracy.py evaluation/predictions.csv')
    evaluate(sys.argv[1])
