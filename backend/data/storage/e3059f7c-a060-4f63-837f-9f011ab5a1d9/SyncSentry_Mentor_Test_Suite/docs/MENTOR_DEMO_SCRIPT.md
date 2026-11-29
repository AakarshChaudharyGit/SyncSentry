# Mentor demo script (5–7 minutes)

1. Explain that the pack contains five labelled faulty cases and five clean controls.
2. Inventory: initial 10, Device A sells 7, Device B sells 5. Faulty additive result is -2. The corrected A-first transaction accepts A, rejects B and ends at 3.
3. Duplicate delivery: two delivery event IDs represent one logical operation. Correct processing applies the operation once.
4. Out-of-order dependency: dependent event should wait until the prerequisite is available.
5. Booking race: 2 seats are already booked; two devices request 3 each. Confirmed capacity must not exceed 5.
6. Task version: both devices expect version 0. The first valid update increments to 1; the stale second update is rejected.
7. Show clean controls so valid operations are not reported as the target bug.
8. Show actual SyncSentry evidence and labelled prediction results. Explain TP, FP, FN and TN.
9. Show measured manual-vs-SyncSentry timings, paired runs and test conditions.

Important: The local runner verifies this sample's deliberately faulty and corrected implementations. It does NOT prove that SyncSentry detected them. Count a case as detected only if the actual SyncSentry run produces relevant evidence.
