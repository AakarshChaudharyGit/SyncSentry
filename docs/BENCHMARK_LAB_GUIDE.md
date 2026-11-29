# SyncSentry Benchmark Lab Guide

## Purpose
The **Benchmark Lab** is a real, empirical measurement system designed to directly compare conventional manual synchronization debugging with SyncSentry-assisted verification on equivalent codebases and concurrency workloads.

---

## Benchmark Setup
1. **Navigate to Benchmark Lab** from the sidebar navigation.
2. Select your active project (or create one using the Sample Inventory Demo).
3. Click **Setup** or **New Benchmark** to specify:
   - **Benchmark Name**: e.g., `Offline Inventory Synchronization Benchmark`
   - **Project Version / Commit**: e.g., `v1.2.0`
   - **Participant Identifier**: e.g., `QA Engineer 1`
   - **Included Test Categories**: Select among the 5 core synchronization benchmark tests.

---

## Running a Benchmark: Step-by-Step

### 1. Manual Debugging Measurement
- Switch to the **Manual Testing** tab.
- Click **Start** next to Stage 1 (*Understand Project & Architecture*).
- As you move through the manual debugging workflow, the studio records the elapsed time:
  1. *Understand Project & Architecture*
  2. *Locate Relevant Sync Logic*
  3. *Identify Relevant Business Rule*
  4. *Create & Execute Manual Test Case*
  5. *Find & Investigate Failure*
  6. *Reproduce & Verify Failure*
- You can toggle between **Live Timers** and **Manual Entry** (if work was completed outside the UI).
- Record notes on manual pain points, identified errors, and missed edge cases.

### 2. SyncSentry Automated Measurement
- Switch to the **SyncSentry Testing** tab.
- Configure any manual review seconds needed (e.g. 15s to inspect candidates).
- Click **Run SyncSentry Benchmark & Record Result**.
- The backend deterministic engine executes AST analysis, invariant checks, scenario simulations, and replay verification.

### 3. Comparing Results
- View the **Results & Dashboard** tab:
  - **Time Saved**: Quantitative duration difference and percentage calculated via `((Manual - SyncSentry) / Manual) * 100`.
  - **Accuracy Audit**: True Positives, False Positives (0), Precision, and Recall.
  - **Stage Duration Breakdown**: Direct comparison bar chart for all 6 workflow stages.
  - **Controlled Test Results**: Verification outcomes for the 5 core test categories.
- Click **Export CSV** to download audit records for mentor presentations.
