import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Scenario, SimulationRun, SimulationTraceStep } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/EmptyState';
import { SyncPipelineVisualizer } from '../components/SyncPipelineVisualizer';
import { useToast } from '../components/ui/ToastProvider';
import { preferences } from '../utils/preferences';
import {
  PlaySquare,
  Play,
  RotateCcw,
  AlertTriangle,
  Check,
  X,
  GitCompare,
  Search,
  ChevronDown,
  ChevronUp,
  Sliders,
  Terminal,
  Bug,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

interface SimulationsPageProps {
  selectedProjectId: string | null;
  selectedScenarioId: string | null;
  defaultSeed?: number;
  onSimulationCompleted?: (sim: SimulationRun) => void;
  onNavigate?: (tab: string) => void;
}

const STRATEGIES = [
  {
    id: 'naive_lww',
    label: 'Naive Last-Write-Wins (Snapshot Overwrite)',
    desc: 'Demonstrates lost updates: the last device to sync overwrites earlier offline sales.',
  },
  {
    id: 'unsafe_additive',
    label: 'Unsafe Additive Merge (Blind Delta)',
    desc: 'Demonstrates negative inventory: all offline sales are subtracted without checking available stock.',
  },
  {
    id: 'validated_transactional',
    label: 'Validated Transactional (Precondition Guard)',
    desc: 'Safe mode: accepts valid operations and rejects operations that would violate inventory rules.',
  },
  {
    id: 'idempotent_wrapper',
    label: 'Idempotent Processing Ledger (Deduplicated)',
    desc: 'Safe mode for retries: tracks operation IDs so duplicate deliveries are ignored.',
  },
];

export const SimulationsPage: React.FC<SimulationsPageProps> = ({
  selectedProjectId,
  selectedScenarioId,
  defaultSeed = 42,
  onSimulationCompleted,
  onNavigate,
}) => {
  const { notify } = useToast();
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [scenarioId, setScenarioId] = useState<string | null>(selectedScenarioId);
  const [strategyId, setStrategyId] = useState<string>('validated_transactional');
  const [seed, setSeed] = useState<number>(defaultSeed);
  const [running, setRunning] = useState(false);
  const [simulation, setSimulation] = useState<SimulationRun | null>(null);
  const [trace, setTrace] = useState<SimulationTraceStep[]>([]);
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Progressive disclosure toggles
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showLogs, setShowLogs] = useState(false);

  // Technical log filters
  const [traceFilter, setTraceFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'accepted' | 'rejected'>('all');
  const [expandedStep, setExpandedStep] = useState<number | null>(null);
  const [benchmarkMatrix, setBenchmarkMatrix] = useState<SimulationRun[] | null>(null);

  useEffect(() => {
    if (!selectedProjectId) return;
    const saved = preferences.getProjectSimConfig(selectedProjectId);
    if (saved) {
      setStrategyId(saved.strategyId);
      setSeed(saved.seed);
    }

    api
      .getScenarios(selectedProjectId)
      .then((res) => {
        setScenarios(res.items);
        if (selectedScenarioId && res.items.some((s) => s.id === selectedScenarioId)) {
          setScenarioId(selectedScenarioId);
        } else if (saved?.scenarioId && res.items.some((s) => s.id === saved.scenarioId)) {
          setScenarioId(saved.scenarioId);
        } else if (res.items.length > 0) {
          setScenarioId(res.items[0].id);
        }
      })
      .catch((err) => notify(err.message || 'Failed to load scenarios', 'error'));
  }, [selectedProjectId]);

  useEffect(() => {
    if (selectedScenarioId) {
      setScenarioId(selectedScenarioId);
    }
  }, [selectedScenarioId]);

  // Persist last used configuration per project
  useEffect(() => {
    if (selectedProjectId && scenarioId) {
      preferences.setProjectSimConfig(selectedProjectId, {
        scenarioId,
        strategyId,
        seed,
      });
    }
  }, [selectedProjectId, scenarioId, strategyId, seed]);

  // Playback timer
  useEffect(() => {
    if (!isPlaying || trace.length === 0) return;
    const timer = setInterval(() => {
      setActiveStepIdx((prev) => {
        if (prev >= trace.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 850);
    return () => clearInterval(timer);
  }, [isPlaying, trace.length]);

  const handleRunSimulation = async () => {
    if (!scenarioId) return;
    setRunning(true);
    setError(null);
    setIsPlaying(false);
    try {
      const res = await api.runSimulation(scenarioId, strategyId, seed);
      const traceRes = await api.getSimulationEvents(res.id);
      setSimulation(res);
      setTrace(traceRes.trace);
      setActiveStepIdx(Math.max(0, traceRes.trace.length - 1));
      setExpandedStep(traceRes.trace[0]?.step ?? null);
      onSimulationCompleted?.(res);
      notify(
        res.violations.length
          ? `Simulation finished with ${res.violations.length} rule violation(s).`
          : 'Simulation passed with zero rule violations.',
        res.violations.length ? 'warning' : 'success'
      );
    } catch (err: any) {
      setError(err.message || 'Simulation execution failed.');
      notify(err.message || 'Simulation failed', 'error');
    } finally {
      setRunning(false);
    }
  };

  const handleReplay = async () => {
    if (!simulation) return;
    setRunning(true);
    setIsPlaying(false);
    try {
      const replayRes = await api.replaySimulation(simulation.id);
      const traceRes = await api.getSimulationEvents(replayRes.id);
      setSimulation(replayRes);
      setTrace(traceRes.trace);
      setActiveStepIdx(Math.max(0, traceRes.trace.length - 1));
      onSimulationCompleted?.(replayRes);
      notify(
        `Exact replay completed (Seed ${replayRes.random_seed}).`,
        'success',
        'BIT-IDENTICAL REPLAY'
      );
    } catch (err: any) {
      notify(err.message || 'Exact replay failed', 'error');
    } finally {
      setRunning(false);
    }
  };

  const handleRunAllStrategies = async () => {
    if (!scenarioId) return;
    setRunning(true);
    try {
      const results = await Promise.all(
        STRATEGIES.map((st) => api.runSimulation(scenarioId, st.id, seed))
      );
      setBenchmarkMatrix(results);
      notify('Executed all 4 strategies on this scenario.', 'success', 'COMPARISON READY');
    } catch (err: any) {
      notify(err.message || 'Failed to run strategy matrix', 'error');
    } finally {
      setRunning(false);
    }
  };

  if (!selectedProjectId) {
    return (
      <EmptyState
        icon={<PlaySquare className="h-5 w-5" />}
        title="No Project Context Selected"
        description="Select a project and scenario to execute deterministic multi-device simulations."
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

  const currentScenario = scenarios.find((s) => s.id === scenarioId) || null;
  const activeStrategyInfo = STRATEGIES.find((s) => s.id === strategyId);
  const filteredTrace = trace.filter((step) => {
    const matchesSearch =
      !traceFilter ||
      step.action.toLowerCase().includes(traceFilter.toLowerCase()) ||
      step.device_id.toLowerCase().includes(traceFilter.toLowerCase()) ||
      step.operation_id.toLowerCase().includes(traceFilter.toLowerCase());
    const isAcc = step.action.includes('ACCEPTED') || step.status === 'ACCEPTED' || step.status === 'APPLIED';
    const isRej = step.action.includes('REJECTED') || step.status === 'REJECTED';
    if (statusFilter === 'accepted' && !isAcc) return false;
    if (statusFilter === 'rejected' && !isRej) return false;
    return matchesSearch;
  });

  const finalStock = simulation?.final_state?.products?.P101?.stock;
  const hasViolations = (simulation?.violations?.length || 0) > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="STAGE 5 · SIMULATION WORKSPACE"
        eyebrowColor="lime"
        title="Run & Observe Synchronization"
        subtitle="Pick a scenario and sync strategy, run the simulation, and see how offline devices reconcile."
        actions={
          <>
            {simulation && (
              <button
                onClick={handleReplay}
                disabled={running}
                title="Re-run this exact execution with the same seed and inputs"
                className="px-3.5 py-2 rounded border border-accent-cyan/40 bg-accent-cyan/10 text-accent-cyan text-xs font-tech font-bold hover:bg-accent-cyan/20 transition-colors flex items-center gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>RUN AGAIN (REPLAY)</span>
              </button>
            )}
            <button
              onClick={handleRunSimulation}
              disabled={running || !scenarioId}
              className="px-5 py-2 rounded bg-accent-lime text-black font-tech font-bold text-xs hover:bg-[#d6ff70] shadow-glow-lime transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <Play className={`h-3.5 w-3.5 ${running ? 'animate-spin' : ''}`} />
              <span>{running ? 'RUNNING...' : 'RUN SIMULATION'}</span>
            </button>
          </>
        }
      />

      {error && (
        <div className="p-4 rounded border border-status-error/40 bg-status-error/10 text-status-error text-xs font-mono flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 1. BASIC CONTROLS */}
      <div className="sentry-panel rounded-lg p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block sentry-tag text-txt-muted mb-1.5">1. CHOOSE SCENARIO</label>
            <select
              value={scenarioId || ''}
              onChange={(e) => setScenarioId(e.target.value)}
              className="w-full px-3 py-2.5 rounded bg-surface-elevated border border-border text-white text-xs font-mono focus:border-accent-lime focus:outline-none"
            >
              {scenarios.length === 0 && <option value="">No scenarios available — create one first</option>}
              {scenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.category})
                </option>
              ))}
            </select>
            {currentScenario && (
              <p className="text-[11px] text-txt-secondary mt-1.5">{currentScenario.description}</p>
            )}
          </div>

          <div className="md:col-span-2 space-y-2">
            <label className="block sentry-tag text-txt-muted">2. CHOOSE SYNC STRATEGY</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {STRATEGIES.map((st) => {
                const isSelected = strategyId === st.id;
                const isSafe = st.id.includes('validated') || st.id.includes('idempotent');
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStrategyId(st.id)}
                    className={`text-left p-3 rounded-xl border transition-all flex flex-col justify-between gap-2 ${
                      isSelected
                        ? 'border-accent-lime bg-accent-lime/10 shadow-sm'
                        : 'border-border bg-surface-elevated hover:border-border-bright text-txt-secondary'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="font-semibold text-xs text-txt-primary truncate">
                          {st.id === 'naive_lww'
                            ? 'Naive LWW'
                            : st.id === 'unsafe_additive'
                            ? 'Unsafe Additive'
                            : st.id === 'validated_transactional'
                            ? 'Validated Tx'
                            : 'Idempotent Ledger'}
                        </span>
                        <span
                          className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold ${
                            isSafe
                              ? 'bg-status-success/20 text-status-success'
                              : 'bg-status-error/20 text-status-error'
                          }`}
                        >
                          {isSafe ? 'SAFE' : 'BUGGY'}
                        </span>
                      </div>
                      <p className="text-[10px] text-txt-secondary line-clamp-2 leading-relaxed">
                        {st.desc}
                      </p>
                    </div>
                    {isSelected && (
                      <span className="text-[10px] font-mono text-accent-lime font-bold">
                        Selected ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Toggle for Advanced Configuration */}
        <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="text-xs font-mono text-txt-secondary hover:text-white flex items-center gap-1.5"
          >
            <Sliders className="h-3.5 w-3.5 text-accent-violet" />
            <span>{showAdvanced ? 'Hide Advanced Configuration' : 'Advanced Configuration (Seed & Strategy Matrix)'}</span>
            {showAdvanced ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          {!scenarioId && onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('scenarios')}
              className="text-xs font-mono text-accent-lime hover:underline"
            >
              Create a Scenario →
            </button>
          )}
        </div>

        {showAdvanced && (
          <div className="pt-3 border-t border-border grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block sentry-tag text-txt-muted mb-1.5">DETERMINISTIC PRNG SEED</label>
              <input
                type="number"
                value={seed}
                onChange={(e) => setSeed(parseInt(e.target.value, 10) || 42)}
                className="w-full px-3 py-2 rounded bg-surface-subtle border border-border text-accent-cyan text-xs font-mono focus:border-accent-lime focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={handleRunAllStrategies}
              disabled={running || !scenarioId}
              className="py-2 px-4 rounded border border-border-bright bg-surface-elevated text-white text-xs font-tech font-bold hover:border-accent-violet transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <GitCompare className="h-3.5 w-3.5 text-accent-violet" />
              <span>COMPARE ALL 4 STRATEGIES</span>
            </button>
          </div>
        )}
      </div>

      {/* 2. SIMULATION RESULTS SUMMARY (Plain English) */}
      {simulation && (
        <div
          className={`sentry-panel rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            hasViolations ? 'border-status-error/50 bg-status-error/5' : 'border-accent-lime/50 bg-accent-lime/5'
          }`}
        >
          <div className="flex items-start gap-3">
            {hasViolations ? (
              <AlertTriangle className="h-5 w-5 text-status-error flex-shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="h-5 w-5 text-accent-lime flex-shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-tech font-bold text-sm text-white">
                {hasViolations
                  ? `Consistency Failure Detected (${simulation.violations.length} violation${simulation.violations.length > 1 ? 's' : ''})`
                  : 'All Business Rules Preserved'}
              </div>
              <p className="text-xs text-txt-secondary mt-1">
                Final authoritative stock is <strong className="text-white">{finalStock ?? 'N/A'}</strong> under{' '}
                <strong className="text-white">{simulation.strategy_id}</strong>.{' '}
                {hasViolations
                  ? simulation.violations[0].explanation
                  : 'Devices reconciled cleanly without breaking any invariants.'}
              </p>
            </div>
          </div>

          {hasViolations && onNavigate && (
            <button
              onClick={() => onNavigate('investigation')}
              className="px-4 py-2 rounded bg-status-error text-white font-tech font-bold text-xs flex items-center gap-1.5 flex-shrink-0 self-start sm:self-center"
            >
              <Bug className="h-3.5 w-3.5" />
              <span>INVESTIGATE FAILURE</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Device & Event Pipeline Visualization */}
      <SyncPipelineVisualizer
        scenario={currentScenario}
        simulation={simulation}
        trace={trace}
        activeStepIndex={activeStepIdx}
        onStepChange={(idx) => {
          setIsPlaying(false);
          setActiveStepIdx(idx);
        }}
        isPlaying={isPlaying}
        onTogglePlay={() => {
          if (!isPlaying && activeStepIdx >= trace.length - 1) {
            setActiveStepIdx(0);
          }
          setIsPlaying((p) => !p);
        }}
        onLaunchSimulation={scenarioId ? handleRunSimulation : () => onNavigate?.('scenarios')}
      />

      {/* Strategy Comparison Matrix (when triggered) */}
      {benchmarkMatrix && (
        <div className="sentry-panel rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <span className="sentry-tag text-accent-violet">STRATEGY COMPARISON</span>
              <h3 className="font-tech font-bold text-base text-white mt-0.5">
                All 4 Strategies Executed on {currentScenario?.name}
              </h3>
            </div>
            <button
              onClick={() => setBenchmarkMatrix(null)}
              className="text-xs font-mono text-txt-muted hover:text-white"
            >
              DISMISS
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {benchmarkMatrix.map((run) => {
              const stock = run.final_state?.products?.P101?.stock ?? 'N/A';
              const vCount = run.violations?.length || 0;
              return (
                <div
                  key={run.id}
                  className={`p-4 rounded border ${
                    vCount > 0 ? 'border-status-error/40 bg-status-error/5' : 'border-accent-lime/40 bg-accent-lime/5'
                  }`}
                >
                  <div className="font-mono text-xs font-bold text-white truncate">{run.strategy_id}</div>
                  <div className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-white">
                    {stock} <span className="text-[11px] font-normal text-txt-muted">stock</span>
                  </div>
                  <div
                    className={`mt-1 text-[11px] font-mono font-bold ${
                      vCount > 0 ? 'text-status-error' : 'text-accent-lime'
                    }`}
                  >
                    {vCount > 0 ? `${vCount} VIOLATION(S)` : 'CLEAN CONVERGENCE'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. TECHNICAL LOGS (Collapsible for clean beginner experience) */}
      <div className="sentry-panel rounded-lg p-5 space-y-4">
        <button
          type="button"
          onClick={() => setShowLogs((v) => !v)}
          className="w-full flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-accent-cyan" />
            <div>
              <span className="sentry-tag text-txt-muted block">TECHNICAL LOGS</span>
              <h3 className="font-tech font-bold text-sm text-white">
                Step-by-Step Event Trace ({trace.length} Steps)
              </h3>
            </div>
          </div>
          <span className="text-xs font-mono text-accent-cyan flex items-center gap-1">
            <span>{showLogs ? 'Hide Logs' : 'Inspect Detailed Logs'}</span>
            {showLogs ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
        </button>

        {showLogs && (
          <div className="pt-4 border-t border-border space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-txt-muted absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={traceFilter}
                  onChange={(e) => setTraceFilter(e.target.value)}
                  placeholder="Filter device, op..."
                  className="pl-8 pr-3 py-1.5 rounded bg-surface-subtle border border-border text-xs font-mono text-white focus:border-accent-lime focus:outline-none"
                />
              </div>
              <div className="flex rounded bg-surface-subtle border border-border p-0.5 font-mono text-[10px]">
                {(['all', 'accepted', 'rejected'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setStatusFilter(f)}
                    className={`px-2.5 py-1 rounded uppercase ${
                      statusFilter === f ? 'bg-accent-lime text-black font-bold' : 'text-txt-muted hover:text-white'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {trace.length === 0 ? (
              <div className="py-8 text-center text-xs font-mono text-txt-muted border border-dashed border-border rounded">
                Run a simulation above to populate technical event logs.
              </div>
            ) : (
              <div className="space-y-2">
                {filteredTrace.map((step) => {
                  const isAccepted =
                    step.action.includes('ACCEPTED') || step.status === 'ACCEPTED' || step.status === 'APPLIED';
                  const isRejected = step.action.includes('REJECTED') || step.status === 'REJECTED';
                  const isExpanded = expandedStep === step.step;
                  const traceIndex = trace.findIndex((t) => t.step === step.step);

                  return (
                    <div
                      key={step.step}
                      className="rounded border border-border bg-surface-subtle hover:border-border-bright"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setExpandedStep(isExpanded ? null : step.step);
                          if (traceIndex >= 0) setActiveStepIdx(traceIndex);
                        }}
                        className="w-full p-3 text-left flex items-start gap-3"
                      >
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center font-mono text-[11px] font-bold border flex-shrink-0 ${
                            isAccepted
                              ? 'bg-accent-lime/15 border-accent-lime text-accent-lime'
                              : isRejected
                              ? 'bg-status-error/15 border-status-error text-status-error'
                              : 'bg-surface border-border text-txt-secondary'
                          }`}
                        >
                          {isAccepted ? <Check className="h-3 w-3" /> : isRejected ? <X className="h-3 w-3" /> : step.step}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-tech font-bold text-xs text-white">{step.action}</span>
                              <span className="font-mono text-[10px] text-accent-cyan">{step.device_id}</span>
                              <span className="font-mono text-[10px] text-txt-muted">{step.operation_id}</span>
                            </div>
                            <span className="font-mono text-[10px] text-txt-muted">T+{step.logical_time}</span>
                          </div>
                          <p className="text-xs text-txt-secondary mt-0.5">
                            {step.explanation || JSON.stringify(step.details)}
                          </p>
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="px-3 pb-3 pt-2 border-t border-border font-mono text-[11px]">
                          <pre className="p-2.5 rounded bg-background border border-border text-txt-secondary whitespace-pre-wrap break-all">
                            {JSON.stringify(step.details, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
