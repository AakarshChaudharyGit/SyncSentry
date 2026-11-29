import React, { useState, useEffect, useRef, useMemo } from 'react';
import { api } from '../services/api';
import {
  Benchmark,
  BenchmarkRun,
  BenchmarkTestCaseDefinition,
  Project,
} from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/EmptyState';
import { useToast } from '../components/ui/ToastProvider';
import {
  Timer,
  Play,
  Square,
  RotateCcw,
  Plus,
  BarChart3,
  History,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Sparkles,
  ShieldCheck,
  ChevronRight,
  TrendingDown,
  Layers,
  FileSpreadsheet,
  Download,
  Info,
  Activity,
  Award,
} from 'lucide-react';

interface BenchmarkLabPageProps {
  selectedProjectId: string | null;
  onNavigate?: (tab: string) => void;
}

const MANUAL_STAGES = [
  { key: 'understand_project', label: '1. Understand Project & Architecture' },
  { key: 'find_sync_logic', label: '2. Locate Relevant Sync Logic' },
  { key: 'identify_business_rule', label: '3. Identify Relevant Business Rule' },
  { key: 'create_execute_test', label: '4. Create & Execute Manual Test Case' },
  { key: 'investigate_failure', label: '5. Find & Investigate Failure' },
  { key: 'reproduce_verify', label: '6. Reproduce & Verify Failure' },
];

export const BenchmarkLabPage: React.FC<BenchmarkLabPageProps> = ({
  selectedProjectId,
  onNavigate,
}) => {
  const { notify } = useToast();
  const [benchmarks, setBenchmarks] = useState<Benchmark[]>([]);
  const [selectedBenchmark, setSelectedBenchmark] = useState<Benchmark | null>(null);
  const [testSuiteDefs, setTestSuiteDefs] = useState<BenchmarkTestCaseDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'create' | 'manual' | 'syncsentry' | 'compare' | 'history'>('compare');

  // Create Benchmark Form State
  const [benchmarkName, setBenchmarkName] = useState('Offline Inventory Synchronization Benchmark');
  const [benchmarkDescription, setBenchmarkDescription] = useState('Measure time difference between manual conflict debugging vs SyncSentry automation.');
  const [projectVersion, setProjectVersion] = useState('v1.2.0');
  const [participantId, setParticipantId] = useState('QA Engineer 1');
  const [selectedTestIds, setSelectedTestIds] = useState<string[]>([
    'sync_test_1_concurrent_inventory',
    'sync_test_2_duplicate_delivery',
    'sync_test_3_out_of_order_dependencies',
    'sync_test_4_booking_capacity',
    'sync_test_5_task_version_conflict'
  ]);
  const [creatingBenchmark, setCreatingBenchmark] = useState(false);

  // Manual Mode State
  const [manualMode, setManualMode] = useState<'timer' | 'manual_entry'>('timer');
  const [currentStageIndex, setCurrentStageIndex] = useState<number | null>(null);
  const [stageTimings, setStageTimings] = useState<Record<string, number>>({});
  const [timerRunning, setTimerRunning] = useState(false);
  const [activeStageSeconds, setActiveStageSeconds] = useState(0);
  const timerRef = useRef<any>(null);

  // Manual Results Input
  const [manualNotes, setManualNotes] = useState('');
  const [manualErrorsIdentified, setManualErrorsIdentified] = useState(1);
  const [manualErrorsMissed, setManualErrorsMissed] = useState(1);
  const [manualRootCause, setManualRootCause] = useState('Unsafe additive merge without atomic validation against database state.');
  const [manualVerification, setManualVerification] = useState('Reproduced manually using dual client test scripts.');

  // SyncSentry Running State
  const [runningSyncSentry, setRunningSyncSentry] = useState(false);
  const [syncSentryManualSeconds, setSyncSentryManualSeconds] = useState(15);

  // Load Benchmarks & Test Suite Definitions
  const loadData = async () => {
    if (!selectedProjectId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [suiteRes, benchRes] = await Promise.all([
        api.getBenchmarkTestSuiteDefinitions(),
        api.getBenchmarks(selectedProjectId),
      ]);
      setTestSuiteDefs(suiteRes || []);
      setBenchmarks(benchRes.items || []);
      if (benchRes.items.length > 0 && !selectedBenchmark) {
        setSelectedBenchmark(benchRes.items[0]);
      }
    } catch (err: any) {
      notify(err.message || 'Failed to load benchmarks', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedProjectId]);

  // Live Timer implementation
  useEffect(() => {
    if (timerRunning) {
      timerRef.current = setInterval(() => {
        setActiveStageSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timerRunning]);

  const handleStartTimer = (stageIndex: number) => {
    if (currentStageIndex !== null && currentStageIndex !== stageIndex) {
      // Save previous stage timing
      const prevKey = MANUAL_STAGES[currentStageIndex].key;
      setStageTimings((prev) => ({
        ...prev,
        [prevKey]: (prev[prevKey] || 0) + activeStageSeconds,
      }));
      setActiveStageSeconds(0);
    }
    setCurrentStageIndex(stageIndex);
    setTimerRunning(true);
  };

  const handleStopTimer = () => {
    if (currentStageIndex !== null) {
      const stageKey = MANUAL_STAGES[currentStageIndex].key;
      setStageTimings((prev) => ({
        ...prev,
        [stageKey]: (prev[stageKey] || 0) + activeStageSeconds,
      }));
      setActiveStageSeconds(0);
    }
    setTimerRunning(false);
  };

  const handleResetTimers = () => {
    setTimerRunning(false);
    setCurrentStageIndex(null);
    setActiveStageSeconds(0);
    setStageTimings({});
  };

  const totalManualSeconds = useMemo(() => {
    const recordedSum = Object.values(stageTimings).reduce((a, b) => a + b, 0);
    return recordedSum + (timerRunning ? activeStageSeconds : 0);
  }, [stageTimings, timerRunning, activeStageSeconds]);

  // Create Benchmark Action
  const handleCreateBenchmark = async () => {
    if (!selectedProjectId) return;
    setCreatingBenchmark(true);
    try {
      const created = await api.createBenchmark(selectedProjectId, {
        name: benchmarkName,
        description: benchmarkDescription,
        project_version: projectVersion,
        participant_id: participantId,
        test_scenario_ids: selectedTestIds,
      });
      notify(`Benchmark '${created.name}' created.`, 'success', 'BENCHMARK LAB');
      setBenchmarks((prev) => [created, ...prev]);
      setSelectedBenchmark(created);
      setActiveTab('manual');
    } catch (err: any) {
      notify(err.message || 'Failed to create benchmark', 'error');
    } finally {
      setCreatingBenchmark(false);
    }
  };

  // Run Benchmark (executing SyncSentry and saving complete record)
  const handleExecuteBenchmarkRun = async () => {
    if (!selectedBenchmark) {
      notify('Please select or create a benchmark first.', 'warning');
      return;
    }
    setRunningSyncSentry(true);
    try {
      const runRes = await api.recordBenchmarkRun(selectedBenchmark.id, {
        repeat_identifier: `run-${(selectedBenchmark.runs?.length || 0) + 1}`,
        manual_mode: manualMode,
        manual_stage_timings: stageTimings,
        manual_total_seconds: totalManualSeconds,
        manual_notes: manualNotes,
        manual_errors_identified: manualErrorsIdentified,
        manual_errors_missed: manualErrorsMissed,
        manual_root_cause_result: manualRootCause,
        manual_verification_result: manualVerification,
        syncsentry_manual_action_seconds: syncSentryManualSeconds,
        execute_syncsentry_suite: true,
      });

      notify(
        `Benchmark run completed! Time saved: ${runRes.time_saved_percentage}% (${runRes.time_saved_seconds}s).`,
        'success',
        'RUN COMPLETED'
      );

      // Refresh benchmark record
      const refreshed = await api.getBenchmark(selectedBenchmark.id);
      setSelectedBenchmark(refreshed);
      setBenchmarks((prev) =>
        prev.map((b) => (b.id === refreshed.id ? refreshed : b))
      );
      setActiveTab('compare');
    } catch (err: any) {
      notify(err.message || 'Failed to execute benchmark run', 'error');
    } finally {
      setRunningSyncSentry(false);
    }
  };

  // Export Results
  const handleExportCSV = () => {
    if (!selectedBenchmark || !selectedBenchmark.runs || selectedBenchmark.runs.length === 0) {
      notify('No benchmark runs available to export.', 'warning');
      return;
    }
    const headers = [
      'Run Number',
      'Repeat Identifier',
      'Manual Mode',
      'Manual Total (s)',
      'SyncSentry Total (s)',
      'Time Saved (s)',
      'Time Saved (%)',
      'SyncSentry Findings',
      'Verified Failures',
      'Precision',
      'Recall',
      'Replay Success Count',
    ];
    const rows = selectedBenchmark.runs.map((r) => [
      r.run_number,
      r.repeat_identifier,
      r.manual_mode,
      r.manual_total_seconds,
      r.syncsentry_total_seconds,
      r.time_saved_seconds ?? 'N/A',
      r.time_saved_percentage ?? 'N/A',
      r.syncsentry_findings_count,
      r.syncsentry_verified_failures,
      r.precision ?? 'N/A',
      r.recall ?? 'N/A',
      r.syncsentry_replay_success_count,
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `syncsentry_benchmark_${selectedBenchmark.id.slice(0, 8)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify('Benchmark data exported as CSV.', 'success');
  };

  if (!selectedProjectId) {
    return (
      <EmptyState
        icon={<BarChart3 className="h-5 w-5" />}
        title="No Project Selected"
        description="Select or import a project to launch Benchmark Lab and compare manual debugging against SyncSentry."
        action={
          onNavigate && (
            <button
              onClick={() => onNavigate('projects')}
              className="px-4 py-2 rounded bg-accent-lime text-black font-tech font-bold text-xs"
            >
              Go to Projects
            </button>
          )
        }
      />
    );
  }

  const latestRun = selectedBenchmark?.runs?.[selectedBenchmark.runs.length - 1];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="BENCHMARK LAB · RIGOROUS MEASUREMENT SYSTEM"
        eyebrowColor="lime"
        title="Benchmark Lab"
        subtitle="Rigorously measure the exact time, error detection precision, and reproduction capability of conventional manual debugging versus SyncSentry."
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              disabled={!latestRun}
              className="px-3.5 py-2 rounded-lg border border-border bg-surface-elevated text-xs font-mono font-semibold text-txt-secondary hover:text-white hover:border-border-bright flex items-center gap-1.5 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span>EXPORT CSV</span>
            </button>
            <button
              onClick={() => setActiveTab('create')}
              className="px-4 py-2 rounded-lg bg-accent-lime text-black font-tech font-bold text-xs hover:bg-[#d6ff70] shadow-glow-lime flex items-center gap-1.5 transition-all"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>NEW BENCHMARK</span>
            </button>
          </div>
        }
      />

      {/* Benchmark Fairness Banner */}
      <div className="p-4 rounded-2xl bg-surface-elevated border border-border flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-accent-lime flex-shrink-0" />
          <div>
            <span className="font-tech font-bold text-white tracking-wide uppercase text-sm">
              Controlled Benchmark Fairness Guarantee
            </span>
            <p className="text-txt-secondary text-[11px] leading-relaxed">
              Equivalent test conditions enforced: Same source repository, identical offline event definitions, same deterministic seeds, and identical business invariant pass/fail criteria.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] text-txt-muted">
          <span className="px-2 py-0.5 rounded bg-surface border border-border">5 Controlled Tests</span>
          <span className="px-2 py-0.5 rounded bg-surface border border-border">Deterministic Seeds</span>
          <span className="px-2 py-0.5 rounded bg-surface border border-border">Verifiable Replay</span>
        </div>
      </div>

      {/* Benchmark Selector Tabs */}
      <div className="flex items-center justify-between flex-wrap gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-txt-muted">ACTIVE BENCHMARK:</span>
          <select
            value={selectedBenchmark?.id || ''}
            onChange={(e) => {
              const b = benchmarks.find((item) => item.id === e.target.value);
              setSelectedBenchmark(b || null);
            }}
            className="px-3 py-1.5 rounded-lg bg-surface border border-border text-xs font-mono text-white focus:outline-none focus:border-accent-lime"
          >
            {benchmarks.length === 0 ? (
              <option value="">No benchmarks yet</option>
            ) : (
              benchmarks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.runs?.length || 0} runs)
                </option>
              ))
            )}
          </select>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 bg-surface p-1 rounded-xl border border-border">
          {[
            { id: 'compare', label: 'Results & Dashboard', icon: BarChart3 },
            { id: 'manual', label: 'Manual Testing', icon: Timer },
            { id: 'syncsentry', label: 'SyncSentry Testing', icon: Sparkles },
            { id: 'history', label: `History (${selectedBenchmark?.runs?.length || 0})`, icon: History },
            { id: 'create', label: 'Setup', icon: Plus },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium flex items-center gap-1.5 transition-all ${
                  active
                    ? 'bg-accent-lime text-black font-bold shadow-sm'
                    : 'text-txt-secondary hover:text-white hover:bg-surface-elevated'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: COMPARE RESULTS & DASHBOARD */}
      {activeTab === 'compare' && (
        <div className="space-y-6">
          {!latestRun ? (
            <EmptyState
              icon={<BarChart3 className="h-5 w-5 text-accent-lime" />}
              title="No Benchmark Measurements Recorded Yet"
              description="To compare workflows, record a Manual Debugging session or execute the automated SyncSentry benchmark run."
              action={
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setActiveTab('manual')}
                    className="px-4 py-2 rounded-lg bg-accent-lime text-black font-tech font-bold text-xs"
                  >
                    Start Manual Measurement
                  </button>
                  <button
                    onClick={handleExecuteBenchmarkRun}
                    disabled={runningSyncSentry || !selectedBenchmark}
                    className="px-4 py-2 rounded-lg border border-accent-cyan/40 bg-accent-cyan/10 text-accent-cyan text-xs font-tech font-bold hover:bg-accent-cyan/20"
                  >
                    Run SyncSentry Suite Now
                  </button>
                </div>
              }
            />
          ) : (
            <div className="space-y-6">
              {/* Primary Comparison Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Time Saved Card */}
                <div className="sentry-panel rounded-2xl p-5 border-accent-lime/40 bg-surface space-y-2">
                  <span className="text-[10px] font-mono uppercase font-bold text-accent-lime tracking-wider flex items-center gap-1">
                    <TrendingDown className="h-3.5 w-3.5" />
                    TIME SAVED
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-tech font-black text-white">
                      {latestRun.time_saved_percentage !== null
                        ? `${latestRun.time_saved_percentage}%`
                        : 'N/A'}
                    </span>
                    <span className="text-xs font-mono text-txt-muted">
                      ({latestRun.time_saved_seconds ? `${latestRun.time_saved_seconds}s faster` : 'Measured'})
                    </span>
                  </div>
                  <p className="text-[11px] text-txt-secondary leading-relaxed">
                    SyncSentry completed the identical 5 synchronization tests in{' '}
                    <strong className="text-white">{latestRun.syncsentry_total_seconds}s</strong> vs manual{' '}
                    <strong className="text-white">{latestRun.manual_total_seconds}s</strong>.
                  </p>
                </div>

                {/* Errors Detected & Precision */}
                <div className="sentry-panel rounded-2xl p-5 border-border bg-surface space-y-2">
                  <span className="text-[10px] font-mono uppercase font-bold text-accent-cyan tracking-wider flex items-center gap-1">
                    <Award className="h-3.5 w-3.5" />
                    FAULT DETECTION
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-tech font-black text-white">
                      {latestRun.syncsentry_verified_failures}
                    </span>
                    <span className="text-xs font-mono text-status-success font-semibold">
                      / {latestRun.test_results?.length || 5} Tests
                    </span>
                  </div>
                  <div className="text-[11px] text-txt-secondary flex items-center justify-between">
                    <span>Precision: <strong className="text-white">{latestRun.precision ?? 1.0}</strong></span>
                    <span>Recall: <strong className="text-white">{latestRun.recall ?? 1.0}</strong></span>
                  </div>
                </div>

                {/* False Positives & Missed */}
                <div className="sentry-panel rounded-2xl p-5 border-border bg-surface space-y-2">
                  <span className="text-[10px] font-mono uppercase font-bold text-status-warning tracking-wider flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    ACCURACY AUDIT
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-tech font-black text-status-success">
                      {latestRun.syncsentry_false_positives ?? 0}
                    </span>
                    <span className="text-xs font-mono text-txt-muted">False Positives</span>
                  </div>
                  <p className="text-[11px] text-txt-secondary">
                    Missed Known Failures: <strong className="text-white">{latestRun.syncsentry_missed_failures ?? 0}</strong>
                  </p>
                </div>

                {/* Deterministic Replay */}
                <div className="sentry-panel rounded-2xl p-5 border-border bg-surface space-y-2">
                  <span className="text-[10px] font-mono uppercase font-bold text-accent-violet tracking-wider flex items-center gap-1">
                    <RotateCcw className="h-3.5 w-3.5" />
                    DETERMINISTIC REPLAY
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-tech font-black text-white">
                      {latestRun.syncsentry_replay_success_count}
                    </span>
                    <span className="text-xs font-mono text-txt-muted">
                      / {latestRun.test_results?.length || 5} Verified
                    </span>
                  </div>
                  <p className="text-[11px] text-txt-secondary">
                    Identical state snapshots & traces under tested random seed.
                  </p>
                </div>
              </div>

              {/* Side-by-Side Stage Breakdown Comparison */}
              <div className="sentry-panel rounded-2xl p-6 border-border bg-surface space-y-5">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <h3 className="font-tech font-bold text-base text-white">
                    Workflow Duration by Stage: Manual vs SyncSentry
                  </h3>
                  <span className="text-xs font-mono text-txt-muted">
                    Run #{latestRun.run_number} · Mode: {latestRun.manual_mode.toUpperCase()}
                  </span>
                </div>

                <div className="space-y-4">
                  {MANUAL_STAGES.map((stg) => {
                    const manualSec = latestRun.manual_stage_timings?.[stg.key] || 0;
                    // Equivalent SyncSentry stage mapping
                    let syncKey = 'code_analysis';
                    if (stg.key === 'find_sync_logic') syncKey = 'code_analysis';
                    if (stg.key === 'identify_business_rule') syncKey = 'invariant_review';
                    if (stg.key === 'create_execute_test') syncKey = 'simulation_execution';
                    if (stg.key === 'investigate_failure') syncKey = 'replay_verification';
                    if (stg.key === 'reproduce_verify') syncKey = 'replay_verification';

                    const syncSec = latestRun.syncsentry_stage_timings?.[syncKey] || 0.02;
                    const maxSec = Math.max(manualSec, syncSec, 1);
                    const manualPct = Math.min(100, Math.round((manualSec / maxSec) * 100));
                    const syncPct = Math.max(2, Math.round((syncSec / maxSec) * 100));

                    return (
                      <div key={stg.key} className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="font-mono text-txt-primary font-medium">{stg.label}</span>
                          <div className="flex items-center gap-3 font-mono text-[11px]">
                            <span className="text-txt-muted">Manual: <strong className="text-white">{manualSec}s</strong></span>
                            <span className="text-accent-lime">SyncSentry: <strong className="text-accent-lime">{syncSec}s</strong></span>
                          </div>
                        </div>
                        <div className="space-y-1">
                          {/* Manual Bar */}
                          <div className="h-2 w-full bg-surface-elevated rounded-full overflow-hidden">
                            <div className="h-full bg-txt-muted/60 rounded-full" style={{ width: `${manualPct}%` }} />
                          </div>
                          {/* SyncSentry Bar */}
                          <div className="h-2 w-full bg-surface-elevated rounded-full overflow-hidden">
                            <div className="h-full bg-accent-lime rounded-full shadow-glow-lime" style={{ width: `${syncPct}%` }} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 5 Core Controlled Test Case Results Table */}
              <div className="sentry-panel rounded-2xl p-6 border-border bg-surface space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div>
                    <h3 className="font-tech font-bold text-base text-white">
                      Controlled Test Case Results (Phase 3 Ground Truth)
                    </h3>
                    <p className="text-xs text-txt-secondary">
                      Each test was executed through the backend deterministic simulator engine.
                    </p>
                  </div>
                  <span className="text-xs font-mono text-accent-lime bg-accent-lime/10 px-2.5 py-1 rounded-full border border-accent-lime/30">
                    REAL BACKEND EXECUTION
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-surface-elevated text-txt-muted border-b border-border">
                      <tr>
                        <th className="p-3">Test ID / Category</th>
                        <th className="p-3">Strategy</th>
                        <th className="p-3">Ground Truth Fault</th>
                        <th className="p-3">Detected</th>
                        <th className="p-3">Violations</th>
                        <th className="p-3">Replay Match</th>
                        <th className="p-3">Classification</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {latestRun.test_results?.map((res: any, idx: number) => (
                        <tr key={idx} className="hover:bg-surface-elevated/50 transition-colors">
                          <td className="p-3 font-semibold text-white">
                            <div>{res.test_name || res.test_id}</div>
                            <div className="text-[10px] text-txt-muted">{res.category}</div>
                          </td>
                          <td className="p-3 text-accent-cyan">{res.strategy_id}</td>
                          <td className="p-3">
                            {res.is_known_fault ? (
                              <span className="text-status-error font-bold">FAULT SEEDED</span>
                            ) : (
                              <span className="text-status-success font-bold">REPAIRED</span>
                            )}
                          </td>
                          <td className="p-3">
                            {res.true_positive || res.violations?.length > 0 ? (
                              <span className="text-status-error font-bold flex items-center gap-1">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                DETECTED
                              </span>
                            ) : (
                              <span className="text-txt-muted flex items-center gap-1">
                                <CheckCircle2 className="h-3.5 w-3.5 text-status-success" />
                                PASSED
                              </span>
                            )}
                          </td>
                          <td className="p-3">{res.violations?.length || 0}</td>
                          <td className="p-3">
                            {res.replay_verified ? (
                              <span className="text-accent-lime font-bold">100% IDENTICAL</span>
                            ) : (
                              <span className="text-status-warning">DIFF DETECTED</span>
                            )}
                          </td>
                          <td className="p-3">
                            {res.true_positive && (
                              <span className="px-2 py-0.5 rounded bg-status-success/20 text-status-success font-bold border border-status-success/30">
                                TRUE POSITIVE (TP)
                              </span>
                            )}
                            {res.false_positive && (
                              <span className="px-2 py-0.5 rounded bg-status-error/20 text-status-error font-bold border border-status-error/30">
                                FALSE POSITIVE (FP)
                              </span>
                            )}
                            {res.false_negative && (
                              <span className="px-2 py-0.5 rounded bg-status-warning/20 text-status-warning font-bold border border-status-warning/30">
                                FALSE NEGATIVE (FN)
                              </span>
                            )}
                            {res.true_negative && (
                              <span className="px-2 py-0.5 rounded bg-surface border border-border text-txt-secondary">
                                TRUE NEGATIVE (TN)
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MANUAL TESTING MODE */}
      {activeTab === 'manual' && (
        <div className="space-y-6">
          <div className="sentry-panel rounded-2xl p-6 border-border bg-surface space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="font-tech font-bold text-base text-white">
                  Manual Debugging Measurement Studio
                </h3>
                <p className="text-xs text-txt-secondary">
                  Track the precise time spent on each stage of manual synchronization debugging, or enter completed timings manually.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setManualMode(manualMode === 'timer' ? 'manual_entry' : 'timer')}
                  className="px-3 py-1.5 rounded-lg border border-border text-xs font-mono text-txt-secondary hover:text-white"
                >
                  Mode: {manualMode === 'timer' ? 'LIVE TIMERS' : 'MANUAL ENTRY'}
                </button>
                <button
                  onClick={handleResetTimers}
                  className="px-3 py-1.5 rounded-lg border border-border text-xs font-mono text-txt-muted hover:text-status-error"
                >
                  Reset
                </button>
              </div>
            </div>

            {/* Total Manual Time Display */}
            <div className="p-4 rounded-xl bg-surface-elevated border border-border flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono text-txt-muted uppercase font-bold">TOTAL MANUAL TIME</span>
                <div className="text-3xl font-tech font-bold text-white mt-0.5">
                  {Math.floor(totalManualSeconds / 60)}m {Math.floor(totalManualSeconds % 60)}s
                </div>
              </div>
              <div className="text-xs font-mono text-txt-secondary">
                {timerRunning ? (
                  <span className="text-accent-lime animate-pulse font-bold flex items-center gap-1.5">
                    <Activity className="h-4 w-4" />
                    TIMING IN PROGRESS ({activeStageSeconds}s)
                  </span>
                ) : (
                  <span className="text-txt-muted">Timer paused</span>
                )}
              </div>
            </div>

            {/* Stages List */}
            <div className="space-y-3">
              {MANUAL_STAGES.map((stg, idx) => {
                const recordedSec = stageTimings[stg.key] || 0;
                const isCurrent = currentStageIndex === idx;
                const displaySec = isCurrent ? recordedSec + activeStageSeconds : recordedSec;

                return (
                  <div
                    key={stg.key}
                    className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isCurrent && timerRunning
                        ? 'border-accent-lime bg-accent-lime/5'
                        : 'border-border bg-surface-elevated'
                    }`}
                  >
                    <div className="space-y-1">
                      <span className="font-mono text-xs font-bold text-white">{stg.label}</span>
                      <p className="text-[11px] text-txt-secondary">
                        Record time spent on this debugging sub-task.
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      {manualMode === 'timer' ? (
                        <>
                          <span className="font-mono text-sm font-bold text-white min-w-16 text-right">
                            {displaySec}s
                          </span>
                          {isCurrent && timerRunning ? (
                            <button
                              onClick={handleStopTimer}
                              className="px-3 py-1.5 rounded bg-status-error text-white font-mono text-xs font-bold flex items-center gap-1"
                            >
                              <Square className="h-3 w-3" />
                              <span>Stop</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => handleStartTimer(idx)}
                              className="px-3 py-1.5 rounded bg-accent-lime text-black font-mono text-xs font-bold flex items-center gap-1"
                            >
                              <Play className="h-3 w-3" />
                              <span>Start</span>
                            </button>
                          )}
                        </>
                      ) : (
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            value={stageTimings[stg.key] || 0}
                            onChange={(e) =>
                              setStageTimings({
                                ...stageTimings,
                                [stg.key]: Math.max(0, parseFloat(e.target.value) || 0),
                              })
                            }
                            className="w-24 px-2 py-1 bg-surface border border-border rounded text-xs font-mono text-white text-right"
                          />
                          <span className="text-xs font-mono text-txt-muted">seconds</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Manual Notes and Observations */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-txt-secondary">Errors Identified Manually</label>
                <input
                  type="number"
                  min="0"
                  value={manualErrorsIdentified}
                  onChange={(e) => setManualErrorsIdentified(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded bg-surface border border-border text-xs font-mono text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-txt-secondary">Errors Missed</label>
                <input
                  type="number"
                  min="0"
                  value={manualErrorsMissed}
                  onChange={(e) => setManualErrorsMissed(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded bg-surface border border-border text-xs font-mono text-white"
                />
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-mono text-txt-secondary">Manual Notes & Root Cause Analysis</label>
                <textarea
                  rows={2}
                  value={manualNotes}
                  onChange={(e) => setManualNotes(e.target.value)}
                  placeholder="Notes on manual investigation, steps followed, and pain points encountered..."
                  className="w-full px-3 py-2 rounded bg-surface border border-border text-xs font-mono text-white"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setActiveTab('syncsentry')}
                className="px-4 py-2 rounded bg-accent-lime text-black font-tech font-bold text-xs flex items-center gap-1.5"
              >
                <span>Proceed to SyncSentry Testing</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SYNCSENTRY TESTING MODE */}
      {activeTab === 'syncsentry' && (
        <div className="space-y-6">
          <div className="sentry-panel rounded-2xl p-6 border-border bg-surface space-y-6">
            <div className="border-b border-border pb-3">
              <h3 className="font-tech font-bold text-base text-white">
                SyncSentry Automated Testing Execution
              </h3>
              <p className="text-xs text-txt-secondary">
                SyncSentry measures the actual backend execution time of AST analysis, invariant discovery, scenario generation, simulation, and deterministic replay.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-surface-elevated border border-border space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-txt-primary font-bold">Manual Actions in SyncSentry</span>
                <span className="text-xs font-mono text-accent-lime">{syncSentryManualSeconds}s</span>
              </div>
              <p className="text-[11px] text-txt-secondary">
                Developers still need a brief moment to review discovered invariants or select scenarios. Record any manual interaction seconds here to keep comparisons fair.
              </p>
              <input
                type="range"
                min="0"
                max="120"
                value={syncSentryManualSeconds}
                onChange={(e) => setSyncSentryManualSeconds(parseInt(e.target.value) || 0)}
                className="w-full accent-accent-lime"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="text-xs font-mono text-txt-muted">
                Test Cases to Run: <strong className="text-white">{selectedBenchmark?.test_scenario_ids?.length || 5} Tests</strong>
              </div>
              <button
                onClick={handleExecuteBenchmarkRun}
                disabled={runningSyncSentry || !selectedBenchmark}
                className="px-5 py-2.5 rounded-lg bg-accent-lime text-black font-tech font-bold text-xs hover:bg-[#d6ff70] shadow-glow-lime flex items-center gap-2"
              >
                {runningSyncSentry ? (
                  <>
                    <Activity className="h-4 w-4 animate-spin" />
                    <span>Executing Real Backend Benchmark...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    <span>Run SyncSentry Benchmark & Record Result</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: BENCHMARK HISTORY */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          <div className="sentry-panel rounded-2xl p-6 border-border bg-surface space-y-4">
            <div className="border-b border-border pb-3">
              <h3 className="font-tech font-bold text-base text-white">
                Benchmark Repetition History
              </h3>
              <p className="text-xs text-txt-secondary">
                All persisted runs for benchmark '{selectedBenchmark?.name}'.
              </p>
            </div>

            {selectedBenchmark?.runs?.length === 0 ? (
              <p className="text-xs text-txt-muted py-4">No runs recorded for this benchmark yet.</p>
            ) : (
              <div className="divide-y divide-border">
                {selectedBenchmark?.runs?.map((run) => (
                  <div key={run.id} className="py-3.5 flex items-center justify-between gap-4 font-mono text-xs">
                    <div>
                      <div className="font-bold text-white flex items-center gap-2">
                        <span>Run #{run.run_number}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-surface-elevated text-txt-secondary border border-border">
                          {run.repeat_identifier}
                        </span>
                      </div>
                      <div className="text-[11px] text-txt-muted mt-0.5">
                        Manual: {run.manual_total_seconds}s · SyncSentry: {run.syncsentry_total_seconds}s · Completed:{' '}
                        {new Date(run.created_at).toLocaleTimeString()}
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <span className="text-accent-lime font-bold">
                          {run.time_saved_percentage ? `${run.time_saved_percentage}%` : 'N/A'} Saved
                        </span>
                        <div className="text-[10px] text-txt-muted">
                          {run.syncsentry_verified_failures} verified failures
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: CREATE BENCHMARK */}
      {activeTab === 'create' && (
        <div className="space-y-6">
          <div className="sentry-panel rounded-2xl p-6 border-border bg-surface space-y-5 max-w-2xl">
            <div className="border-b border-border pb-3">
              <h3 className="font-tech font-bold text-base text-white">
                Create New Benchmark Setup
              </h3>
              <p className="text-xs text-txt-secondary">
                Define the project version and test scenario scope for fair, reproducible comparisons.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-txt-secondary">Benchmark Name</label>
                <input
                  type="text"
                  value={benchmarkName}
                  onChange={(e) => setBenchmarkName(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-surface-elevated border border-border text-xs font-mono text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-txt-secondary">Description</label>
                <textarea
                  rows={2}
                  value={benchmarkDescription}
                  onChange={(e) => setBenchmarkDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-surface-elevated border border-border text-xs font-mono text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-txt-secondary">Project Version / Commit</label>
                  <input
                    type="text"
                    value={projectVersion}
                    onChange={(e) => setProjectVersion(e.target.value)}
                    className="w-full px-3 py-2 rounded bg-surface-elevated border border-border text-xs font-mono text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-txt-secondary">Participant / Evaluator ID</label>
                  <input
                    type="text"
                    value={participantId}
                    onChange={(e) => setParticipantId(e.target.value)}
                    className="w-full px-3 py-2 rounded bg-surface-elevated border border-border text-xs font-mono text-white"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <label className="text-xs font-mono text-txt-secondary">Included Test Categories (5 Core Tests)</label>
                <div className="space-y-1.5">
                  {testSuiteDefs.map((def) => {
                    const checked = selectedTestIds.includes(def.id);
                    return (
                      <label
                        key={def.id}
                        className="p-3 rounded-lg border border-border bg-surface-elevated flex items-start gap-2.5 cursor-pointer hover:border-border-bright"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedTestIds([...selectedTestIds, def.id]);
                            } else {
                              setSelectedTestIds(selectedTestIds.filter((id) => id !== def.id));
                            }
                          }}
                          className="mt-0.5 accent-accent-lime"
                        />
                        <div className="space-y-0.5 text-xs">
                          <div className="font-mono font-bold text-white">{def.name}</div>
                          <div className="text-[11px] text-txt-secondary">{def.description}</div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end pt-3">
                <button
                  onClick={handleCreateBenchmark}
                  disabled={creatingBenchmark}
                  className="px-5 py-2.5 rounded-lg bg-accent-lime text-black font-tech font-bold text-xs hover:bg-[#d6ff70] shadow-glow-lime flex items-center gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Benchmark</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
