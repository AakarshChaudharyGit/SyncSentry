export interface Project {
  id: string;
  name: string;
  description?: string;
  status: string;
  supported_languages: string[];
  is_sample: boolean;
  source_file_count: number;
  rule_count: number;
  scenario_count: number;
  simulation_count: number;
  created_at: string;
  updated_at: string;
}

export interface SourceFile {
  id: string;
  relative_path: string;
  language: string;
  file_size: number;
  content_hash: string;
  analysis_status: string;
}

export interface AnalysisFinding {
  id: string;
  finding_type: string;
  description: string;
  start_line?: number;
  end_line?: number;
  evidence?: string;
  detection_method: string;
  confidence: number;
  limitations?: string[];
}

export interface AnalysisRun {
  id: string;
  project_id: string;
  status: string;
  summary?: string;
  started_at: string;
  completed_at?: string;
  analyzer_version: string;
  findings: AnalysisFinding[];
}

export interface AISuggestedRule {
  name: string;
  description: string;
  rule_type: string;
  rule_definition: Record<string, any>;
  evaluation_scope: string;
  checkpoint: string;
  severity: 'critical' | 'major' | 'warning' | 'info';
  evidence?: string;
  confidence: number;
}

export interface BusinessRule {
  id: string;
  project_id: string;
  name: string;
  description: string;
  rule_type: string;
  rule_definition: Record<string, any>;
  evaluation_scope: string;
  checkpoint: string;
  severity: 'critical' | 'major' | 'warning' | 'info';
  source_type: 'parser' | 'heuristic' | 'llm' | 'user';
  evidence?: string;
  confidence: number;
  approval_status: 'suggested' | 'approved' | 'rejected';
  created_at: string;
  updated_at: string;
}

export interface ScenarioDevice {
  id: string;
  name: string;
  initial_state?: Record<string, any>;
}

export interface ScenarioEvent {
  event_id: string;
  operation_id: string;
  device_id: string;
  scheduled_time: number;
  entity_type?: string;
  entity_id?: string;
  operation_type?: string;
  payload: Record<string, any>;
  causal_dependencies?: string[];
}

export interface Scenario {
  id: string;
  project_id: string;
  name: string;
  description?: string;
  category: string;
  initial_state: Record<string, any>;
  device_definitions: ScenarioDevice[];
  event_definitions: ScenarioEvent[];
  delivery_schedule: Array<any>;
  configuration: Record<string, any>;
  selected_rule_ids: string[];
  schema_version: string;
  created_at: string;
}

export interface SimulationViolation {
  rule_id: string;
  rule_name?: string;
  severity: string;
  violation_type: string;
  title?: string;
  category?: string;
  affected_entity?: string;
  affected_record?: string;
  relevant_event_ids?: string[];
  device_ids?: string[];
  expected_condition?: string;
  actual_result?: string;
  step_number?: number;
  explanation: string;
  source_file?: string;
  line_number?: number;
  code_evidence?: string;
  event_sequence?: Array<{
    step: number;
    logical_time: number;
    event_id: string;
    operation_id: string;
    device_id: string;
    action: string;
    status: string;
    explanation?: string;
  }>;
  suggested_steps?: string[];
  replay_available?: boolean;
  verified_invariant_violation?: boolean;
}

export interface SimulationRun {
  id: string;
  scenario_id: string;
  status: string;
  strategy_id: string;
  engine_version: string;
  strategy_version: string;
  random_seed: number;
  initial_state_snapshot: Record<string, any>;
  final_state?: Record<string, any>;
  violations: SimulationViolation[];
  convergence_result?: string;
  replay_of_simulation_id?: string;
  created_at: string;
  completed_at?: string;
}

export interface SimulationTraceStep {
  step: number;
  logical_time: number;
  event_id: string;
  operation_id: string;
  device_id: string;
  action: string;
  status: string;
  details: Record<string, any>;
  previous_state?: Record<string, any>;
  resulting_state?: Record<string, any>;
  explanation?: string;
}

export interface ReportRecord {
  id: string;
  project_id: string;
  simulation_id: string;
  report_data: {
    simulation_id: string;
    project_id: string;
    scenario_name: string;
    strategy_id: string;
    final_state: Record<string, any>;
    convergence: string;
    violations: SimulationViolation[];
    trace: SimulationTraceStep[];
  };
  export_format: string;
  created_at: string;
}

export interface CompareResult {
  simulation_a: SimulationRun;
  simulation_b: SimulationRun;
  differences: {
    strategy_a: string;
    strategy_b: string;
    final_state_a: Record<string, any>;
    final_state_b: Record<string, any>;
    violations_a_count: number;
    violations_b_count: number;
    convergence_a: string;
    convergence_b: string;
    state_identical: boolean;
  };
}

export interface DashboardStats {
  total_projects: number;
  analyzed_projects: number;
  total_simulations: number;
  passed_simulations: number;
  failed_simulations: number;
  confirmed_violations: number;
  recent_activity: Array<{
    type: string;
    title: string;
    timestamp?: string;
    project_id?: string;
  }>;
}

export interface HealthStatus {
  status: string;
  version: string;
  database: string;
  timestamp: string;
}

export interface AccuracyEvaluationResult {
  total_cases: number;
  completed_cases?: number;
  not_run_count?: number;
  faulty_cases_count: number;
  clean_cases_count: number;
  true_positives: number;
  false_positives: number;
  false_negatives: number;
  true_negatives: number;
  accuracy: number | null;
  precision: number | null;
  recall: number | null;
  f1_score: number | null;
  confusion_matrix: {
    predicted_fault_actual_fault: number;
    predicted_fault_actual_clean: number;
    predicted_clean_actual_fault: number;
    predicted_clean_actual_clean: number;
  };
  simulation_correctness_rate: number;
  cases: Array<{
    test_id: string;
    test_name: string;
    category: string;
    strategy_id: string;
    random_seed: number;
    initial_state: Record<string, any>;
    final_state: Record<string, any>;
    violations: SimulationViolation[];
    convergence_result: string;
    accepted_operations: string[];
    rejected_operations: string[];
    lost_operations: string[];
    duplicate_deliveries_count: number;
    trace: any[];
    is_known_fault: boolean;
    true_positive: boolean;
    false_positive: boolean;
    false_negative: boolean;
    true_negative: boolean;
    replay_verified: boolean;
    replay_differences?: string[];
    replay_final_state?: Record<string, any>;
    replay_trace?: any[];
    original_run_id?: string;
    replay_run_id?: string;
    source_evidence_ref?: string;
    case_code?: string;
    expected_ground_truth?: string;
    predicted_class?: string;
    classification?: string;
    not_run?: boolean;
    evidence_reference?: string;
  }>;
}

export interface BenchmarkTestCaseDefinition {
  id: string;
  category: string;
  name: string;
  description: string;
  expected_invariant: string;
  ground_truth_fault_present_in: string[];
  ground_truth_repaired_in: string[];
  default_strategy: string;
  repaired_strategy: string;
  initial_state: Record<string, any>;
  device_definitions: any[];
  events: any[];
  rules: any[];
}

export interface BenchmarkRun {
  id: string;
  benchmark_id: string;
  run_number: number;
  repeat_identifier: string;
  manual_mode: 'timer' | 'manual_entry';
  manual_stage_timings: Record<string, number>;
  manual_total_seconds: number;
  manual_notes?: string;
  manual_errors_identified: number;
  manual_errors_missed: number;
  manual_root_cause_result?: string;
  manual_verification_result?: string;
  syncsentry_stage_timings: Record<string, number>;
  syncsentry_total_seconds: number;
  syncsentry_manual_action_seconds: number;
  syncsentry_findings_count: number;
  syncsentry_verified_failures: number;
  syncsentry_false_positives: number;
  syncsentry_missed_failures: number;
  syncsentry_reproductions_count: number;
  syncsentry_replay_success_count: number;
  test_results: Array<{
    test_id: string;
    test_name: string;
    category: string;
    strategy_id: string;
    random_seed: number;
    initial_state: Record<string, any>;
    final_state: Record<string, any>;
    violations: SimulationViolation[];
    convergence_result: string;
    accepted_operations: string[];
    rejected_operations: string[];
    lost_operations: string[];
    duplicate_deliveries_count: number;
    trace: any[];
    is_known_fault: boolean;
    true_positive: boolean;
    false_positive: boolean;
    false_negative: boolean;
    true_negative: boolean;
    replay_verified: boolean;
    replay_differences?: string[];
  }>;
  time_saved_seconds?: number;
  time_saved_percentage?: number;
  precision?: number;
  recall?: number;
  created_at: string;
  completed_at?: string;
}

export interface Benchmark {
  id: string;
  project_id: string;
  name: string;
  description?: string;
  project_version?: string;
  test_scenario_ids: string[];
  participant_id?: string;
  status: string;
  created_at: string;
  updated_at: string;
  runs: BenchmarkRun[];
}

export interface PdfReportOptions {
  start_date?: string;
  end_date?: string;
  include_simulations?: boolean;
  include_findings?: boolean;
  include_replays?: boolean;
  include_benchmarks?: boolean;
  include_accuracy?: boolean;
}

export interface ProjectReportPreview {
  project: {
    id: string;
    name: string;
    description: string;
    status: string;
    supported_languages: string[];
    is_sample: boolean;
    created_at: string;
    updated_at: string;
    total_files_analysed: number;
  };
  metadata: {
    report_id: string;
    generated_at: string;
    report_period: string;
    start_date: string;
    end_date: string;
    scope_includes: Record<string, boolean>;
  };
  overview_counts: {
    total_files_analysed: number;
    code_analysis_runs: number;
    total_findings: number;
    static_findings_count: number;
    invariant_candidates: number;
    simulation_violations_count: number;
    scenarios_count: number;
    simulation_runs: number;
    replay_runs: number;
  };
  final_summary: {
    total_findings: number;
    verified_errors: number;
    successful_simulations: number;
    failed_simulations: number;
    blocked_simulations: number;
    error_simulations: number;
    incomplete_simulations: number;
    successful_replays: number;
    accuracy_evaluation_status: string;
    benchmark_status: string;
  };
  has_accuracy_data: boolean;
  has_benchmark_data: boolean;
}

