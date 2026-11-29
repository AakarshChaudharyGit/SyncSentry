# SyncSentry Error Evidence System Guide

## Purpose
The Error Evidence System provides clear, unambiguous, and verifiable documentation for every synchronization finding discovered by SyncSentry.

## 14-Point Evidence Structure
Whenever an error is investigated, SyncSentry provides:
1. **Finding Title**: Clear name (e.g., `Negative Inventory Conflict (P101)`).
2. **Category**: Classification (`inventory_underflow`, `lost_update`, `capacity_overflow`, etc.).
3. **Severity**: `critical`, `major`, `warning`, or `info`.
4. **Description**: Concise plain-language summary for ordinary users.
5. **Source File**: Originating source file path.
6. **Code Location**: Start and end line numbers when pinpointed by the AST parser.
7. **Relevant Code Evidence**: Snippet of the vulnerable synchronization logic.
8. **Related Invariant**: Business rule violated (e.g., `stock >= 0`).
9. **Expected Behaviour**: Invariant requirement.
10. **Actual Observed Behaviour**: Measured violation outcome (e.g., `stock reached -2`).
11. **Related Event Sequence**: Discrete-event trace showing step-by-step state transitions.
12. **Simulation Run Reference**: UUID and seed of the simulation run.
13. **Suggested Investigation Steps**: Actionable developer mitigation instructions.
14. **Replay Availability & Result**: Verifiable deterministic reproduction status.

## Non-Fabrication Rules
- Source file and line numbers are only shown when identified through actual parser AST inspection.
- When unavailable, the UI explicitly displays: *"Evidence location not available in static AST"*.
- AI suggestions are explicitly labeled as `SUGGESTED` candidate invariants, never treated as confirmed bugs until verified through simulation.
