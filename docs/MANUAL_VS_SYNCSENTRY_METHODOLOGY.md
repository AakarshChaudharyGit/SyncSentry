# Manual vs SyncSentry Benchmarking Methodology

## Core Principles of Fair Benchmarking
To guarantee scientific validity, the Benchmark Lab enforces identical experimental controls across both testing modes:

1. **Same Source Project & Version**: Both testing procedures evaluate the exact same code artifact.
2. **Equivalent Concurrency Scenarios**: The identical logical operations, initial inventory state, and conflicting schedules are tested.
3. **Same Business Invariants**: Pass/fail thresholds are evaluated against the same authoritative constraints (e.g., Stock >= 0, Capacity <= 5, Exactly-Once).
4. **Transparent Time Accounting**:
   - `Time Saved = Manual Time - SyncSentry Time`
   - `Time Saved % = ((Manual Time - SyncSentry Time) / Manual Time) * 100`
   - If SyncSentry takes longer in an atypical workflow, negative time saving is accurately displayed.

## Statistical Calculations
- **True Positives (TP)**: Known seeded synchronization faults correctly identified.
- **False Positives (FP)**: Findings incorrectly identified as violations.
- **False Negatives (FN)**: Known synchronization faults not identified.
- **Precision**: `TP / (TP + FP)` (safely handles zero denominator).
- **Recall**: `TP / (TP + FN)` (safely handles zero denominator).
- **Replay Match Rate**: Bit-exact comparison between original and replayed state snapshots.
