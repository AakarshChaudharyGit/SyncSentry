from typing import Dict, Any, Tuple
from app.engine.simulator import DeterministicSimulator, SimulationResult

class ReplayEngine:
    @staticmethod
    def replay_simulation(
        initial_state_snapshot: Dict[str, Any],
        device_snapshot: list,
        event_snapshot: list,
        rule_snapshot: list,
        strategy_id: str,
        random_seed: int
    ) -> SimulationResult:
        """
        Executes an exact replay of a previously saved simulation using its exact snapshots and seed.
        """
        simulator = DeterministicSimulator(
            initial_state=initial_state_snapshot,
            device_definitions=device_snapshot,
            approved_rules=rule_snapshot,
            random_seed=random_seed
        )
        return simulator.run(
            strategy_id=strategy_id,
            scheduled_events=event_snapshot
        )

    @staticmethod
    def verify_exact_match(original_result: SimulationResult, replay_result: SimulationResult) -> Tuple[bool, list]:
        """
        Verifies that original and replay execution traces and outcomes match identically.
        """
        differences = []

        if original_result.final_state != replay_result.final_state:
            differences.append(f"Final state mismatch: original={original_result.final_state}, replay={replay_result.final_state}")

        if len(original_result.trace) != len(replay_result.trace):
            differences.append(f"Trace length mismatch: original={len(original_result.trace)}, replay={len(replay_result.trace)}")
        else:
            for i, (orig_step, replay_step) in enumerate(zip(original_result.trace, replay_result.trace)):
                if orig_step.action != replay_step.action or orig_step.status != replay_step.status:
                    differences.append(f"Step {i+1} difference: {orig_step.action} vs {replay_step.action}")

        if len(original_result.violations) != len(replay_result.violations):
            differences.append(f"Violations count mismatch: {len(original_result.violations)} vs {len(replay_result.violations)}")

        is_exact = len(differences) == 0
        return is_exact, differences
