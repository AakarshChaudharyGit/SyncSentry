"""
SyncSentry Complete Project Report Data Collector
Extracts, filters, correlates, and validates all project records from the database
for comprehensive multi-page PDF generation.
"""

from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from app.models.entities import (
    Project, SourceFile, AnalysisRun, AnalysisFinding,
    BusinessRule, Scenario, SimulationRun, SimulationEvent,
    Benchmark, BenchmarkRun
)


def parse_datetime(val: Optional[Any]) -> Optional[datetime]:
    if not val:
        return None
    if isinstance(val, datetime):
        if val.tzinfo is None:
            return val.replace(tzinfo=timezone.utc)
        return val
    if isinstance(val, str):
        val = val.strip()
        if not val:
            return None
        # Handle simple date YYYY-MM-DD
        if len(val) == 10 and "-" in val:
            dt = datetime.strptime(val, "%Y-%m-%d")
            return dt.replace(tzinfo=timezone.utc)
        # Handle ISO strings
        try:
            return datetime.fromisoformat(val.replace("Z", "+00:00"))
        except Exception:
            try:
                return datetime.strptime(val, "%Y-%m-%d %H:%M:%S").replace(tzinfo=timezone.utc)
            except Exception:
                return None
    return None


def format_dt(dt: Optional[datetime]) -> str:
    if not dt:
        return "Not Available"
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.strftime("%Y-%m-%d %H:%M:%S UTC")


class ProjectReportDataCollector:
    def __init__(
        self,
        db: Session,
        project_id: str,
        start_date: Optional[Any] = None,
        end_date: Optional[Any] = None,
        include_simulations: bool = True,
        include_findings: bool = True,
        include_replays: bool = True,
        include_benchmarks: bool = True,
        include_accuracy: bool = True,
    ):
        self.db = db
        self.project_id = project_id
        self.start_dt = parse_datetime(start_date)
        self.end_dt = parse_datetime(end_date)
        if self.end_dt and self.end_dt.hour == 0 and self.end_dt.minute == 0 and self.end_dt.second == 0:
            self.end_dt = self.end_dt.replace(hour=23, minute=59, second=59, microsecond=999999)

        self.include_simulations = include_simulations
        self.include_findings = include_findings
        self.include_replays = include_replays
        self.include_benchmarks = include_benchmarks
        self.include_accuracy = include_accuracy

    def _matches_date(self, dt: Optional[datetime]) -> bool:
        if not dt:
            return True
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        if self.start_dt and dt < self.start_dt:
            return False
        if self.end_dt and dt > self.end_dt:
            return False
        return True

    def collect_all_data(self) -> Dict[str, Any]:
        # 1. Fetch Project
        project = self.db.query(Project).filter(Project.id == self.project_id).first()
        if not project:
            raise ValueError(f"Project not found: {self.project_id}")

        # Determine report period label
        if self.start_dt and self.end_dt:
            period_label = f"{self.start_dt.strftime('%Y-%m-%d')} to {self.end_dt.strftime('%Y-%m-%d')}"
        elif self.start_dt:
            period_label = f"From {self.start_dt.strftime('%Y-%m-%d')} onward"
        elif self.end_dt:
            period_label = f"Up to {self.end_dt.strftime('%Y-%m-%d')}"
        else:
            period_label = "All Available History"

        # 2. Source Files
        source_files = self.db.query(SourceFile).filter(SourceFile.project_id == self.project_id).all()
        source_files_data = [
            {
                "id": sf.id,
                "relative_path": sf.relative_path,
                "language": sf.language,
                "file_size": sf.file_size,
                "analysis_status": sf.analysis_status,
                "created_at": format_dt(sf.created_at)
            }
            for sf in source_files
        ]

        # 3. Analysis Runs & Static Findings
        analysis_runs = self.db.query(AnalysisRun).filter(AnalysisRun.project_id == self.project_id).order_by(AnalysisRun.started_at.desc()).all()
        filtered_analysis_runs = [r for r in analysis_runs if self._matches_date(r.started_at)]

        static_findings_list: List[Dict[str, Any]] = []
        seen_finding_ids = set()

        for ar in filtered_analysis_runs:
            for f in ar.findings:
                if f.id in seen_finding_ids:
                    continue
                seen_finding_ids.add(f.id)
                sf_path = f.source_file.relative_path if f.source_file else "Not Available"
                lines_str = "Not Available"
                if f.start_line is not None and f.end_line is not None and f.start_line != f.end_line:
                    lines_str = f"L{f.start_line}-L{f.end_line}"
                elif f.start_line is not None:
                    lines_str = f"L{f.start_line}"

                severity = "CRITICAL" if f.finding_type in ["concurrency_risk"] else ("MAJOR" if f.finding_type in ["state_mutation"] else "INFO")
                status_val = "Active Static Finding"

                static_findings_list.append({
                    "id": f.id,
                    "title": f.finding_type.replace("_", " ").title(),
                    "category": f.finding_type,
                    "severity": severity,
                    "status": status_val,
                    "short_explanation": f.description or "Not Available",
                    "source_file": sf_path,
                    "line_number": lines_str,
                    "related_invariant": "Not Available",
                    "expected_behaviour": "Thread-safe and race-free local-first operations",
                    "actual_behaviour": f.description or "Not Available",
                    "supporting_evidence": f.evidence or "Not Available",
                    "related_scenario_or_sim_id": "Not Available",
                    "verification_status": "Static-analysis candidate",
                    "finding_nature": "Static-analysis finding",
                    "confidence": f.confidence,
                    "detection_method": f.detection_method or "parser",
                    "created_at": format_dt(ar.started_at)
                })

        # 4. Invariant Candidates & Business Rules
        rules = self.db.query(BusinessRule).filter(BusinessRule.project_id == self.project_id).order_by(BusinessRule.created_at.desc()).all()
        filtered_rules = [r for r in rules if self._matches_date(r.created_at)]
        invariant_candidates_list: List[Dict[str, Any]] = []

        for r in filtered_rules:
            nature = "AI suggestion" if r.source_type == "llm" else "Invariant candidate"
            verification = "Approved Invariant" if r.approval_status == "approved" else ("Rejected Invariant" if r.approval_status == "rejected" else "Invariant candidate")
            invariant_candidates_list.append({
                "id": r.id,
                "title": r.name,
                "category": r.rule_type,
                "severity": (r.severity or "critical").upper(),
                "status": (r.approval_status or "suggested").upper(),
                "short_explanation": r.description or "Not Available",
                "source_file": "Not Available",
                "line_number": "Not Available",
                "related_invariant": r.name,
                "expected_behaviour": f"Scope: {r.evaluation_scope}, Checkpoint: {r.checkpoint}, Definition: {r.rule_definition}",
                "actual_behaviour": "Not Available",
                "supporting_evidence": r.evidence or "Not Available",
                "related_scenario_or_sim_id": "Not Available",
                "verification_status": verification,
                "finding_nature": nature,
                "confidence": r.confidence,
                "created_at": format_dt(r.created_at)
            })

        # 5. Scenarios
        scenarios = self.db.query(Scenario).filter(Scenario.project_id == self.project_id).all()
        scenario_map = {s.id: s for s in scenarios}

        # 6. Simulations
        sim_query = self.db.query(SimulationRun).join(Scenario).filter(Scenario.project_id == self.project_id).order_by(SimulationRun.created_at.desc())
        all_simulations = sim_query.all()
        filtered_simulations = [s for s in all_simulations if self._matches_date(s.created_at)]

        simulations_data: List[Dict[str, Any]] = []
        simulation_violations_list: List[Dict[str, Any]] = []
        investigation_records: List[Dict[str, Any]] = []
        replay_records: List[Dict[str, Any]] = []

        # Map for quick parent sim lookup
        all_sims_by_id = {s.id: s for s in all_simulations}

        for sim in filtered_simulations:
            scen = scenario_map.get(sim.scenario_id)
            scen_name = scen.name if scen else "Unknown Scenario"
            events = self.db.query(SimulationEvent).filter(SimulationEvent.simulation_id == sim.id).order_by(SimulationEvent.sequence_number.asc()).all()

            accepted_ops = [e for e in events if e.processing_status in ["ACCEPTED", "APPLIED", "RECONCILED"]]
            rejected_ops = [e for e in events if e.processing_status == "REJECTED"]
            blocked_ops = [e for e in events if e.processing_status in ["BLOCKED", "DROPPED"]]

            # Track duplicate deliveries
            seen_ops = set()
            duplicates_count = 0
            for e in events:
                if e.operation_id in seen_ops:
                    duplicates_count += 1
                else:
                    seen_ops.add(e.operation_id)

            violations = sim.violations or []
            v_count = len(violations)

            # Determine execution status: PASSED, FAILED, BLOCKED, ERROR, NOT COMPLETED
            if sim.status in ["error", "failed"]:
                exec_status = "ERROR"
            elif sim.status in ["pending", "running", "queued"]:
                exec_status = "NOT COMPLETED"
            elif len(blocked_ops) > 0:
                exec_status = "BLOCKED"
            elif v_count > 0 or sim.convergence_result in ["diverged", "converged_with_violations"]:
                exec_status = "FAILED"
            else:
                exec_status = "PASSED"

            # Parse event sequence summary
            event_seq_summary = []
            for e in events:
                event_seq_summary.append({
                    "step": e.sequence_number,
                    "event_id": e.event_id,
                    "operation_id": e.operation_id,
                    "device_id": e.device_id,
                    "action": e.event_type,
                    "status": e.processing_status,
                    "details": e.event_payload or {}
                })

            sim_entry = {
                "id": sim.id,
                "scenario_id": sim.scenario_id,
                "scenario_name": scen_name,
                "execution_date": format_dt(sim.created_at),
                "completed_date": format_dt(sim.completed_at),
                "strategy_id": sim.strategy_id,
                "engine_version": sim.engine_version or "1.0.0",
                "random_seed": sim.random_seed,
                "initial_state": sim.initial_state_snapshot or {},
                "final_state": sim.final_state or {},
                "device_definitions": sim.device_snapshot or [],
                "event_definitions": sim.event_snapshot or [],
                "delivery_schedule": sim.delivery_schedule_snapshot or [],
                "event_sequence": event_seq_summary,
                "event_delivery_status": f"{len(accepted_ops)} Accepted, {len(rejected_ops)} Rejected, {len(blocked_ops)} Blocked",
                "accepted_operations_count": len(accepted_ops),
                "rejected_operations_count": len(rejected_ops),
                "blocked_operations_count": len(blocked_ops),
                "duplicate_operations_count": duplicates_count,
                "accepted_operations": [e.operation_id for e in accepted_ops],
                "rejected_operations": [e.operation_id for e in rejected_ops],
                "blocked_operations": [e.operation_id for e in blocked_ops],
                "violations": violations,
                "violations_count": v_count,
                "convergence_result": sim.convergence_result or "Not Available",
                "execution_status": exec_status,
                "raw_status": sim.status,
                "replay_of_simulation_id": sim.replay_of_simulation_id,
                "related_findings": [v.get("title") or v.get("violation_type") for v in violations]
            }
            simulations_data.append(sim_entry)

            # Process violations into finding register & investigation records
            for idx, v in enumerate(violations):
                v_title = v.get("title") or f"{v.get('violation_type', 'Invariant Violation').replace('_', ' ').title()}"
                v_sev = (v.get("severity") or "CRITICAL").upper()
                v_rule = v.get("rule_name") or v.get("rule_id") or "Not Available"
                v_expected = v.get("expected_condition") or "Invariant maintained without loss of integrity"
                v_actual = v.get("actual_result") or v.get("explanation") or "Invariant breached during sync"
                v_file = v.get("source_file") or "Not Available"
                v_line = str(v.get("line_number")) if v.get("line_number") is not None else "Not Available"
                v_evidence = v.get("code_evidence") or (f"Step {v.get('step_number')}" if v.get("step_number") is not None else "Observed in execution trace")

                v_entry = {
                    "id": f"{sim.id[:8]}-V{idx+1}",
                    "title": v_title,
                    "category": v.get("category") or "Invariant Violation",
                    "severity": v_sev,
                    "status": "VERIFIED INVARIANT VIOLATION",
                    "short_explanation": v.get("explanation") or "Invariant was violated during multi-device synchronization.",
                    "source_file": v_file,
                    "line_number": v_line,
                    "related_invariant": v_rule,
                    "expected_behaviour": v_expected,
                    "actual_behaviour": v_actual,
                    "supporting_evidence": v_evidence,
                    "related_scenario_or_sim_id": f"Sim {sim.id[:8]} ({scen_name})",
                    "verification_status": "Verified failure",
                    "finding_nature": "Simulation-detected violation",
                    "created_at": format_dt(sim.created_at)
                }
                simulation_violations_list.append(v_entry)

                # Investigation Record
                root_cause = v.get("root_cause_explanation")
                is_confirmed_root_cause = True if root_cause else False
                if not root_cause:
                    root_cause = (
                        f"Unsynchronized concurrent operations under strategy '{sim.strategy_id}' "
                        f"produced state conflict violating invariant '{v_rule}'."
                    )
                    is_confirmed_root_cause = False

                investigation_records.append({
                    "investigation_id": f"INV-{sim.id[:8]}-{idx+1}",
                    "related_finding": v_title,
                    "related_simulation_id": sim.id,
                    "scenario_name": scen_name,
                    "strategy_id": sim.strategy_id,
                    "root_cause_explanation": root_cause,
                    "is_confirmed_root_cause": is_confirmed_root_cause,
                    "relevant_event_sequence": v.get("event_sequence") or [
                        e for e in event_seq_summary if e.get("step") == v.get("step_number")
                    ],
                    "source_evidence": v_evidence,
                    "expected_outcome": v_expected,
                    "actual_outcome": v_actual,
                    "investigation_status": "Verified Invariant Violation",
                    "resolution_notes": (
                        "Verified deterministic failure. Recommended remediation: apply validated transactional sync "
                        "or conflict-free resolution handler."
                    )
                })

            # Check if this simulation is a replay
            if sim.replay_of_simulation_id:
                orig_sim = all_sims_by_id.get(sim.replay_of_simulation_id)
                if orig_sim:
                    orig_state = orig_sim.final_state or {}
                    rep_state = sim.final_state or {}
                    orig_v_count = len(orig_sim.violations or [])
                    rep_v_count = len(sim.violations or [])

                    state_match = (orig_state == rep_state)
                    v_match = (orig_v_count == rep_v_count)
                    is_exact_match = state_match and v_match

                    match_status = "PASSED (Deterministic Reproduction)" if is_exact_match else "DIVERGED"
                    divergence_details = (
                        "Exact final state and violation count verified bit-for-bit."
                        if is_exact_match
                        else f"State divergence detected: original had {orig_v_count} violations, replay had {rep_v_count} violations."
                    )

                    replay_records.append({
                        "original_simulation_id": orig_sim.id,
                        "replay_simulation_id": sim.id,
                        "replay_date": format_dt(sim.created_at),
                        "scenario_name": scen_name,
                        "strategy_used": sim.strategy_id,
                        "inputs_and_config": f"Random Seed: {sim.random_seed}, Engine: {sim.engine_version or '1.0.0'}",
                        "event_schedule": f"{len(sim.event_snapshot or [])} scheduled events",
                        "original_final_state": orig_state,
                        "replay_final_state": rep_state,
                        "original_violations": orig_v_count,
                        "replay_violations": rep_v_count,
                        "match_status": match_status,
                        "is_successful": is_exact_match,
                        "divergence_details": divergence_details
                    })

        # 7. Multi-Strategy Simulation Comparison
        scenario_grouped_sims: Dict[str, List[Dict[str, Any]]] = {}
        for s in simulations_data:
            s_id = s["scenario_id"]
            if s_id not in scenario_grouped_sims:
                scenario_grouped_sims[s_id] = []
            scenario_grouped_sims[s_id].append(s)

        comparisons: List[Dict[str, Any]] = []
        for s_id, s_list in scenario_grouped_sims.items():
            scen_obj = scenario_map.get(s_id)
            scen_name = scen_obj.name if scen_obj else "Unknown Scenario"
            # Distinct strategies executed for this scenario
            unique_strategies = {s["strategy_id"] for s in s_list}
            if len(unique_strategies) > 1 or len(s_list) > 1:
                strategy_entries = []
                for s in s_list:
                    strategy_entries.append({
                        "strategy_name": s["strategy_id"],
                        "simulation_id": s["id"],
                        "execution_date": s["execution_date"],
                        "execution_status": s["execution_status"],
                        "final_state": s["final_state"],
                        "conflicts_count": s["violations_count"],
                        "invariant_violations": s["violations_count"],
                        "accepted_operations": s["accepted_operations_count"],
                        "rejected_operations": s["rejected_operations_count"],
                        "blocked_operations": s["blocked_operations_count"],
                        "convergence": s["convergence_result"]
                    })
                comparisons.append({
                    "scenario_id": s_id,
                    "scenario_name": scen_name,
                    "strategy_count": len(unique_strategies),
                    "runs_count": len(s_list),
                    "strategies": strategy_entries
                })

        # 8. Accuracy Evaluation
        accuracy_data: Optional[Dict[str, Any]] = None
        benchmarks = self.db.query(Benchmark).filter(Benchmark.project_id == self.project_id).all()
        filtered_benchmarks = [b for b in benchmarks if self._matches_date(b.created_at)]

        # Check if benchmark runs contain labelled test results
        found_eval_results = None
        for b in filtered_benchmarks:
            for run in b.runs:
                if run.test_results and len(run.test_results) > 0:
                    found_eval_results = run
                    break
            if found_eval_results:
                break

        if found_eval_results and self.include_accuracy:
            # We have real recorded benchmark evaluation results
            test_cases = found_eval_results.test_results
            tp = found_eval_results.syncsentry_verified_failures
            fp = found_eval_results.syncsentry_false_positives
            fn = found_eval_results.syncsentry_missed_failures
            tn = sum(1 for c in test_cases if c.get("true_negative"))
            total_cases = len(test_cases)
            completed_cases = tp + fp + fn + tn

            acc = round(((tp + tn) / completed_cases) * 100, 2) if completed_cases > 0 else None
            prec = round((tp / (tp + fp)) * 100, 2) if (tp + fp) > 0 else None
            rec = round((tp / (tp + fn)) * 100, 2) if (tp + fn) > 0 else None
            f1 = (
                round((2 * (prec / 100) * (rec / 100) / ((prec / 100) + (rec / 100))) * 100, 2)
                if prec and rec and (prec + rec) > 0
                else None
            )

            accuracy_data = {
                "status": "Evaluated",
                "total_labelled_cases": total_cases,
                "completed_cases": completed_cases,
                "true_positives": tp,
                "false_positives": fp,
                "false_negatives": fn,
                "true_negatives": tn,
                "accuracy": acc,
                "precision": prec,
                "recall": rec,
                "f1_score": f1,
                "confusion_matrix": {
                    "predicted_fault_actual_fault": tp,
                    "predicted_fault_actual_clean": fp,
                    "predicted_clean_actual_fault": fn,
                    "predicted_clean_actual_clean": tn
                },
                "test_cases": test_cases
            }

        # 9. Manual vs SyncSentry Benchmark Measurements
        benchmark_data: Optional[Dict[str, Any]] = None
        completed_benchmark_runs = []
        for b in filtered_benchmarks:
            for r in b.runs:
                if r.manual_total_seconds > 0 and r.syncsentry_total_seconds > 0:
                    completed_benchmark_runs.append((b, r))

        if completed_benchmark_runs and self.include_benchmarks:
            total_manual_time = sum(r.manual_total_seconds for _, r in completed_benchmark_runs)
            total_syncsentry_time = sum(r.syncsentry_total_seconds for _, r in completed_benchmark_runs)
            time_diff = round(total_manual_time - total_syncsentry_time, 2)
            time_saved_pct = round(((total_manual_time - total_syncsentry_time) / total_manual_time) * 100, 2) if total_manual_time > 0 else 0.0

            runs_summary = []
            for b, r in completed_benchmark_runs:
                runs_summary.append({
                    "benchmark_name": b.name,
                    "run_identifier": r.repeat_identifier or f"run-{r.run_number}",
                    "manual_mode": r.manual_mode,
                    "manual_total_seconds": r.manual_total_seconds,
                    "syncsentry_total_seconds": r.syncsentry_total_seconds,
                    "time_saved_seconds": r.time_saved_seconds,
                    "time_saved_percentage": r.time_saved_percentage,
                    "manual_stage_timings": r.manual_stage_timings or {},
                    "syncsentry_stage_timings": r.syncsentry_stage_timings or {},
                    "completed_at": format_dt(r.completed_at)
                })

            benchmark_data = {
                "status": "Measured",
                "completed_runs_count": len(completed_benchmark_runs),
                "total_manual_time_seconds": round(total_manual_time, 2),
                "total_syncsentry_time_seconds": round(total_syncsentry_time, 3),
                "time_difference_seconds": time_diff,
                "time_saved_percentage": time_saved_pct,
                "runs": runs_summary
            }

        # Combine all findings for Section 3
        complete_findings_register: List[Dict[str, Any]] = []
        if self.include_findings:
            complete_findings_register.extend(simulation_violations_list)
            complete_findings_register.extend(static_findings_list)
            complete_findings_register.extend(invariant_candidates_list)

        # 10. Summary Metrics
        total_simulations_count = len(simulations_data)
        passed_simulations_count = sum(1 for s in simulations_data if s["execution_status"] == "PASSED")
        failed_simulations_count = sum(1 for s in simulations_data if s["execution_status"] == "FAILED")
        blocked_simulations_count = sum(1 for s in simulations_data if s["execution_status"] == "BLOCKED")
        error_simulations_count = sum(1 for s in simulations_data if s["execution_status"] == "ERROR")
        incomplete_simulations_count = sum(1 for s in simulations_data if s["execution_status"] == "NOT COMPLETED")

        successful_replays_count = sum(1 for r in replay_records if r.get("is_successful"))

        return {
            "project": {
                "id": project.id,
                "name": project.name,
                "description": project.description if project.description else "Not Available",
                "status": project.status,
                "supported_languages": project.supported_languages or [],
                "is_sample": project.is_sample,
                "created_at": format_dt(project.created_at),
                "updated_at": format_dt(project.updated_at),
                "total_files_analysed": len(source_files_data)
            },
            "report_metadata": {
                "report_id": f"SSR-{project.id[:8]}-{datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')}",
                "generated_at": format_dt(datetime.now(timezone.utc)),
                "report_period": period_label,
                "start_date": format_dt(self.start_dt) if self.start_dt else "Earliest",
                "end_date": format_dt(self.end_dt) if self.end_dt else "Latest",
                "scope_includes": {
                    "simulations": self.include_simulations,
                    "findings": self.include_findings,
                    "replays": self.include_replays,
                    "benchmarks": self.include_benchmarks,
                    "accuracy": self.include_accuracy
                }
            },
            "overview_counts": {
                "total_files_analysed": len(source_files_data),
                "code_analysis_runs": len(filtered_analysis_runs),
                "total_findings": len(complete_findings_register),
                "static_findings_count": len(static_findings_list),
                "invariant_candidates": len(invariant_candidates_list),
                "simulation_violations_count": len(simulation_violations_list),
                "scenarios_count": len(scenarios),
                "simulation_runs": total_simulations_count,
                "replay_runs": len(replay_records)
            },
            "source_files": source_files_data,
            "analysis_runs": [
                {
                    "id": ar.id,
                    "status": ar.status,
                    "started_at": format_dt(ar.started_at),
                    "completed_at": format_dt(ar.completed_at),
                    "summary": ar.summary or "Not Available",
                    "findings_count": len(ar.findings)
                }
                for ar in filtered_analysis_runs
            ],
            "findings_register": complete_findings_register,
            "simulations": simulations_data if self.include_simulations else [],
            "simulation_comparisons": comparisons,
            "investigation_records": investigation_records,
            "replays": replay_records if self.include_replays else [],
            "accuracy_evaluation": accuracy_data,
            "benchmark_measurements": benchmark_data,
            "final_summary": {
                "total_findings": len(complete_findings_register),
                "verified_errors": len(simulation_violations_list),
                "successful_simulations": passed_simulations_count,
                "failed_simulations": failed_simulations_count,
                "blocked_simulations": blocked_simulations_count,
                "error_simulations": error_simulations_count,
                "incomplete_simulations": incomplete_simulations_count,
                "successful_replays": successful_replays_count,
                "accuracy_evaluation_status": accuracy_data["status"] if accuracy_data else "Not Evaluated",
                "benchmark_status": benchmark_data["status"] if benchmark_data else "Not Measured"
            }
        }
