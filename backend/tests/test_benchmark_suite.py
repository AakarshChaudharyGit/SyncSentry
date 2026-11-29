import pytest
from app.engine.benchmark_suite import BenchmarkSuiteRunner, BENCHMARK_TEST_DEFINITIONS

def test_benchmark_test_definitions():
    tests = BenchmarkSuiteRunner.get_test_definitions()
    assert len(tests) == 10
    ids = [t["id"] for t in tests]
    assert "sync_test_1_concurrent_inventory" in ids
    assert "sync_test_2_duplicate_delivery" in ids
    assert "sync_test_3_out_of_order_dependencies" in ids
    assert "sync_test_4_booking_capacity" in ids
    assert "sync_test_5_task_version_conflict" in ids
    assert "clean_control_1_valid_sale" in ids
    assert "clean_control_2_valid_booking" in ids

def test_test_1_concurrent_inventory_sales():
    # Unsafe additive produces negative inventory violation
    res_unsafe = BenchmarkSuiteRunner.execute_test("sync_test_1_concurrent_inventory", "unsafe_additive")
    assert res_unsafe["is_known_fault"] is True
    assert res_unsafe["true_positive"] is True
    assert len(res_unsafe["violations"]) > 0
    assert res_unsafe["replay_verified"] is True

    # Validated transactional accepts Device A and rejects Device B
    res_valid = BenchmarkSuiteRunner.execute_test("sync_test_1_concurrent_inventory", "validated_transactional")
    assert res_valid["final_state"]["products"]["P101"]["stock"] == 3
    assert "op_sale_a" in res_valid["accepted_operations"]
    assert "op_sale_b" in res_valid["rejected_operations"]
    assert len(res_valid["violations"]) == 0
    assert res_valid["replay_verified"] is True

def test_test_2_duplicate_delivery():
    # Validated transactional without idempotency doubles deduction
    res_raw = BenchmarkSuiteRunner.execute_test("sync_test_2_duplicate_delivery", "validated_transactional")
    assert res_raw["final_state"]["products"]["P101"]["stock"] == 2 # 10 - 4 - 4

    # Idempotent wrapper processes only once
    res_safe = BenchmarkSuiteRunner.execute_test("sync_test_2_duplicate_delivery", "idempotent_wrapper")
    assert res_safe["final_state"]["products"]["P101"]["stock"] == 6 # 10 - 4
    assert res_safe["duplicate_deliveries_count"] == 1
    assert res_safe["replay_verified"] is True

def test_test_3_out_of_order_dependencies():
    res = BenchmarkSuiteRunner.execute_test("sync_test_3_out_of_order_dependencies", "validated_transactional")
    # Dependent event placed in BLOCKED / WAITING
    assert any(step["status"] == "BLOCKED" for step in res["trace"])
    assert res["replay_verified"] is True

def test_test_4_booking_capacity():
    res_safe = BenchmarkSuiteRunner.execute_test("sync_test_4_booking_capacity", "validated_transactional")
    assert res_safe["final_state"]["bookings"]["FLIGHT-702"]["confirmed_seats"] == 4
    assert "op_book_4" in res_safe["accepted_operations"]
    assert "op_book_3" in res_safe["rejected_operations"]
    assert res_safe["replay_verified"] is True

def test_test_5_task_version_conflict():
    res_safe = BenchmarkSuiteRunner.execute_test("sync_test_5_task_version_conflict", "validated_transactional")
    assert "op_task_edit_a" in res_safe["accepted_operations"]
    assert "op_task_edit_b" in res_safe["rejected_operations"]
    assert res_safe["replay_verified"] is True
