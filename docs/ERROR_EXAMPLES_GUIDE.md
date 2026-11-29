# Error Examples Guide — SyncSentry

This guide details the 5 core synchronization conflict categories and the clean control fixtures supported by SyncSentry's simulation engine.

---

## 1. Concurrent Inventory Sales
- **Scenario**: Initial stock = 10 units. Device A records offline sale of 7 units. Device B records offline sale of 5 units.
- **Invariant**: `Stock >= 0`.
- **Faulty Behavior (Unsafe Additive Merge)**:
  - Both operations are merged blindly: $10 - 7 - 5 = -2$.
  - Invariant is violated.
- **Faulty Behavior (Last-Write-Wins Snapshot Overwrite)**:
  - Depending on timestamps, either Device A or Device B's local snapshot overwrites the other, silently losing an offline sale.
- **Repaired Behavior (Validated Transactional)**:
  - Device A processed first: Stock $10 \rightarrow 3$.
  - Device B evaluated against remaining stock: $3 < 5 \rightarrow$ rejected due to insufficient stock.
  - Final stock = 3. Invariant preserved.

---

## 2. Duplicate Event Delivery
- **Scenario**: Initial stock = 10. A single logical sale of 4 units (`op_sale_dup`) is sent across a network. Due to retries, two delivery events (`evt_sale_first`, `evt_sale_retry`) arrive.
- **Invariant**: Exactly-once application.
- **Faulty Behavior**:
  - Without deduplication, both events deduct 4 units: $10 - 4 - 4 = 2$.
- **Repaired Behavior (Idempotent Processing Ledger)**:
  - The first delivery records `op_sale_dup` in the processed operations ledger: Stock $10 \rightarrow 6$.
  - The second delivery matches the existing operation in the ledger and is acknowledged without re-execution.
  - Final stock = 6.

---

## 3. Out-of-Order Dependencies
- **Scenario**: A child fulfillment event arrives with a causal dependency on a parent order creation event. Due to network latency, the child event arrives first.
- **Invariant**: Causal dependency preservation.
- **Faulty Behavior**:
  - The child event is either applied to a non-existent parent or permanently rejected as invalid.
- **Repaired Behavior**:
  - The child event is placed in a `BLOCKED` / `WAITING` buffer.
  - When the prerequisite parent event arrives and commits, the blocked child is resumed and executed.

---

## 4. Booking Capacity Conflict
- **Scenario**: Maximum capacity = 5 seats. Device 1 reserves 4 seats. Device 2 reserves 3 seats concurrently.
- **Invariant**: `Confirmed Seats <= 5`.
- **Faulty Behavior**:
  - Additive reservations: $4 + 3 = 7$ seats confirmed, causing overbooking.
- **Repaired Behavior**:
  - First valid booking confirms 4 seats ($0 \rightarrow 4$).
  - Second booking rejected ($4 + 3 > 5$). Final confirmed seats = 4.

---

## 5. Concurrent Task Version Conflict
- **Scenario**: Task version 1. Device A and Device B both submit updates with expected version 1.
- **Invariant**: Optimistic concurrency control.
- **Faulty Behavior (Naive LWW)**:
  - Device B's update overwrites Device A's changes without noticing the intermediate revision.
- **Repaired Behavior**:
  - Device A's update accepted: version increments $1 \rightarrow 2$.
  - Device B's update rejected as stale (expected version 1, actual version 2).

---

## 6. Clean Control Cases
SyncSentry evaluates clean control cases alongside faulty ones to verify zero false positives:
- Valid inventory sale (3 of 10 units deducted).
- Valid booking within capacity (2 of 5 seats confirmed).
- Valid sequential task update (version increments cleanly).
- Unique event delivered once.
- Valid causal order (parent arrives before child).
