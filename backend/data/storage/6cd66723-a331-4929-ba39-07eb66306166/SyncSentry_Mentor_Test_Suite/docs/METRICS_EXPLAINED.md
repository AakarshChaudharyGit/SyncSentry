# Accuracy metrics in plain English

- **TP:** a labelled faulty case correctly flagged.
- **FP:** a clean control incorrectly flagged as the target bug.
- **FN:** a labelled faulty case missed.
- **TN:** a clean control correctly left alone.
- **Accuracy:** (TP + TN) / all completed labelled cases.
- **Precision:** TP / (TP + FP).
- **Recall:** TP / (TP + FN).
- **F1:** harmonic mean of precision and recall.

A warning counts as TP only if it identifies the labelled target defect with relevant evidence. Unrelated lint/style warnings do not count. A 10-case demo set is a small demonstration, not a universal performance guarantee.
