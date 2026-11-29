# SyncSentry Demo Project — Offline Inventory

A small, intentionally simplified Python codebase for demonstrating offline-first
inventory synchronization concepts.

## Demo story

- Initial authoritative inventory: 10 laptops.
- Device A records an offline sale of 7.
- Device B records an offline sale of 5.
- When both devices reconnect, different merge strategies can produce different outcomes.

## Concepts to inspect

1. **Lost update:** `last_write_wins_merge` applies one device snapshot and can overwrite
   another device's change.
2. **Unsafe additive merge:** `unsafe_additive_merge` subtracts both sales without
   checking stock, producing -2.
3. **Validated processing:** `process_sale` accepts a sale only when enough stock remains.
4. **Duplicate delivery:** `process_event` uses `operation_id` to avoid applying the same
   logical operation more than once.

## Run the standalone demonstration

From this folder:

```bash
python main.py
```

No third-party packages are required.

## Suggested SyncSentry workflow

1. Import this folder as a codebase (or upload the ZIP if your importer supports ZIP).
2. Run Code Analysis.
3. Review or manually add the invariant: `inventory_quantity >= 0`.
4. Create a scenario with the two events in `scenarios/inventory_conflict.json`.
5. Compare the merge strategies and inspect the generated findings.
6. Replay the same event schedule if your SyncSentry build supports deterministic replay.

This is a teaching/demo codebase, not a production inventory system. The sample is deliberately
small so its behaviour is easy to explain during a hackathon demo.
