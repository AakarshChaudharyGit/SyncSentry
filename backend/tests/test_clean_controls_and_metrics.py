import pytest
from app.engine.benchmark_suite import BenchmarkSuiteRunner, BENCHMARK_TEST_DEFINITIONS

def test_clean_control_1_valid_sale():
    res = BenchmarkSuiteRunner.execute_test("clean_control_1_valid_sale", "validated_transactional")
    assert res["is_known_fault"] is False
    assert res["true_negative"] is True
    assert res["false_positive"] is False
    assert len(res["violations"]) == 0
    assert res["final_state"]["products"]["P101"]["stock"] == 7
    assert res["replay_verified"] is True

def test_clean_control_2_valid_booking():
    res = BenchmarkSuiteRunner.execute_test("clean_control_2_valid_booking", "validated_transactional")
    assert res["is_known_fault"] is False
    assert res["true_negative"] is True
    assert res["false_positive"] is False
    assert len(res["violations"]) == 0
    assert res["final_state"]["bookings"]["FLIGHT-702"]["confirmed_seats"] == 2
    assert res["replay_verified"] is True

def test_clean_control_3_valid_task_update():
    res = BenchmarkSuiteRunner.execute_test("clean_control_3_valid_task_update", "validated_transactional")
    assert res["is_known_fault"] is False
    assert res["true_negative"] is True
    assert res["false_positive"] is False
    assert len(res["violations"]) == 0
    assert res["final_state"]["tasks"]["TASK-10"]["version"] == 2
    assert res["final_state"]["tasks"]["TASK-10"]["status"] == "in_progress"
    assert res["replay_verified"] is True

def test_clean_control_4_unique_event():
    res = BenchmarkSuiteRunner.execute_test("clean_control_4_unique_event", "idempotent_wrapper")
    assert res["is_known_fault"] is False
    assert res["true_negative"] is True
    assert res["false_positive"] is False
    assert len(res["violations"]) == 0
    assert res["final_state"]["products"]["P101"]["stock"] == 8
    assert res["replay_verified"] is True

def test_clean_control_5_ordered_dependencies():
    res = BenchmarkSuiteRunner.execute_test("clean_control_5_ordered_dependencies", "validated_transactional")
    assert res["is_known_fault"] is False
    assert res["true_negative"] is True
    assert res["false_positive"] is False
    assert len(res["violations"]) == 0
    assert res["final_state"]["products"]["P101"]["stock"] == 8
    assert res["replay_verified"] is True

def test_accuracy_metrics_formulas_and_zero_handling():
    # Test formula directly with zero denominators
    tp = 0
    fp = 0
    fn = 0
    tn = 0
    total = tp + fp + fn + tn
    accuracy = round(((tp + tn) / total) * 100, 2) if total > 0 else None
    precision = round((tp / (tp + fp)) * 100, 2) if (tp + fp) > 0 else None
    recall = round((tp / (tp + fn)) * 100, 2) if (tp + fn) > 0 else None
    f1_score = (
        round((2 * (precision / 100) * (recall / 100) / ((precision / 100) + (recall / 100))) * 100, 2)
        if precision and recall and (precision + recall) > 0
        else None
    )
    assert accuracy is None
    assert precision is None
    assert recall is None
    assert f1_score is None

    # Test illustrative example from prompt: TP=4, FN=1, FP=1, TN=4 -> 80%
    tp, fn, fp, tn = 4, 1, 1, 4
    total = tp + fp + fn + tn
    acc = round(((tp + tn) / total) * 100, 2)
    prec = round((tp / (tp + fp)) * 100, 2)
    rec = round((tp / (tp + fn)) * 100, 2)
    f1 = round((2 * (prec / 100) * (rec / 100) / ((prec / 100) + (rec / 100))) * 100, 2)
    assert acc == 80.0
    assert prec == 80.0
    assert rec == 80.0
    assert f1 == 80.0
