import { BusinessRule, Project, ReportRecord, Scenario } from '../types';

export type StageStatus = 'completed' | 'current' | 'attention' | 'pending';

export interface WorkflowStage {
  number: number;
  id: string;
  tab: string;
  title: string;
  shortExplanation: string;
  status: StageStatus;
  completedSummary: string;
  attentionSummary: string | null;
  nextActionLabel: string;
}

export interface WorkflowAssessment {
  stages: WorkflowStage[];
  completedCount: number;
  progressPercent: number;
  recommendedStage: WorkflowStage;
}

export function assessProjectWorkflow(params: {
  project: Project | null;
  rules: BusinessRule[];
  scenarios: Scenario[];
  reports: ReportRecord[];
}): WorkflowAssessment {
  const { project, rules, scenarios, reports } = params;

  const hasProject = Boolean(project);
  const isAnalyzed = Boolean(project && (project.status === 'analyzed' || project.source_file_count > 0));
  const approvedRules = rules.filter((r) => r.approval_status === 'approved');
  const suggestedRules = rules.filter((r) => r.approval_status === 'suggested');
  const hasRules = approvedRules.length > 0;
  const hasScenarios = scenarios.length > 0;
  const hasSimulations = reports.length > 0 || (project?.simulation_count || 0) > 0;
  const failedReports = reports.filter(
    (r) =>
      (r.report_data?.violations?.length || 0) > 0 ||
      r.report_data?.convergence === 'diverged' ||
      r.report_data?.convergence === 'converged_with_violations'
  );
  const hasFailures = failedReports.length > 0;

  // Determine raw completion flags
  const done1 = hasProject;
  const done2 = hasProject && project!.status === 'analyzed';
  const done3 = hasProject && hasRules && suggestedRules.length === 0;
  const done4 = hasProject && hasScenarios;
  const done5 = hasProject && hasSimulations;
  // Stage 6 (Failure Investigation) is complete once simulations ran and either no failures exist or failures are available for review
  const done6 = hasProject && hasSimulations && !hasFailures;
  const done7 = hasProject && reports.length > 0;

  // Pick the first incomplete stage as 'current' (or 'attention' if action needed)
  let firstActiveAssigned = false;
  const resolveStatus = (isDone: boolean, needsAttention = false): StageStatus => {
    if (needsAttention) {
      if (!firstActiveAssigned) firstActiveAssigned = true;
      return 'attention';
    }
    if (isDone) return 'completed';
    if (!firstActiveAssigned) {
      firstActiveAssigned = true;
      return 'current';
    }
    return 'pending';
  };

  const stage1: WorkflowStage = {
    number: 1,
    id: 'setup',
    tab: 'projects',
    title: 'Import Project',
    shortExplanation: 'Upload your application files or load the built-in Offline Inventory sample.',
    status: resolveStatus(done1),
    completedSummary: project
      ? `Active: ${project.name} (${project.source_file_count} file${project.source_file_count === 1 ? '' : 's'})`
      : 'No project selected yet',
    attentionSummary: project ? null : 'Import code files or load the Sample Project to start.',
    nextActionLabel: project ? 'Manage Project' : 'Import or Load Project',
  };

  const stage2: WorkflowStage = {
    number: 2,
    id: 'analysis',
    tab: 'analysis',
    title: 'Analyze Code',
    shortExplanation: 'Scan source code to discover state mutations and concurrency risks.',
    status: resolveStatus(done2),
    completedSummary: done2
      ? 'Codebase analyzed for state mutations'
      : isAnalyzed
      ? 'Files uploaded, ready to analyze'
      : 'Not analyzed yet',
    attentionSummary:
      hasProject && !done2 ? 'Run code analysis to discover state mutations and risks.' : null,
    nextActionLabel: done2 ? 'Re-run Analysis' : 'Run Code Analysis',
  };

  const stage3: WorkflowStage = {
    number: 3,
    id: 'invariants',
    tab: 'rules',
    title: 'Review Invariants',
    shortExplanation: 'Inspect and approve safety rules that must never be broken (e.g. stock >= 0).',
    status: resolveStatus(done3, hasProject && suggestedRules.length > 0),
    completedSummary: `${approvedRules.length} approved rule${approvedRules.length === 1 ? '' : 's'}`,
    attentionSummary:
      suggestedRules.length > 0
        ? `${suggestedRules.length} suggested rule(s) waiting for approval.`
        : hasProject && approvedRules.length === 0
        ? 'Approve or add at least one invariant rule.'
        : null,
    nextActionLabel:
      suggestedRules.length > 0 ? 'Review Invariants' : hasRules ? 'Manage Invariants' : 'Add Invariant',
  };

  const stage4: WorkflowStage = {
    number: 4,
    id: 'scenarios',
    tab: 'scenarios',
    title: 'Generate Scenario',
    shortExplanation: 'Configure offline devices, initial state, and concurrent operations.',
    status: resolveStatus(done4),
    completedSummary: `${scenarios.length} scenario${scenarios.length === 1 ? '' : 's'} configured`,
    attentionSummary:
      hasProject && !hasScenarios ? 'Generate a multi-device conflict scenario.' : null,
    nextActionLabel: hasScenarios ? 'Manage Scenarios' : 'Generate Scenario',
  };

  const stage5: WorkflowStage = {
    number: 5,
    id: 'simulation',
    tab: 'simulations',
    title: 'Run Simulation',
    shortExplanation: 'Simulate concurrent multi-device sync and observe event delivery.',
    status: resolveStatus(done5),
    completedSummary: `${reports.length || project?.simulation_count || 0} simulation run(s) recorded`,
    attentionSummary:
      hasProject && hasScenarios && !hasSimulations
        ? 'Run your first simulation to test sync strategies.'
        : null,
    nextActionLabel: hasSimulations ? 'Run Another Simulation' : 'Run Simulation',
  };

  const stage6: WorkflowStage = {
    number: 6,
    id: 'investigation',
    tab: 'investigation',
    title: 'Investigate Failure',
    shortExplanation: 'Inspect why conflicts broke invariants and identify the offending event.',
    status: resolveStatus(done6, hasFailures),
    completedSummary: hasFailures
      ? `${failedReports.length} run(s) with invariant violations`
      : hasSimulations
      ? 'No unresolved violations detected'
      : 'Waiting for simulation results',
    attentionSummary: hasFailures
      ? `${failedReports.length} failure(s) need root-cause inspection or strategy fix.`
      : null,
    nextActionLabel: hasFailures ? 'Investigate Failure' : 'Inspect Results',
  };

  const stage7: WorkflowStage = {
    number: 7,
    id: 'reports',
    tab: 'reports',
    title: 'Replay and Export Report',
    shortExplanation: 'Verify deterministic bit-identical replay and export audit reports.',
    status: resolveStatus(done7),
    completedSummary: `${reports.length} report${reports.length === 1 ? '' : 's'} available`,
    attentionSummary: hasProject && reports.length === 0 ? 'Reports generate automatically after simulations.' : null,
    nextActionLabel: 'Replay & Export Report',
  };

  const stages = [stage1, stage2, stage3, stage4, stage5, stage6, stage7];
  const completedCount = stages.filter((s) => s.status === 'completed').length;
  const progressPercent = Math.round((completedCount / stages.length) * 100);

  const recommendedStage =
    stages.find((s) => s.status === 'attention') ||
    stages.find((s) => s.status === 'current') ||
    stages[4]; // Simulation workspace as default hub when everything is green

  return {
    stages,
    completedCount,
    progressPercent,
    recommendedStage,
  };
}
