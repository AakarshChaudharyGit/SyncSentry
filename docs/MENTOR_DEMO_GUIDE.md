# Mentor Demonstration Guide — SyncSentry

This guide provides the exact 12-step flow for demonstrating SyncSentry to mentors, evaluators, and engineers. Every step corresponds directly to real backend execution, deterministic simulations, ground-truth evaluations, and empirical benchmark timings.

---

## 12-Step Live Demonstration Script

### STEP 1 – Show the Project Workspace
1. Launch SyncSentry (FastAPI running at `localhost:8000`, Frontend at `localhost:5173`).
2. Point out the **Dashboard**:
   - Clean, dark charcoal interface with muted lime accents.
   - Shows active project, total projects, analyses, simulations, and verified issues.
   - Simplified visual workflow: `Import → Analyze → Test → Results`.
   - Click **Load Offline Inventory Sample** or click on your existing active project.

### STEP 2 – Open Accuracy & Error Examples
1. In the left navigation, click **Accuracy & Examples** under `RESULTS`.
2. Emphasize that all examples run on the deterministic backend simulator without mocks.

### STEP 3 – Select Inventory Synchronization Conflict
1. Select **Test 1: Concurrent Inventory Sales** from the left-hand test list.
2. Review the definition:
   - Initial stock: **10** units of Laptop (P101).
   - Invariant: `Inventory stock must remain >= 0`.

### STEP 4 & 5 – Show Initial Stock & Device Operations
1. Show the Initial Conditions: `{"stock": 10}`.
2. Show the two concurrent offline sales:
   - **Device A** records an offline sale of **7** units.
   - **Device B** records an offline sale of **5** units.

### STEP 6 – Demonstrate Unsafe Merge Result (-2)
1. In the **Strategy Demonstration** toggle, select **Unsafe Additive Merge (Default)**.
2. Note the observed result:
   - Final stock = **-2** (10 - 7 - 5).
   - Point to the **Verified Invariant Violation**: `Negative stock detected (-2)`.
   - Explain why this occurs: Both devices recorded offline sales independently against stock 10. A blind additive merge sums the deltas without validation, resulting in negative stock.

### STEP 7 – Run Validated Processing & Show Final Stock = 3
1. Toggle to **Validated Transactional (Repaired)**.
2. Note the outcome:
   - Final stock = **3**.
   - Device A operation (`op_sale_a`, qty 7) is **Accepted** (stock 10 → 3).
   - Device B operation (`op_sale_b`, qty 5) is **Rejected** due to insufficient stock (required 5, only 3 available).
   - Invariant is preserved: **0 violations**.

### STEP 8 – Open Error Evidence
1. Scroll down to the **Error Evidence** section on the same page (or open **Findings**).
2. Point out the 9 required fields:
   - Error name: `Inventory Non-Negative Violation`.
   - Severity: `CRITICAL`.
   - Short explanation: `Stock dropped below defined minimum threshold (0)`.
   - Source file & line: `inventory_service.py : Line 24`.
   - Expected result: `Stock >= 0`.
   - Actual result: `Stock = -2`.
   - Related business rule: `rule_inv_non_negative`.
   - Detection status: `Simulation-detected violation`.
   - Verification status: `VERIFIED INVARIANT VIOLATION`.
3. Expand **Show Advanced Technical Evidence** to reveal the code excerpt, event sequence, and 100% deterministic replay status.

### STEP 9 – Demonstrate Duplicate Event Delivery
1. Select **Test 2: Duplicate Event Delivery** from the test list.
2. Explain the scenario:
   - Initial stock = 10.
   - Logical operation `op_sale_dup` deducts 4 units.
   - Network retry causes the same operation to be delivered twice (`evt_sale_first` and `evt_sale_retry`).
3. Under default execution without deduplication: stock becomes **2** (10 - 4 - 4, double deduction).
4. Under **Idempotent Processing Ledger**:
   - First delivery is committed (stock 10 → 6).
   - Second delivery is identified via `operation_id` as already processed and acknowledged without re-executing.
   - Final stock = **6**.

### STEP 10 – Open Accuracy Testing
1. On the **Accuracy & Examples** page, click **Run Ground-Truth Accuracy Audit (10 Cases)**.
2. Explain the ground-truth classification definitions:
   - **True Positive (TP)**: Known faulty cases correctly detected by SyncSentry.
   - **False Positive (FP)**: Clean cases incorrectly flagged as faulty.
   - **False Negative (FN)**: Known faulty cases missed by SyncSentry.
   - **True Negative (TN)**: Clean cases correctly left unflagged.
3. Review the Confusion Matrix and metrics:
   - Total Cases: 10 (5 Known Faults + 5 Clean Controls).
   - Accuracy: `(TP + TN) / Total * 100`.
   - Precision: `TP / (TP + FP) * 100`.
   - Recall: `TP / (TP + FN) * 100`.
   - F1 Score: `2 * Prec * Rec / (Prec + Rec)`.
   - Simulation Correctness: 100% deterministic replay consistency.

### STEP 11 – Open Benchmark Lab (Manual vs SyncSentry)
1. Click **Benchmark Lab** in the navigation under `EVALUATION`.
2. Explain the 4 clear benchmark stages:
   - **Select Project**: Select workspace and test cases.
   - **Manual Test**: Real stopwatch and manual duration entry across the 6 debugging tasks.
   - **SyncSentry Test**: Automated AST analysis, invariant evaluation, scenario execution, and replay verification.
   - **Compare Results**: Fair, side-by-side empirical comparison.
3. Show the time comparison:
   - Manual debugging duration vs SyncSentry execution duration.
   - Quantitative time difference: `Manual Time - SyncSentry Time`.
   - Percentage time saved: `((Manual - SyncSentry) / Manual) * 100`.
   - Point out that negative improvements and zero times are handled safely without fake scores.

### STEP 12 – Final Developer Benefits & Report Export
1. Show the **Developer Benefits** breakdown:
   - Dramatic reduction in manual code tracing.
   - Immediate detection of business invariant breaches.
   - Byte-for-byte deterministic replay (PRNG seed guarantee).
   - Automated idempotency and causal ordering guards.
2. Click **Export CSV** or navigate to **Replay & Reports** to export the reproducible JSON/CSV audit report.
