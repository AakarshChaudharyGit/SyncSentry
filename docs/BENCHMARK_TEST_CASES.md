# Controlled Synchronization Error Test Suite (5 Core Categories)

SyncSentry includes a real backend execution test suite covering the 5 fundamental synchronization error classes:

### Test 1: Concurrent Inventory Sales
- **Initial Inventory**: 10 units.
- **Scenario**: Device A sells 7 units offline; Device B sells 5 units offline.
- **Expected Invariant**: Inventory must remain `>= 0`.
- **Fault Demonstration**:
  - `unsafe_additive` produces stock `-2` (underflow).
  - `naive_lww` produces lost update (earlier sale logically overwritten).
- **Repaired Behavior**:
  - `validated_transactional` accepts Device A, rejects Device B due to insufficient stock, resulting in final stock `3`.

### Test 2: Duplicate Event Delivery
- **Initial Inventory**: 10 units.
- **Scenario**: Network timeout causes Device A's sale event to be delivered twice with the same `operation_id` but distinct `event_id`s.
- **Expected Invariant**: Exactly-once application.
- **Fault Demonstration**: Without idempotency, duplicate event delivery double-deducts inventory to `2`.
- **Repaired Behavior**: `idempotent_wrapper` detects identical `operation_id`, applies changes once, and returns final stock `6`.

### Test 3: Out-of-Order Dependencies
- **Scenario**: A child fulfillment event arrives before its parent order creation event.
- **Expected Invariant**: Dependent events must wait for prerequisite parent events.
- **Behavior**: The dependent event transitions to `BLOCKED` / `WAITING` state and is not prematurely rejected.

### Test 4: Booking Capacity Conflict
- **Initial Capacity**: 5 confirmed seats.
- **Scenario**: Device A requests 4 seats; Device B concurrently requests 3 seats.
- **Expected Invariant**: Confirmed seats must remain `<= 5`.
- **Fault Demonstration**: Unchecked additive merge confirms 7 seats, exceeding plane/hotel capacity.
- **Repaired Behavior**: Validated strategy confirms first 4 seats and rejects the second request.

### Test 5: Concurrent Task Version Conflict
- **Scenario**: Two devices modify the same task starting from base version 1.
- **Expected Invariant**: Optimistic concurrency control.
- **Fault Demonstration**: Naive last-write-wins silently overwrites Device A's work.
- **Repaired Behavior**: Validated strategy accepts Device A (bumping version to 2) and detects stale version on Device B, rejecting silent overwrite.
