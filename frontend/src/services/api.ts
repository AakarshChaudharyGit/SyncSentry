import {
  Project, BusinessRule, Scenario, SimulationRun,
  SimulationTraceStep, DashboardStats, HealthStatus
} from '../types';

const API_BASE = '/api';

class ApiError extends Error {
  code: string;
  details: any[];

  constructor(message: string, code: string = 'API_ERROR', details: any[] = []) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.details = details;
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  try {
    const res = await fetch(url, { ...options, headers });
    if (!res.ok) {
      let errData: any = {};
      try {
        errData = await res.json();
      } catch {
        errData = { error: { message: res.statusText, code: `HTTP_${res.status}` } };
      }
      const err = errData.error || errData.detail || {};
      throw new ApiError(
        err.message || 'An unexpected error occurred',
        err.code || `HTTP_${res.status}`,
        err.details || []
      );
    }
    return (await res.json()) as T;
  } catch (error: any) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(error.message || 'Network request failed', 'NETWORK_ERROR');
  }
}

export const api = {
  // Health
  getHealth: () => request<HealthStatus>('/health'),

  // Dashboard
  getDashboardStats: () => request<DashboardStats>('/dashboard/stats'),

  // Projects
  getProjects: () => request<{ items: Project[]; total: number }>('/projects'),
  getProject: (id: string) => request<Project & { source_files: any[] }>(`/projects/${id}`),
  createProject: (data: { name: string; description?: string; is_sample?: boolean; supported_languages?: string[] }) =>
    request<Project>('/projects', { method: 'POST', body: JSON.stringify(data) }),
  deleteProject: (id: string) =>
    request<{ message: string }>(`/projects/${id}`, { method: 'DELETE' }),

  // Rules
  getRules: (projectId: string, status?: string) =>
    request<{ items: BusinessRule[]; total: number }>(`/projects/${projectId}/rules${status ? `?status=${status}` : ''}`),
  createRule: (projectId: string, data: any) =>
    request<BusinessRule>(`/projects/${projectId}/rules`, { method: 'POST', body: JSON.stringify(data) }),
  updateRule: (ruleId: string, data: any) =>
    request<BusinessRule>(`/rules/${ruleId}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteRule: (ruleId: string) =>
    request<{ message: string }>(`/rules/${ruleId}`, { method: 'DELETE' }),

  // Scenarios
  getScenarios: (projectId: string) =>
    request<{ items: Scenario[]; total: number }>(`/projects/${projectId}/scenarios`),
  getScenario: (scenarioId: string) =>
    request<Scenario>(`/scenarios/${scenarioId}`),
  generateScenario: (projectId: string, template: string, parameters: any) =>
    request<Scenario>(`/projects/${projectId}/scenarios/generate`, {
      method: 'POST',
      body: JSON.stringify({ template, parameters }),
    }),

  // Simulations
  runSimulation: (scenarioId: string, strategyId: string, randomSeed: number = 42) =>
    request<SimulationRun>(`/scenarios/${scenarioId}/simulations`, {
      method: 'POST',
      body: JSON.stringify({ strategy_id: strategyId, random_seed: randomSeed }),
    }),
  getSimulation: (simulationId: string) =>
    request<SimulationRun>(`/simulations/${simulationId}`),
  getSimulationEvents: (simulationId: string) =>
    request<{ simulation_id: string; trace: SimulationTraceStep[] }>(`/simulations/${simulationId}/events`),
  replaySimulation: (simulationId: string, strategyId?: string) =>
    request<SimulationRun>(`/simulations/${simulationId}/replay`, {
      method: 'POST',
      body: JSON.stringify({ strategy_id: strategyId }),
    }),
  compareSimulations: (simulationId: string, compareWithId: string) =>
    request<any>(`/simulations/${simulationId}/compare`, {
      method: 'POST',
      body: JSON.stringify({ compare_with_simulation_id: compareWithId }),
    }),

  // Analysis
  runAnalysis: (projectId: string) =>
    request<any>(`/projects/${projectId}/analysis-runs`, { method: 'POST' }),
  getAnalysis: (analysisId: string) =>
    request<any>(`/analysis-runs/${analysisId}`),

  // Reports
  getReports: (projectId: string) =>
    request<{ items: any[]; total: number }>(`/projects/${projectId}/reports`),
  getReport: (reportId: string) =>
    request<any>(`/reports/${reportId}`),
};
