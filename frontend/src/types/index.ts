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

export interface Scenario {
  id: string;
  project_id: string;
  name: string;
  description?: string;
  category: string;
  initial_state: Record<string, any>;
  device_definitions: Array<{ id: string; name: string }>;
  event_definitions: Array<any>;
  delivery_schedule: Array<any>;
  configuration: Record<string, any>;
  selected_rule_ids: string[];
  schema_version: string;
  created_at: string;
}

export interface SimulationViolation {
  rule_id: string;
  severity: string;
  violation_type: string;
  affected_entity?: string;
  affected_record?: string;
  expected_condition?: string;
  actual_result?: string;
  step_number?: number;
  explanation: string;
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
