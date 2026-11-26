from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field

class InvariantViolation(BaseModel):
    rule_id: str
    severity: str  # critical, major, warning, info
    violation_type: str
    affected_entity: Optional[str] = None
    affected_record: Optional[str] = None
    relevant_event_ids: List[str] = Field(default_factory=list)
    device_ids: List[str] = Field(default_factory=list)
    expected_condition: str
    actual_result: str
    step_number: Optional[int] = None
    explanation: str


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
            rule_type = rule.get("rule_type")
            severity = rule.get("severity", "critical")
            rule_def = rule.get("rule_definition", {})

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
                            severity=severity,
                            violation_type="negative_inventory" if field == "stock" else "numeric_underflow",
                            affected_entity="Product",
                            affected_record=prod_id,
                            expected_condition=f"{field} >= {minimum}",
                            actual_result=f"{field} = {val}",
                            step_number=step_number,
                            explanation=f"Business rule '{rule.get('name')}' violated: product '{prod_id}' has {field} of {val}, which is below minimum {minimum}."
                        ))

            # 2. Numeric maximum
            elif rule_type == "numeric_maximum":
                field = rule_def.get("field")
                maximum = rule_def.get("maximum", 0)
                products = authoritative_state.get("products", {})
                for prod_id, prod_data in products.items():
                    val = prod_data.get(field)
                    if val is not None and val > maximum:
                        violations.append(InvariantViolation(
                            rule_id=rule_id,
                            severity=severity,
                            violation_type="numeric_overflow",
                            affected_entity="Product",
                            affected_record=prod_id,
                            expected_condition=f"{field} <= {maximum}",
                            actual_result=f"{field} = {val}",
                            step_number=step_number,
                            explanation=f"Field {field} exceeded maximum {maximum}."
                        ))

            # 3. Exactly once accounting
            elif rule_type == "exactly_once":
                # Verifies no duplicate business transaction or lost operations
                lost_ops = context.get("lost_operations", [])
                for lost_op in lost_ops:
                    violations.append(InvariantViolation(
                        rule_id=rule_id,
                        severity=severity,
                        violation_type="lost_update",
                        affected_entity="Operation",
                        affected_record=lost_op,
                        expected_condition="every accepted operation must be preserved in state",
                        actual_result="operation disappeared from final authoritative state",
                        step_number=step_number,
                        explanation=f"Lost update detected: operation '{lost_op}' was overwritten by an uncoordinated snapshot update."
                    ))

            # 4. Required field
            elif rule_type == "required_field":
                field = rule_def.get("field")
                products = authoritative_state.get("products", {})
                for prod_id, prod_data in products.items():
                    if field not in prod_data or prod_data[field] is None:
                        violations.append(InvariantViolation(
                            rule_id=rule_id,
                            severity=severity,
                            violation_type="missing_required_field",
                            affected_entity="Product",
                            affected_record=prod_id,
                            expected_condition=f"field '{field}' must be present",
                            actual_result=f"field '{field}' is missing",
                            step_number=step_number,
                            explanation=f"Required field '{field}' was missing on record {prod_id}."
                        ))

        return violations
