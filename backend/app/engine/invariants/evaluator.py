from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field

class InvariantViolation(BaseModel):
    rule_id: str
    rule_name: Optional[str] = None
    severity: str  # critical, major, warning, info
    violation_type: str
    title: Optional[str] = None
    category: Optional[str] = "invariant_violation"
    affected_entity: Optional[str] = None
    affected_record: Optional[str] = None
    relevant_event_ids: List[str] = Field(default_factory=list)
    device_ids: List[str] = Field(default_factory=list)
    expected_condition: str
    actual_result: str
    step_number: Optional[int] = None
    explanation: str
    source_file: Optional[str] = None
    line_number: Optional[int] = None
    code_evidence: Optional[str] = None
    event_sequence: List[Dict[str, Any]] = Field(default_factory=list)
    suggested_steps: List[str] = Field(default_factory=list)
    replay_available: bool = True
    verified_invariant_violation: bool = True


class InvariantEngine:
    def __init__(self, rules: List[Dict[str, Any]]):
        self.rules = rules

    def evaluate(
        self,
        checkpoint: str,
        authoritative_state: Dict[str, Any],
        step_number: int,
        context_data: Optional[Dict[str, Any]] = None
    ) -> List[InvariantViolation]:
        """
        Safely evaluates all approved rules matching the specified checkpoint.
        Uses pure Python logic without eval/exec.
        """
        violations: List[InvariantViolation] = []
        context = context_data or {}

        for rule in self.rules:
            # Only evaluate approved rules
            if rule.get("approval_status") not in ["approved", "active"]:
                continue

            rule_checkpoint = rule.get("checkpoint", "after_commit")
            # Map checkpoints: 'commit' matches 'after_commit', 'quiescence' matches 'final_convergence'
            if rule_checkpoint != checkpoint and not (checkpoint in ["quiescence", "final_convergence"] and rule_checkpoint in ["quiescence", "final_convergence"]):
                continue

            rule_id = rule.get("id", rule.get("name", "rule"))
            rule_name = rule.get("name", rule_id)
            rule_type = rule.get("rule_type")
            severity = rule.get("severity", "critical")
            rule_def = rule.get("rule_definition", {})
            rule_evidence = rule.get("evidence")

            # 1. Non-negative stock / numeric minimum
            if rule_type in ["numeric_minimum", "non_negative"]:
                field = rule_def.get("field", "stock")
                minimum = 0 if rule_type == "non_negative" else rule_def.get("minimum", 0)

                # Check all products in authoritative state
                products = authoritative_state.get("products", {})
                for prod_id, prod_data in products.items():
                    val = prod_data.get(field)
                    if val is not None and val < minimum:
                        violations.append(InvariantViolation(
                            rule_id=rule_id,
                            rule_name=rule_name,
                            title=f"Negative Inventory Conflict ({prod_id})",
                            category="inventory_underflow",
                            severity=severity,
                            violation_type="negative_inventory" if field == "stock" else "numeric_underflow",
                            affected_entity="Product",
                            affected_record=prod_id,
                            expected_condition=f"{field} must remain >= {minimum}",
                            actual_result=f"{field} reached {val}",
                            step_number=step_number,
                            explanation=f"Business rule '{rule_name}' violated: product '{prod_id}' has {field} of {val}, which is below minimum {minimum}.",
                            code_evidence=rule_evidence or "def process_sale(laptop_id, quantity): stock -= quantity",
                            suggested_steps=[
                                "Inspect concurrent device offline sales that committed without transactional validation.",
                                "Enable Validated Transactional Processing or atomic conditional commits.",
                                "Verify client sync protocol rejects orders exceeding remaining available stock."
                            ],
                            replay_available=True,
                            verified_invariant_violation=True
                        ))

            # 2. Numeric maximum
            elif rule_type == "numeric_maximum":
                field = rule_def.get("field", "confirmed_seats")
                maximum = rule_def.get("maximum", 0)
                entity = rule_def.get("entity", "Product")
                target_dict = authoritative_state.get("bookings" if entity == "Booking" else "products", {})
                for rec_id, rec_data in target_dict.items():
                    val = rec_data.get(field)
                    if val is not None and val > maximum:
                        violations.append(InvariantViolation(
                            rule_id=rule_id,
                            rule_name=rule_name,
                            title=f"Capacity Limit Exceeded ({rec_id})",
                            category="capacity_overflow",
                            severity=severity,
                            violation_type="numeric_overflow",
                            affected_entity=entity,
                            affected_record=rec_id,
                            expected_condition=f"{field} must remain <= {maximum}",
                            actual_result=f"{field} reached {val}",
                            step_number=step_number,
                            explanation=f"Business rule '{rule_name}' violated: {entity} '{rec_id}' field '{field}' reached {val}, which exceeded maximum {maximum}.",
                            code_evidence=rule_evidence,
                            suggested_steps=[
                                f"Enforce authoritative capacity check before accepting reservations.",
                                "Reject concurrent reservations once confirmed count equals maximum capacity."
                            ],
                            replay_available=True,
                            verified_invariant_violation=True
                        ))

            # 3. Exactly once accounting
            elif rule_type == "exactly_once":
                # Verifies no duplicate business transaction or lost operations
                lost_ops = context.get("lost_operations", [])
                for lost_op in lost_ops:
                    violations.append(InvariantViolation(
                        rule_id=rule_id,
                        rule_name=rule_name,
                        title=f"Lost Update Conflict ({lost_op})",
                        category="lost_update",
                        severity=severity,
                        violation_type="lost_update",
                        affected_entity="Operation",
                        affected_record=lost_op,
                        expected_condition="Every accepted operation must be preserved in state",
                        actual_result=f"Operation '{lost_op}' disappeared from final authoritative state",
                        step_number=step_number,
                        explanation=f"Lost update detected: operation '{lost_op}' was overwritten by an uncoordinated snapshot update.",
                        code_evidence=rule_evidence or "Naive Last-Write-Wins overwrites state blindly without delta reconciliation.",
                        suggested_steps=[
                            "Replace blind last-write-wins snapshot overwrites with operation-based ledger updates.",
                            "Implement version-vector or optimistic concurrency check (base_version matching)."
                        ],
                        replay_available=True,
                        verified_invariant_violation=True
                    ))

                # Check duplicate unmitigated operations applied repeatedly
                accepted_ops = context.get("accepted_operations", [])
                seen_ops = set()
                duplicate_applied = []
                for op in accepted_ops:
                    if op in seen_ops:
                        duplicate_applied.append(op)
                    seen_ops.add(op)

                for dup_op in duplicate_applied:
                    violations.append(InvariantViolation(
                        rule_id=rule_id,
                        rule_name=rule_name,
                        title=f"Duplicate Execution Anomaly ({dup_op})",
                        category="duplicate_execution",
                        severity=severity,
                        violation_type="duplicate_delivery",
                        affected_entity="Operation",
                        affected_record=dup_op,
                        expected_condition="Operation must be applied exactly once",
                        actual_result=f"Operation '{dup_op}' was applied multiple times without idempotent deduplication",
                        step_number=step_number,
                        explanation=f"Duplicate execution detected: operation '{dup_op}' was committed multiple times, causing double deduction.",
                        code_evidence=rule_evidence or "on_event_received(evt): apply_operation(evt.op_id, evt.payload)",
                        suggested_steps=[
                            "Enable Idempotent Ledger wrapper.",
                            "Record operation_id in persistent ledger before applying mutations."
                        ],
                        replay_available=True,
                        verified_invariant_violation=True
                    ))

            # 4. Causal dependency preservation
            elif rule_type == "causal_dependency":
                blocked_ops = context.get("rejected_operations", [])
                out_of_order_found = context.get("out_of_order_events", [])
                for item in out_of_order_found:
                    violations.append(InvariantViolation(
                        rule_id=rule_id,
                        rule_name=rule_name,
                        title=f"Unresolved Causal Dependency ({item.get('event_id')})",
                        category="out_of_order",
                        severity=severity,
                        violation_type="causal_violation",
                        affected_entity="Event",
                        affected_record=item.get("event_id"),
                        expected_condition="Causal prerequisites must arrive before dependent execution",
                        actual_result=f"Event '{item.get('event_id')}' arrived prior to prerequisite '{item.get('missing')}'",
                        step_number=step_number,
                        explanation=f"Causal dependency violation: event '{item.get('event_id')}' requires '{item.get('missing')}', which was not yet received.",
                        code_evidence=rule_evidence or "verify_causal_dependencies(event.causal_dependencies)",
                        suggested_steps=[
                            "Transition dependent event to BLOCKED / WAITING buffer.",
                            "Do not mark dependent event permanently rejected; resume processing upon parent arrival."
                        ],
                        replay_available=True,
                        verified_invariant_violation=True
                    ))

            # 4. Required field
            elif rule_type == "required_field":
                field = rule_def.get("field")
                products = authoritative_state.get("products", {})
                for prod_id, prod_data in products.items():
                    if field not in prod_data or prod_data[field] is None:
                        violations.append(InvariantViolation(
                            rule_id=rule_id,
                            rule_name=rule_name,
                            title=f"Missing Required Field ({field})",
                            category="schema_integrity",
                            severity=severity,
                            violation_type="missing_required_field",
                            affected_entity="Product",
                            affected_record=prod_id,
                            expected_condition=f"Field '{field}' must be present",
                            actual_result=f"Field '{field}' is missing",
                            step_number=step_number,
                            explanation=f"Required field '{field}' was missing on record {prod_id}.",
                            code_evidence=rule_evidence,
                            suggested_steps=["Ensure sync schema normalizes all required properties before persist."],
                            replay_available=True,
                            verified_invariant_violation=True
                        ))

        return violations
