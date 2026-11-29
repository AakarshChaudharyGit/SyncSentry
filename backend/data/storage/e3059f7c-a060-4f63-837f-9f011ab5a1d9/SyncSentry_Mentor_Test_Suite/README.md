# SyncSentry Mentor Demonstration Test Suite

A dependency-free, deliberately labelled sample project for demonstrating SyncSentry's core value:

- concrete synchronization failures;
- expected vs actual outcomes;
- source-code evidence;
- clean control cases (to test false positives);
- accuracy evaluation against independent ground truth;
- manual-vs-SyncSentry timing measurements.

> **Important:** This is a benchmark fixture, not a claim that SyncSentry has already detected these issues. The faulty and corrected implementations are deliberately included side by side so the team can demonstrate the intended behaviour and compare SyncSentry's actual findings against labelled ground truth. The accuracy evaluator only calculates metrics after you enter predictions from real SyncSentry runs.

## What's inside

| Folder | Purpose |
|---|---|
| `src/faulty/` | Five intentionally incorrect synchronization implementations |
| `src/corrected/` | Corresponding safer implementations |
| `src/clean/` | Valid examples that should not be flagged |
| `scenarios/` | Reproducible JSON input cases for the five error categories and clean controls |
| `fixtures/` | Ten isolated mini-project folders; ZIP one folder at a time for focused imports |
| `evaluation/ground_truth.csv` | Independent labels for 10 test cases |
| `evaluation/predictions_template.csv` | Enter SyncSentry's actual result for each test case |
| `evaluation/benchmark_template.csv` | Blank time-measurement sheet for manual and SyncSentry methods |
| `tests/` | Automated tests for faulty and corrected behaviour |

## 1. Run the examples locally

Requires Python 3.10+; no third-party packages required.

```bash
python run_examples.py
python -m unittest discover -s tests -v
```

The runner intentionally executes the faulty and corrected examples and prints both outcomes. The tests verify the fixture itself, not SyncSentry's detection accuracy.

## 2. Import into SyncSentry

1. Extract this ZIP.
2. In SyncSentry, open **Import Project**.
3. Upload this ZIP or a ZIP of an individual fixture folder.
4. Run Code Analysis and review the exact source evidence.
5. Review invariant suggestions; verify them before accepting.
6. Create/run the matching scenarios using SyncSentry's actual scenario and simulation workflow.
7. Record what SyncSentry actually reported in `evaluation/predictions_template.csv`.

For focused analysis, ZIP one folder from `fixtures/` at a time (for example `fixtures/B01_inventory_conflict/`). Each folder contains its own `app.py`, `README.md` and `scenario.json`. This avoids mixing faulty and clean code in the same analysis. Do not assume SyncSentry imports the JSON scenario schema automatically; recreate the case in the UI unless your installed version explicitly supports the format.

## 3. Five deliberately faulty examples

| Case ID | Example | Deliberate defect | Expected invariant/behaviour |
|---|---|---|---|
| B01 | Inventory conflict | Subtracts both offline sales without checking stock | Inventory must stay >= 0 |
| B02 | Duplicate delivery | Deduplicates by delivery event ID only, not logical operation ID | One logical operation has one effect |
| B03 | Out-of-order dependency | Applies an event before its prerequisite | Dependent event must wait |
| B04 | Booking capacity | Two devices both decide against the same stale capacity snapshot | Confirmed bookings must not exceed capacity |
| B05 | Task version conflict | Blind update ignores expected version | Stale update must be rejected |

## 4. Five clean control examples

| Case ID | Valid behaviour | Expected result |
|---|---|---|
| C01 | Inventory sale within available stock | Accepted; stock stays non-negative |
| C02 | Unique event delivered once | One effect applied |
| C03 | Dependency already satisfied | Event may be processed |
| C04 | Booking within remaining capacity | Booking accepted; capacity respected |
| C05 | Task update with current version | Update accepted; version increments |

A good detector should identify B01-B05 as faulty when analysing the intentionally faulty fixtures, while not flagging C01-C05 as synchronization bugs. It may still report unrelated style/security observations; classify only the benchmark's defined target issue.

## 5. Calculate detection accuracy using real SyncSentry results

Copy `evaluation/predictions_template.csv` to `evaluation/predictions.csv`.

For every case, fill `predicted_class` with:
- `FAULTY` if SyncSentry correctly identified the target synchronization defect;
- `CLEAN` if SyncSentry did not identify a target defect in the clean control;
- `NOT_RUN` if you have not tested it yet.

Use `evidence_ref` to record a finding ID, file/line reference, simulation ID, or short reason. A prediction counts only when supported by evidence. For B-cases, a generic warning unrelated to the target defect does not count as detection.

Then run:

```bash
python evaluation/evaluate_accuracy.py evaluation/predictions.csv
```

The script excludes `NOT_RUN` from the completed-case denominator and reports how many cases remain untested. Do not present the result as final until all 10 cases are run. The script reports TP, FP, FN, TN, accuracy, precision, recall and F1. A result is an evaluation of this small labelled fixture set, not a universal claim about all applications or languages.

## 6. Measure manual vs SyncSentry time fairly

Copy `evaluation/benchmark_template.csv` to `evaluation/benchmark_results.csv`.

For each test case and each method (`MANUAL` and `SYNCSENTRY`), record elapsed seconds for the same stages:
- project/setup;
- understand source;
- identify rule;
- create/run test;
- investigate;
- reproduce/verify.

Run both methods on the same project version, test case, completion criteria and (where practical) same developer and machine. Count required setup time for both. Repeat each pairing at least three times when possible. Do not fill values from memory or guess.

Run:

```bash
python evaluation/compare_benchmark.py evaluation/benchmark_results.csv
```

The script reports only recorded comparisons and labels incomplete pairs. Negative time savings are shown honestly.

## 7. Mentor demo sequence

1. Open B01 Inventory Conflict.
2. Show stock 10, Device A sale 7, Device B sale 5.
3. Run the faulty implementation: result -2, invariant violation.
4. Run the corrected implementation in A-first order: A accepted, B rejected, final stock 3.
5. Open B02 Duplicate Delivery and show event ID vs operation ID.
6. Open B03 Out-of-Order and show BLOCKED/WAITING behaviour in the corrected implementation.
7. Show B04 Booking Capacity and B05 Task Version Conflict.
8. Show C01-C05 clean controls to demonstrate that valid behaviour must not be reported as a target bug.
9. Open the Accuracy page/report and show the actual predictions and confusion matrix.
10. Open Benchmark Lab and show measured manual-vs-SyncSentry time.

## Accuracy and fairness cautions

- Do not claim the local runner's results are SyncSentry detection results.
- Do not use illustrative percentages as real measurements.
- Do not call every static warning a synchronization bug.
- Do not claim a test was detected unless SyncSentry produced relevant evidence.
- Do not compare different people, projects or test conditions without disclosing the difference.
- Ten cases are a small demonstration dataset, not statistically comprehensive validation.
