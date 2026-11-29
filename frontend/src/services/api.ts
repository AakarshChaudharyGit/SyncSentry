import {
  Project,
  SourceFile,
  BusinessRule,
  Scenario,
  SimulationRun,
  SimulationTraceStep,
  DashboardStats,
  HealthStatus,
  AnalysisRun,
  AISuggestedRule,
  ReportRecord,
  CompareResult,
} from '../types';

const API_BASE = '/api';

export class ApiError extends Error {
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
  const isFormData = options.body instanceof FormData;
  const headers: Record<string, string> = isFormData
    ? { ...(options.headers as Record<string, string> || {}) }
    : {
        'Content-Type': 'application/json',
        ...(options.headers as Record<string, string> || {}),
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
        err.message || `Request failed (${res.status})`,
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
  // Health & Dashboard
  getHealth: () => request<HealthStatus>('/health'),
  getDashboardStats: () => request<DashboardStats>('/dashboard/stats'),

  // Projects & Uploads
  getProjects: () => request<{ items: Project[]; total: number }>('/projects'),
  getProject: (id: string) => request<Project & { source_files: SourceFile[] }>(`/projects/${id}`),
  createProject: (data: {
    name: string;
    description?: string;
    is_sample?: boolean;
    supported_languages?: string[];
  }) => request<Project>('/projects', { method: 'POST', body: JSON.stringify(data) }),
  deleteProject: (id: string) =>
    request<{ message: string }>(`/projects/${id}`, { method: 'DELETE' }),
  uploadProjectFile: (projectId: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<{ project_id: string; files_extracted: number; files: SourceFile[] }>(
      `/projects/${projectId}/upload`,
      { method: 'POST', body: formData }
    );
  },

  // Code Analysis & AI Rule Discovery
  runAnalysis: (projectId: string, scope: string = 'all') =>
    request<AnalysisRun>(`/projects/${projectId}/analysis-runs?scope=${encodeURIComponent(scope)}`, { method: 'POST' }),
  getAnalysis: (analysisId: string) => request<AnalysisRun>(`/analysis-runs/${analysisId}`),
  aiSuggestRules: (projectId: string) =>
    request<{ suggestions: AISuggestedRule[]; provider: string; model: string; fallback_used: boolean }>(
      `/projects/${projectId}/ai-suggest-rules`,
      { method: 'POST' }
    ),

  // Business Invariants
  getRules: (projectId: string, status?: string) =>
    request<{ items: BusinessRule[]; total: number }>(
      `/projects/${projectId}/rules${status ? `?status=${status}` : ''}`
    ),
  createRule: (projectId: string, data: any) =>
    request<BusinessRule>(`/projects/${projectId}/rules`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateRule: (ruleId: string, data: any) =>
    request<BusinessRule>(`/rules/${ruleId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteRule: (ruleId: string) =>
    request<{ message: string }>(`/rules/${ruleId}`, { method: 'DELETE' }),

  // Scenarios
  getScenarios: (projectId: string) =>
    request<{ items: Scenario[]; total: number }>(`/projects/${projectId}/scenarios`),
  getScenario: (scenarioId: string) => request<Scenario>(`/scenarios/${scenarioId}`),
  createScenario: (projectId: string, data: any) =>
    request<Scenario>(`/projects/${projectId}/scenarios`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  importScenarioJson: (projectId: string, payload: any) =>
    request<Scenario>(`/projects/${projectId}/scenarios/import-json`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  syncMentorSuiteScenarios: (projectId: string) =>
    request<{ status: string; imported_count: number; skipped_count: number; imported: any[]; skipped: any[] }>(
      `/projects/${projectId}/scenarios/sync-mentor-suite`,
      { method: 'POST' }
    ),
  executeAllSupportedScenarios: (projectId: string) =>
    request<{ status: string; executed_count: number; passed_count: number; failed_count: number; results: any[] }>(
      `/projects/${projectId}/scenarios/execute-all-supported`,
      { method: 'POST' }
    ),
  generateScenario: (projectId: string, template: string, parameters: any) =>
    request<Scenario>(`/projects/${projectId}/scenarios/generate`, {
      method: 'POST',
      body: JSON.stringify({ template, parameters }),
    }),

  // Simulations & Replay
  runSimulation: (scenarioId: string, strategyId: string, randomSeed: number = 42) =>
    request<SimulationRun>(`/scenarios/${scenarioId}/simulations`, {
      method: 'POST',
      body: JSON.stringify({ strategy_id: strategyId, random_seed: randomSeed }),
    }),
  getSimulation: (simulationId: string) =>
    request<SimulationRun>(`/simulations/${simulationId}`),
  getSimulationEvents: (simulationId: string) =>
    request<{ simulation_id: string; trace: SimulationTraceStep[] }>(
      `/simulations/${simulationId}/events`
    ),
  replaySimulation: (simulationId: string, strategyId?: string) =>
    request<SimulationRun>(`/simulations/${simulationId}/replay`, {
      method: 'POST',
      body: JSON.stringify({ strategy_id: strategyId }),
    }),
  compareSimulations: (simulationId: string, compareWithId: string) =>
    request<CompareResult>(`/simulations/${simulationId}/compare`, {
      method: 'POST',
      body: JSON.stringify({ compare_with_simulation_id: compareWithId }),
    }),

  // Reports
  getReports: (projectId: string) =>
    request<{ items: ReportRecord[]; total: number }>(`/projects/${projectId}/reports`),
  getReport: (reportId: string) => request<ReportRecord>(`/reports/${reportId}`),
  getProjectReportPreview: (projectId: string, options?: import('../types').PdfReportOptions) => {
    const params = new URLSearchParams();
    if (options?.start_date) params.append('start_date', options.start_date);
    if (options?.end_date) params.append('end_date', options.end_date);
    if (options?.include_simulations !== undefined) params.append('include_simulations', String(options.include_simulations));
    if (options?.include_findings !== undefined) params.append('include_findings', String(options.include_findings));
    if (options?.include_replays !== undefined) params.append('include_replays', String(options.include_replays));
    if (options?.include_benchmarks !== undefined) params.append('include_benchmarks', String(options.include_benchmarks));
    if (options?.include_accuracy !== undefined) params.append('include_accuracy', String(options.include_accuracy));
    const qs = params.toString();
    return request<import('../types').ProjectReportPreview>(`/projects/${projectId}/reports/pdf-preview${qs ? `?${qs}` : ''}`);
  },
  downloadProjectReportPdf: async (projectId: string, options?: import('../types').PdfReportOptions): Promise<string> => {
    const res = await fetch(`/api/projects/${projectId}/reports/generate-pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options || {}),
    });
    if (!res.ok) {
      let errData: any = {};
      try { errData = await res.json(); } catch {}
      throw new Error(errData?.detail?.message || errData?.message || `Failed to generate report (${res.status})`);
    }
    const blob = await res.blob();
    if (!blob || blob.size === 0) {
      throw new Error('Received an empty PDF response from server.');
    }
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    let filename = 'SyncSentry_Project_Report.pdf';
    const cd = res.headers.get('Content-Disposition') || res.headers.get('content-disposition');
    if (cd && cd.includes('filename=')) {
      const match = cd.match(/filename="?([^";]+)"?/);
      if (match && match[1]) filename = match[1].trim();
    }
    if (!filename.toLowerCase().endsWith('.pdf')) {
      filename += '.pdf';
    }
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => window.URL.revokeObjectURL(url), 1500);
    return filename;
  },

  // Benchmark Lab & Accuracy
  getBenchmarkTestSuiteDefinitions: () =>
    request<import('../types').BenchmarkTestCaseDefinition[]>('/benchmarks/test-suite-definitions'),
  evaluateAccuracy: () =>
    request<import('../types').AccuracyEvaluationResult>('/benchmarks/evaluate-accuracy', {
      method: 'POST',
    }),
  getBenchmarks: (projectId: string) =>
    request<{ items: import('../types').Benchmark[]; total: number }>(`/projects/${projectId}/benchmarks`),
  getBenchmark: (benchmarkId: string) =>
    request<import('../types').Benchmark>(`/benchmarks/${benchmarkId}`),
  createBenchmark: (projectId: string, data: any) =>
    request<import('../types').Benchmark>(`/projects/${projectId}/benchmarks`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  recordBenchmarkRun: (benchmarkId: string, data: any) =>
    request<import('../types').BenchmarkRun>(`/benchmarks/${benchmarkId}/runs`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  deleteBenchmark: (benchmarkId: string) =>
    request<void>(`/benchmarks/${benchmarkId}`, {
      method: 'DELETE',
    }),
};
