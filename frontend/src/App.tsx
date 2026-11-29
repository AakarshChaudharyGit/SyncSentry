import React, { useState, useEffect, useMemo } from 'react';
import { AppLayout } from './layouts/AppLayout';
import { api } from './services/api';
import {
  BusinessRule,
  DashboardStats,
  Project,
  HealthStatus,
  Scenario,
  ReportRecord,
} from './types';
import { ToastProvider, useToast } from './components/ui/ToastProvider';
import { assessProjectWorkflow } from './utils/workflow';
import { preferences } from './utils/preferences';
import {
  tutorialStore,
  INTERACTIVE_TOUR_STEPS,
} from './utils/tutorialData';
import { TutorialCentreModal } from './components/tutorial/TutorialCentreModal';
import { InteractiveTourOverlay } from './components/tutorial/InteractiveTourOverlay';
import { ContextHelp } from './components/ui/ContextHelp';
import { Tooltip } from './components/ui/Tooltip';
import { WorkflowStepper } from './components/WorkflowStepper';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip as RechartsTooltip } from 'recharts';
import { ProjectsPage } from './pages/ProjectsPage';
import { AnalysisPage } from './pages/AnalysisPage';
import { RulesPage } from './pages/RulesPage';
import { ScenariosPage } from './pages/ScenariosPage';
import { SimulationsPage } from './pages/SimulationsPage';
import { ConsistencyPage } from './pages/ConsistencyPage';
import { InvestigationPage } from './pages/InvestigationPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { BenchmarkLabPage } from './pages/BenchmarkLabPage';
import { AccuracyExamplesPage } from './pages/AccuracyExamplesPage';
import { GeneratePdfReportModal } from './components/GeneratePdfReportModal';
import {
  AlertTriangle,
  RefreshCw,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  XCircle,
  FolderGit2,
  Bug,
  Plus,
  Play,
  RotateCcw,
  Sliders,
  FileText,
  Activity,
  Layers,
  Clock,
  ShieldCheck,
  BookOpen,
  HelpCircle,
  Compass,
  FileCode2,
  Scale,
  GitFork,
  PlaySquare,
  Server,
  Smartphone,
  Cpu,
} from 'lucide-react';

const SEED_STORAGE_KEY = 'syncsentry_default_seed';

const AppInner: React.FC = () => {
  const { notify } = useToast();
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(() =>
    preferences.getLastProjectId()
  );
  const [selectedScenarioId, setSelectedScenarioId] = useState<string | null>(null);
  const [projectRules, setProjectRules] = useState<BusinessRule[]>([]);
  const [projectScenarios, setProjectScenarios] = useState<Scenario[]>([]);
  const [projectReports, setProjectReports] = useState<ReportRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [launchingDemo, setLaunchingDemo] = useState(false);
  const [rerunningSimId, setRerunningSimId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Tutorial Centre & Tour state
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [tourActive, setTourActive] = useState(false);
  const [tourStepIdx, setTourStepIdx] = useState(0);
  const [overviewPdfModalOpen, setOverviewPdfModalOpen] = useState(false);

  const [defaultSeed, setDefaultSeed] = useState<number>(() => {
    const saved = localStorage.getItem(SEED_STORAGE_KEY);
    return saved ? parseInt(saved, 10) || 42 : 42;
  });

  const handleSetDefaultSeed = (seed: number) => {
    setDefaultSeed(seed);
    localStorage.setItem(SEED_STORAGE_KEY, String(seed));
  };

  const selectProject = (id: string | null) => {
    setSelectedProjectId(id);
    preferences.setLastProjectId(id);
  };

  const loadProjectContext = async (projectId: string) => {
    try {
      const [rulesRes, scenRes, repRes] = await Promise.all([
        api.getRules(projectId),
        api.getScenarios(projectId),
        api.getReports(projectId),
      ]);
      setProjectRules(rulesRes.items);
      setProjectScenarios(scenRes.items);
      setProjectReports(repRes.items);
    } catch {
      setProjectRules([]);
      setProjectScenarios([]);
      setProjectReports([]);
    }
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [healthRes, statsRes, projectsRes] = await Promise.all([
        api.getHealth(),
        api.getDashboardStats(),
        api.getProjects(),
      ]);
      setHealth(healthRes);
      setStats(statsRes);
      setProjects(projectsRes.items);

      const savedId = preferences.getLastProjectId();
      const activeId =
        selectedProjectId && projectsRes.items.some((p) => p.id === selectedProjectId)
          ? selectedProjectId
          : savedId && projectsRes.items.some((p) => p.id === savedId)
          ? savedId
          : projectsRes.items[0]?.id || null;

      if (activeId) {
        selectProject(activeId);
        await loadProjectContext(activeId);
      } else {
        selectProject(null);
        setProjectRules([]);
        setProjectScenarios([]);
        setProjectReports([]);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to connect to SyncSentry backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedProjectId) {
      loadProjectContext(selectedProjectId);
    }
  }, [selectedProjectId, currentTab]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  const workflow = useMemo(
    () =>
      assessProjectWorkflow({
        project: selectedProject,
        rules: projectRules,
        scenarios: projectScenarios,
        reports: projectReports,
      }),
    [selectedProject, projectRules, projectScenarios, projectReports]
  );

  const recentProjects = useMemo(() => {
    const recentIds = preferences.getRecentProjectIds();
    const sorted = [...projects].sort((a, b) => {
      const idxA = recentIds.indexOf(a.id);
      const idxB = recentIds.indexOf(b.id);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });
    return sorted.slice(0, 4);
  }, [projects, selectedProjectId]);

  const failedReports = useMemo(
    () =>
      projectReports.filter(
        (r) =>
          (r.report_data?.violations?.length || 0) > 0 ||
          r.report_data?.convergence === 'diverged' ||
          r.report_data?.convergence === 'converged_with_violations'
      ),
    [projectReports]
  );

  // Live System Overview Metrics & 6 Dashboard Primary KPIs
  const totalProjectsCount = stats?.total_projects ?? projects.length;
  const analysisResultsCount =
    stats?.analyzed_projects ?? projects.filter((p) => p.status === 'analyzed').length;
  const scenariosCreatedCount =
    projects.reduce((sum, p) => sum + (p.scenario_count || 0), 0) || projectScenarios.length;
  const simulationsRunCount = stats?.total_simulations ?? projectReports.length;
  const detectedConflictsCount = stats?.confirmed_violations ?? failedReports.length;

  const passedSimulationsCount =
    stats?.passed_simulations ?? Math.max(0, simulationsRunCount - failedReports.length);
  const failedSimulationsCount = stats?.failed_simulations ?? failedReports.length;

  const simulationPieData = useMemo(() => {
    if (simulationsRunCount === 0) {
      return [{ name: 'Ready to Run', value: 1, color: '#28323F' }];
    }
    const data = [
      { name: 'Clean Convergence', value: passedSimulationsCount, color: '#91C995' },
      { name: 'Detected Conflicts', value: detectedConflictsCount, color: '#E87979' },
    ].filter((item) => item.value > 0);
    return data.length > 0 ? data : [{ name: 'Simulated', value: simulationsRunCount, color: '#B5D67A' }];
  }, [simulationsRunCount, passedSimulationsCount, detectedConflictsCount]);

  const systemMetrics = useMemo(() => {
    return {
      totalSims: simulationsRunCount,
      cleanSims: passedSimulationsCount,
      failedSims: failedSimulationsCount,
      violationsCount: detectedConflictsCount,
    };
  }, [simulationsRunCount, passedSimulationsCount, failedSimulationsCount, detectedConflictsCount]);

  const handleLaunchInventoryDemo = async () => {
    setLaunchingDemo(true);
    try {
      const sample = await api.createProject({
        name: 'Offline Inventory Manager',
        description:
          'Primary Benchmark: Initial stock 10. Device A sells 7 and Device B sells 5 offline before synchronizing.',
        is_sample: true,
        supported_languages: ['python'],
      });
      await api.createRule(sample.id, {
        name: 'Non-negative inventory',
        description: 'Authoritative stock must never drop below zero.',
        rule_type: 'numeric_minimum',
        rule_definition: { field: 'stock', minimum: 0, entity: 'Product' },
        evaluation_scope: 'authoritative_state',
        checkpoint: 'after_commit',
        severity: 'critical',
        source_type: 'heuristic',
        evidence: 'inventory.py: update_stock() validates delta against stock',
        confidence: 0.98,
        approval_status: 'approved',
      });
      const scen = await api.generateScenario(sample.id, 'concurrent_sales_conflict', {
        initial_stock: 10,
        sale_a: 7,
        sale_b: 5,
        random_seed: defaultSeed,
      });
      await api.runSimulation(scen.id, 'unsafe_additive', defaultSeed);
      selectProject(sample.id);
      setSelectedScenarioId(scen.id);
      preferences.setProjectSimConfig(sample.id, {
        scenarioId: scen.id,
        strategyId: 'unsafe_additive',
        seed: defaultSeed,
      });
      await loadData();
      notify(
        'Offline Inventory Benchmark created and simulated with Unsafe Additive (invariant violation detected).',
        'warning',
        'BENCHMARK READY'
      );
      setCurrentTab('simulations');
    } catch (err: any) {
      notify(err.message || 'Failed to launch inventory demo', 'error');
    } finally {
      setLaunchingDemo(false);
    }
  };

  const handleRunAgain = async (report: ReportRecord) => {
    setRerunningSimId(report.simulation_id);
    try {
      const replayed = await api.replaySimulation(report.simulation_id);
      notify(
        `Re-executed ${replayed.strategy_id} (Seed ${replayed.random_seed}): ${replayed.violations.length} violation(s).`,
        replayed.violations.length > 0 ? 'warning' : 'success',
        'RUN AGAIN'
      );
      await loadData();
    } catch (err: any) {
      notify(err.message || 'Could not re-run simulation', 'error');
    } finally {
      setRerunningSimId(null);
    }
  };

  // Interactive Product Tour handlers
  const handleStartTour = () => {
    setTourStepIdx(0);
    setTourActive(true);
    setCurrentTab(INTERACTIVE_TOUR_STEPS[0].tab);
  };

  const handleNextTourStep = () => {
    if (tourStepIdx < INTERACTIVE_TOUR_STEPS.length - 1) {
      const nextIdx = tourStepIdx + 1;
      setTourStepIdx(nextIdx);
      setCurrentTab(INTERACTIVE_TOUR_STEPS[nextIdx].tab);
    } else {
      handleFinishTour();
    }
  };

  const handlePrevTourStep = () => {
    if (tourStepIdx > 0) {
      const prevIdx = tourStepIdx - 1;
      setTourStepIdx(prevIdx);
      setCurrentTab(INTERACTIVE_TOUR_STEPS[prevIdx].tab);
    }
  };

  const handleFinishTour = () => {
    setTourActive(false);
    tutorialStore.markTourCompleted();
    notify('Interactive tour completed! You can replay it anytime from the Tutorial Centre.', 'success');
  };

  return (
    <AppLayout
      currentTab={currentTab}
      onTabChange={setCurrentTab}
      selectedProject={selectedProject}
      projects={projects}
      health={health}
      defaultSeed={defaultSeed}
      workflowStages={workflow.stages}
      onOpenTutorialCentre={() => setTutorialOpen(true)}
      onStartTour={handleStartTour}
    >
      {/* Interactive Tour Overlay */}
      {tourActive && (
        <InteractiveTourOverlay
          currentStepIndex={tourStepIdx}
          onNext={handleNextTourStep}
          onPrev={handlePrevTourStep}
          onSkip={() => setTourActive(false)}
          onFinish={handleFinishTour}
        />
      )}

      {/* Tutorial Centre Modal */}
      <TutorialCentreModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        onNavigateTab={(tab) => setCurrentTab(tab)}
        onStartInteractiveTour={handleStartTour}
      />

      {error && (
        <div className="mb-6 p-4 rounded-lg border border-status-error/40 bg-status-error/10 text-status-error flex items-center justify-between font-mono text-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 flex-shrink-0" />
            <span>BACKEND CONNECTIVITY ERROR: {error}</span>
          </div>
          <button
            onClick={loadData}
            className="px-3 py-1 rounded bg-status-error/20 hover:bg-status-error/30 font-bold"
          >
            RETRY
          </button>
        </div>
      )}

      {/* 1. CLEAN MODERN SAAS DASHBOARD */}
      {currentTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Welcome Area */}
          <div className="sentry-panel rounded-2xl p-6 sm:p-7 border-border bg-surface">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-accent-lime/10 text-accent-lime border border-accent-lime/30 uppercase tracking-wider">
                    SaaS Verification Workspace
                  </span>
                  {selectedProject ? (
                    <span className="text-xs text-txt-secondary font-mono">
                      Active: <strong className="text-txt-primary">{selectedProject.name}</strong> · {workflow.progressPercent}% Complete
                    </span>
                  ) : (
                    <span className="text-xs text-txt-muted font-mono">
                      No project active · Ready to load sample
                    </span>
                  )}
                  <Tooltip
                    term="invariant"
                    content="SyncSentry operates on deterministic simulation engines to catch offline conflicts before production."
                  />
                </div>

                <h1 className="text-2xl sm:text-3xl font-display font-bold text-txt-primary tracking-tight">
                  Catch sync conflicts before your users do.
                </h1>

                <p className="text-xs sm:text-sm text-txt-secondary leading-relaxed">
                  Test offline multi-device operations, reveal concurrency race conditions, and replay exact event interleavings with byte-for-byte determinism.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 flex-shrink-0">
                {selectedProject ? (
                  <button
                    onClick={() => setCurrentTab(workflow.recommendedStage.tab)}
                    className="px-5 py-3 rounded-xl bg-accent-lime text-black font-semibold text-xs hover:bg-[#c6e68d] transition-all flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Play className="h-4 w-4" />
                    <span>Continue: {workflow.recommendedStage.title}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    onClick={handleLaunchInventoryDemo}
                    disabled={launchingDemo}
                    className="px-5 py-3 rounded-xl bg-accent-lime text-black font-semibold text-xs hover:bg-[#c6e68d] transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-sm"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>{launchingDemo ? 'Setting up Sample...' : 'Load Offline Inventory Sample'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentTab('projects')}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-border bg-surface-elevated text-txt-primary font-semibold text-xs hover:border-accent-lime/60 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Plus className="h-3.5 w-3.5 text-accent-lime" />
                    <span>New Project</span>
                  </button>
                  <button
                    onClick={() => setOverviewPdfModalOpen(true)}
                    className="px-3.5 py-2 rounded-xl border border-accent-lime/40 bg-accent-lime/10 text-accent-lime hover:bg-accent-lime/20 text-xs font-mono font-bold flex items-center gap-1.5 transition-all"
                    title="Generate Complete PDF Report for the active project"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>PDF Report</span>
                  </button>
                  <button
                    onClick={() => setTutorialOpen(true)}
                    className="px-3.5 py-2 rounded-xl border border-border bg-surface-elevated text-txt-secondary hover:text-accent-lime text-xs transition-colors flex items-center gap-1.5"
                    title="Open Tutorial Centre"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Tutorial</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Simplified Visual Workflow Pipeline */}
          <div className="sentry-panel rounded-2xl p-4 border-border bg-surface flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-txt-muted">WORKFLOW:</span>
              <button onClick={() => setCurrentTab('projects')} className="hover:text-accent-lime font-bold">Import</button>
              <span className="text-txt-muted">→</span>
              <button onClick={() => setCurrentTab('analysis')} className="hover:text-accent-lime font-bold">Analyze</button>
              <span className="text-txt-muted">→</span>
              <button onClick={() => setCurrentTab('simulations')} className="hover:text-accent-lime font-bold">Test</button>
              <span className="text-txt-muted">→</span>
              <button onClick={() => setCurrentTab('accuracy_examples')} className="hover:text-accent-lime font-bold text-accent-lime">Results</button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setOverviewPdfModalOpen(true)}
                className="px-3.5 py-2 rounded-xl border border-border bg-surface-elevated text-txt-primary hover:border-accent-lime/50 text-xs font-mono font-medium flex items-center gap-1.5 transition-all"
                title="Generate Complete PDF Report"
              >
                <FileText className="h-3.5 w-3.5 text-accent-lime" />
                <span>Generate PDF Report</span>
              </button>
              <button
                onClick={() => setCurrentTab(selectedProject ? 'simulations' : 'projects')}
                className="px-4 py-2 rounded-xl bg-accent-lime text-black font-tech font-bold text-xs hover:bg-[#d6ff70] shadow-glow-lime flex items-center gap-1.5 transition-all"
              >
                <span>Continue Testing</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 5 Simplified Essential Metric Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {/* 1. Active Project */}
            <div
              onClick={() => setCurrentTab('projects')}
              className="sentry-panel rounded-xl p-3.5 border-border bg-surface hover:border-accent-lime/50 transition-all cursor-pointer group"
            >
              <span className="text-[10px] font-semibold uppercase tracking-wider text-txt-secondary block">
                Active Project
              </span>
              <div className="text-base font-bold font-mono text-txt-primary truncate mt-1">
                {selectedProject ? selectedProject.name : 'Select Project'}
              </div>
              <div className="text-[10px] text-txt-muted mt-0.5 truncate">
                {projects.length} Total Projects
              </div>
            </div>

            {/* 2. Analyses */}
            <div
              onClick={() => setCurrentTab('analysis')}
              className="sentry-panel rounded-xl p-3.5 border-border bg-surface hover:border-accent-cyan/50 transition-all cursor-pointer group"
            >
              <span className="text-[10px] font-semibold uppercase tracking-wider text-txt-secondary block">
                Analyses
              </span>
              <div className="text-2xl font-bold font-mono text-accent-cyan mt-1">
                {analysisResultsCount}
              </div>
              <div className="text-[10px] text-txt-muted mt-0.5 truncate">
                Scanned codebases
              </div>
            </div>

            {/* 3. Scenarios */}
            <div
              onClick={() => setCurrentTab('scenarios')}
              className="sentry-panel rounded-xl p-3.5 border-border bg-surface hover:border-accent-lime/50 transition-all cursor-pointer group"
            >
              <span className="text-[10px] font-semibold uppercase tracking-wider text-txt-secondary block">
                Scenarios
              </span>
              <div className="text-2xl font-bold font-mono text-txt-primary mt-1">
                {scenariosCreatedCount}
              </div>
              <div className="text-[10px] text-txt-muted mt-0.5 truncate">
                Test setups
              </div>
            </div>

            {/* 4. Simulations */}
            <div
              onClick={() => setCurrentTab('simulations')}
              className="sentry-panel rounded-xl p-3.5 border-border bg-surface hover:border-accent-lime/50 transition-all cursor-pointer group"
            >
              <span className="text-[10px] font-semibold uppercase tracking-wider text-txt-secondary block">
                Simulations
              </span>
              <div className="text-2xl font-bold font-mono text-accent-lime mt-1">
                {simulationsRunCount}
              </div>
              <div className="text-[10px] text-status-success mt-0.5 truncate font-mono">
                {passedSimulationsCount} clean runs
              </div>
            </div>

            {/* 5. Verified Issues */}
            <div
              onClick={() => setCurrentTab('investigation')}
              className="sentry-panel rounded-xl p-3.5 border-border bg-surface hover:border-status-error/50 transition-all cursor-pointer group"
            >
              <span className="text-[10px] font-semibold uppercase tracking-wider text-txt-secondary block">
                Verified Issues
              </span>
              <div className="text-2xl font-bold font-mono text-status-error mt-1">
                {detectedConflictsCount}
              </div>
              <div className="text-[10px] text-txt-muted mt-0.5 truncate">
                {detectedConflictsCount > 0 ? 'Invariant violations' : '0 violations'}
              </div>
            </div>
          </div>

          {/* Graphical Visualization Row: Simulation Outcomes Donut Chart & Flow Diagram */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Columns: Graphical Charts & System Flow */}
            <div className="lg:col-span-2 space-y-6">
              {/* Graphical Chart: Simulation Health & Convergence */}
              <div className="sentry-panel rounded-2xl p-5 border-border bg-surface space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div>
                    <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-accent-lime">
                      Simulation Telemetry
                    </span>
                    <h3 className="text-base font-bold text-txt-primary mt-0.5">
                      Convergence & Invariant Health
                    </h3>
                  </div>
                  <span className="text-xs font-mono text-status-success flex items-center gap-1.5 bg-status-success/10 px-2.5 py-1 rounded-full border border-status-success/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-status-success animate-pulse" />
                    Engine Active
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                  {/* Recharts Pie/Donut */}
                  <div className="h-48 relative flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={simulationPieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={75}
                          paddingAngle={4}
                          dataKey="value"
                        >
                          {simulationPieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <RechartsTooltip
                          contentStyle={{
                            backgroundColor: '#151A20',
                            borderColor: '#29313A',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute text-center pointer-events-none">
                      <div className="text-xl font-bold font-mono text-txt-primary">
                        {simulationsRunCount}
                      </div>
                      <div className="text-[9px] uppercase tracking-wider text-txt-muted">Runs</div>
                    </div>
                  </div>

                  {/* Chart Legend & Telemetry Stats */}
                  <div className="space-y-3 font-mono text-xs">
                    <div className="p-3 rounded-xl bg-surface-elevated border border-border flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-status-success flex-shrink-0" />
                        <span className="text-txt-secondary">Clean Convergence:</span>
                      </div>
                      <span className="font-bold text-status-success">
                        {passedSimulationsCount} ({simulationsRunCount > 0 ? Math.round((passedSimulationsCount / simulationsRunCount) * 100) : 100}%)
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-surface-elevated border border-border flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-status-error flex-shrink-0" />
                        <span className="text-txt-secondary">Detected Conflicts:</span>
                      </div>
                      <span className="font-bold text-status-error">
                        {detectedConflictsCount} ({simulationsRunCount > 0 ? Math.round((detectedConflictsCount / simulationsRunCount) * 100) : 0}%)
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-surface-subtle border border-border text-[11px] text-txt-muted flex items-center justify-between">
                      <span>Authority Store:</span>
                      <span className="text-txt-primary">{health?.database || 'SQLite'} · Seed {defaultSeed}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Graphical Synchronization Flowchart */}
              <div className="sentry-panel rounded-2xl p-5 border-border bg-surface space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div>
                    <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-accent-cyan">
                      Architecture
                    </span>
                    <h3 className="text-base font-bold text-txt-primary mt-0.5">
                      How SyncSentry Simulates Offline Synchronization
                    </h3>
                  </div>
                  <Tooltip
                    content="SyncSentry deterministically models offline local queues and server convergence."
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-stretch text-center font-sans">
                  {/* Step 1: Offline Clients */}
                  <div className="p-3.5 rounded-xl bg-surface-elevated border border-border flex flex-col justify-between">
                    <div>
                      <Smartphone className="h-5 w-5 text-accent-cyan mx-auto mb-2" />
                      <div className="font-bold text-xs text-txt-primary">1. Offline Clients</div>
                      <p className="text-[10px] text-txt-muted mt-1 leading-snug">
                        Device A & B record local transactions disconnected from network.
                      </p>
                    </div>
                  </div>

                  {/* Step 2: Event Queue */}
                  <div className="p-3.5 rounded-xl bg-surface-elevated border border-border flex flex-col justify-between">
                    <div>
                      <Layers className="h-5 w-5 text-accent-lime mx-auto mb-2" />
                      <div className="font-bold text-xs text-txt-primary">2. Event Queue</div>
                      <p className="text-[10px] text-txt-muted mt-1 leading-snug">
                        Operations queue with logical timestamps for deterministic delivery.
                      </p>
                    </div>
                  </div>

                  {/* Step 3: Sync Engine */}
                  <div className="p-3.5 rounded-xl bg-surface-elevated border border-accent-lime/30 flex flex-col justify-between">
                    <div>
                      <Cpu className="h-5 w-5 text-accent-lime mx-auto mb-2" />
                      <div className="font-bold text-xs text-accent-lime">3. Sync Engine</div>
                      <p className="text-[10px] text-txt-muted mt-1 leading-snug">
                        Applies reconciliation strategy (LWW, Additive, or Validated).
                      </p>
                    </div>
                  </div>

                  {/* Step 4: Invariants */}
                  <div className="p-3.5 rounded-xl bg-surface-elevated border border-border flex flex-col justify-between">
                    <div>
                      <Scale className="h-5 w-5 text-accent-violet mx-auto mb-2" />
                      <div className="font-bold text-xs text-txt-primary">4. Invariant Guard</div>
                      <p className="text-[10px] text-txt-muted mt-1 leading-snug">
                        Evaluates constraints (e.g. stock ≥ 0) after each transaction.
                      </p>
                    </div>
                  </div>

                  {/* Step 5: Authoritative State */}
                  <div className="p-3.5 rounded-xl bg-surface-elevated border border-border flex flex-col justify-between">
                    <div>
                      <Server className="h-5 w-5 text-status-success mx-auto mb-2" />
                      <div className="font-bold text-xs text-txt-primary">5. Server State</div>
                      <p className="text-[10px] text-txt-muted mt-1 leading-snug">
                        Authoritative truth committed or rejected safely.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4 Strategy Comparison Cards */}
              <div className="sentry-panel rounded-2xl p-5 border-border bg-surface space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                  <span className="text-[11px] font-semibold text-txt-primary uppercase tracking-wide">
                    Synchronization Strategies at a Glance
                  </span>
                  <button
                    onClick={() => setCurrentTab('simulations')}
                    className="text-xs font-mono text-accent-lime hover:underline"
                  >
                    Test in Simulation →
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-surface-elevated border border-border space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-txt-primary">Naive Last-Write-Wins (LWW)</span>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-status-error/10 text-status-error border border-status-error/30">
                        Buggy
                      </span>
                    </div>
                    <p className="text-txt-secondary text-[11px] leading-relaxed">
                      Latest timestamp overwrites previous changes. Demonstrates lost updates where offline sales vanish.
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-surface-elevated border border-border space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-txt-primary">Unsafe Additive Merge</span>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-status-error/10 text-status-error border border-status-error/30">
                        Buggy
                      </span>
                    </div>
                    <p className="text-txt-secondary text-[11px] leading-relaxed">
                      Blindly sums up all offline changes without checking available stock. Causes negative inventory.
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-surface-elevated border border-accent-lime/40 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-accent-lime">Validated Transactional</span>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-accent-lime/10 text-accent-lime border border-accent-lime/30">
                        Safe Mode
                      </span>
                    </div>
                    <p className="text-txt-secondary text-[11px] leading-relaxed">
                      Atomically validates business rules against server state before committing. Rejects conflicting sales.
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-surface-elevated border border-accent-cyan/40 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-accent-cyan">Idempotent Ledger</span>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-accent-cyan/10 text-accent-cyan border border-accent-cyan/30">
                        Safe Mode
                      </span>
                    </div>
                    <p className="text-txt-secondary text-[11px] leading-relaxed">
                      Maintains operation IDs in a ledger. Ignores duplicate deliveries so network retries never double-charge.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Recent Activity & Recent Projects */}
            <div className="space-y-6">
              {/* Recent Activity Feed */}
              <div className="sentry-panel rounded-2xl p-5 border-border bg-surface space-y-3.5">
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-accent-lime" />
                    <span className="text-[11px] font-semibold text-txt-primary uppercase tracking-wide">
                      Recent Activity
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setOverviewPdfModalOpen(true)}
                      className="text-xs font-mono text-accent-lime hover:underline flex items-center gap-1"
                      title="Generate Complete PDF Report"
                    >
                      <FileText className="h-3 w-3" />
                      <span>PDF Report</span>
                    </button>
                    <button
                      onClick={() => setCurrentTab('reports')}
                      className="text-xs font-mono text-txt-secondary hover:text-white hover:underline"
                    >
                      View All →
                    </button>
                  </div>
                </div>

                {projectReports.length === 0 ? (
                  <div className="py-8 text-center space-y-2">
                    <Clock className="h-8 w-8 text-txt-muted mx-auto" />
                    <p className="text-xs text-txt-secondary">No simulation activity recorded yet.</p>
                    <button
                      onClick={handleLaunchInventoryDemo}
                      className="text-xs font-mono text-accent-lime hover:underline"
                    >
                      Run Inventory Benchmark →
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {projectReports.slice(0, 5).map((r) => {
                      const vCount = r.report_data?.violations?.length || 0;
                      const isRerunning = rerunningSimId === r.simulation_id;

                      return (
                        <div
                          key={r.id}
                          className="p-3 rounded-xl border border-border bg-surface-elevated flex items-center justify-between gap-2 transition-colors hover:border-border-bright"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              {vCount > 0 ? (
                                <XCircle className="h-3.5 w-3.5 text-status-error flex-shrink-0" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5 text-status-success flex-shrink-0" />
                              )}
                              <span className="font-mono text-xs font-semibold text-txt-primary truncate">
                                {r.report_data.strategy_id}
                              </span>
                            </div>
                            <div className="text-[10px] text-txt-muted truncate mt-0.5">
                              {r.report_data.scenario_name} ·{' '}
                              {vCount > 0 ? (
                                <span className="text-status-error font-medium">{vCount} violation(s)</span>
                              ) : (
                                <span className="text-status-success font-medium">Clean</span>
                              )}
                            </div>
                          </div>

                          <button
                            onClick={() => handleRunAgain(r)}
                            disabled={isRerunning}
                            title="Re-run this exact simulation deterministically"
                            className="px-2.5 py-1 rounded-lg border border-border bg-surface hover:border-accent-lime text-[10px] font-mono text-txt-primary flex items-center gap-1 flex-shrink-0 transition-colors"
                          >
                            <RotateCcw className={`h-2.5 w-2.5 ${isRerunning ? 'animate-spin text-accent-lime' : ''}`} />
                            <span>Run Again</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Projects Quick Switcher */}
              <div className="sentry-panel rounded-2xl p-5 border-border bg-surface space-y-3.5">
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                  <div className="flex items-center gap-1.5">
                    <FolderGit2 className="h-4 w-4 text-accent-lime" />
                    <span className="text-[11px] font-semibold text-txt-primary uppercase tracking-wide">
                      Projects ({projects.length})
                    </span>
                  </div>
                  <button
                    onClick={() => setCurrentTab('projects')}
                    className="text-xs font-mono text-accent-lime hover:underline"
                  >
                    Manage →
                  </button>
                </div>

                <div className="space-y-2">
                  {recentProjects.map((p) => {
                    const isActive = p.id === selectedProjectId;
                    return (
                      <div
                        key={p.id}
                        onClick={() => {
                          selectProject(p.id);
                          notify(`Switched to '${p.name}'.`, 'info');
                        }}
                        className={`p-3 rounded-xl border transition-all cursor-pointer ${
                          isActive
                            ? 'border-accent-lime bg-accent-lime/10'
                            : 'border-border bg-surface-elevated hover:border-border-bright'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-xs text-txt-primary truncate">
                            {p.name}
                          </span>
                          {isActive && (
                            <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-accent-lime/20 text-accent-lime font-bold">
                              ACTIVE
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-3 font-mono text-[10px] text-txt-muted">
                          <span>{p.rule_count} rules</span>
                          <span>{p.scenario_count} scenarios</span>
                          <span>{p.simulation_count} runs</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WORKSPACE PAGES */}
      {currentTab === 'projects' && (
        <ProjectsPage
          selectedProjectId={selectedProjectId}
          onSelectProject={(id, nextTab) => {
            selectProject(id || null);
            if (nextTab) setCurrentTab(nextTab);
          }}
          onProjectsChanged={loadData}
        />
      )}

      {currentTab === 'analysis' && (
        <AnalysisPage selectedProjectId={selectedProjectId} onNavigate={setCurrentTab} />
      )}

      {currentTab === 'rules' && (
        <RulesPage selectedProjectId={selectedProjectId} onNavigate={setCurrentTab} />
      )}

      {/* SIMULATION PAGES */}
      {currentTab === 'scenarios' && (
        <ScenariosPage
          selectedProjectId={selectedProjectId}
          defaultSeed={defaultSeed}
          onSelectScenario={(scenId) => {
            setSelectedScenarioId(scenId);
            setCurrentTab('simulations');
          }}
          onNavigate={setCurrentTab}
        />
      )}

      {currentTab === 'simulations' && (
        <SimulationsPage
          selectedProjectId={selectedProjectId}
          selectedScenarioId={selectedScenarioId}
          defaultSeed={defaultSeed}
          onSimulationCompleted={() => loadData()}
          onNavigate={setCurrentTab}
        />
      )}

      {/* RESULTS & EVALUATION */}
      {currentTab === 'accuracy_examples' && (
        <AccuracyExamplesPage selectedProjectId={selectedProjectId} onNavigate={setCurrentTab} />
      )}

      {currentTab === 'benchmark' && (
        <BenchmarkLabPage selectedProjectId={selectedProjectId} onNavigate={setCurrentTab} />
      )}

      {currentTab === 'consistency' && (
        <ConsistencyPage selectedProjectId={selectedProjectId} onNavigate={setCurrentTab} />
      )}

      {currentTab === 'investigation' && (
        <InvestigationPage selectedProjectId={selectedProjectId} onNavigate={setCurrentTab} />
      )}

      {currentTab === 'reports' && (
        <ReportsPage selectedProjectId={selectedProjectId} onNavigate={setCurrentTab} />
      )}

      {/* SYSTEM */}
      {currentTab === 'settings' && (
        <SettingsPage
          defaultSeed={defaultSeed}
          onChangeDefaultSeed={handleSetDefaultSeed}
          onOpenTutorial={() => setTutorialOpen(true)}
          onRestartTour={handleStartTour}
        />
      )}

      {/* Global Complete PDF Report Generator Modal from Overview */}
      <GeneratePdfReportModal
        isOpen={overviewPdfModalOpen}
        onClose={() => setOverviewPdfModalOpen(false)}
        initialProjectId={selectedProjectId}
        onProjectChange={selectProject}
      />
    </AppLayout>
  );
};

export const App: React.FC = () => (
  <ToastProvider>
    <AppInner />
  </ToastProvider>
);
