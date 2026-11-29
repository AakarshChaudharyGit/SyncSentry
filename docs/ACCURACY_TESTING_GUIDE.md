# Accuracy Testing Guide — SyncSentry

## Purpose
This document specifies how SyncSentry evaluates error detection quality and simulation correctness using an independently labelled ground-truth evaluation dataset.

---

## 1. Ground-Truth Classification Definitions

Each test case is labelled independently of SyncSentry's output:

| Classification | Definition | SyncSentry Meaning |
| :--- | :--- | :--- |
| **True Positive (TP)** | A known faulty case correctly identified | Bug was present in the merge schedule and caught by SyncSentry. |
| **False Positive (FP)** | A clean case incorrectly flagged as faulty | Clean case flagged erroneously (SyncSentry maintains 0 FP on control suite). |
| **False Negative (FN)** | A known faulty case missed by SyncSentry | Bug was present but the detector failed to catch it. |
| **True Negative (TN)** | A clean case correctly left unflagged | Clean case executed cleanly with 0 false violations. |

---

## 2. Standard Accuracy Formulas

### Accuracy
$$\text{Accuracy} = \frac{\text{TP} + \text{TN}}{\text{TP} + \text{TN} + \text{FP} + \text{FN}} \times 100$$

### Precision
$$\text{Precision} = \frac{\text{TP}}{\text{TP} + \text{FP}} \times 100$$

### Recall
$$\text{Recall} = \frac{\text{TP}}{\text{TP} + \text{FN}} \times 100$$

### F1 Score
$$\text{F1 Score} = 2 \times \frac{\text{Precision} \times \text{Recall}}{\text{Precision} + \text{Recall}}$$

### Safe Zero Handling
When denominators are zero (e.g. no positives evaluated), metrics return `N/A` (or `None` in JSON) rather than raising division by zero errors or displaying fictitious values.

---

## 3. Labelled Evaluation Dataset (10 Test Cases)

### Faulty Cases (5 Core Sync Errors)
1. **`sync_test_1_concurrent_inventory`**: Concurrent sales ($7 + 5 > 10$) under unsafe additive merge.
2. **`sync_test_2_duplicate_delivery`**: Duplicate delivery of same logical operation under raw merge.
3. **`sync_test_3_out_of_order_dependencies`**: Child event arriving before parent creation.
4. **`sync_test_4_booking_capacity`**: Overbooking flight capacity ($4 + 3 > 5$).
5. **`sync_test_5_task_version_conflict`**: Stale version update silently overwriting latest task.

### Clean Control Cases (5 Valid Scenarios)
1. **`clean_control_1_valid_sale`**: Sale of 3 units from stock 10 (valid, stock becomes 7).
2. **`clean_control_2_valid_booking`**: Booking 2 seats from capacity 5 (valid, seats become 2).
3. **`clean_control_3_valid_task_update`**: Sequential update with matching base version (valid, increments to v2).
4. **`clean_control_4_unique_event`**: Unique operation delivered once (valid, deduplicator accepts cleanly).
5. **`clean_control_5_ordered_dependencies`**: Parent created before child fulfillment (valid, causal order satisfied).

---

## 4. Separation of Detection Quality vs Simulation Correctness

SyncSentry explicitly separates two quality measurements:
1. **Code Analysis & Rule Detection Quality**: Does SyncSentry identify the invariant violation and point to the correct source location?
2. **Simulation Correctness**: Does the deterministic simulator faithfully reproduce the event interleaving and guarantee byte-for-byte replay equality?

A simulation executing without throwing an exception is not assumed correct; it must produce the exact expected final state and deterministic replay trace.
