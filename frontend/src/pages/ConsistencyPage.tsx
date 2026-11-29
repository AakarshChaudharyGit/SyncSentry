import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { ReportRecord, CompareResult, SimulationRun } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/EmptyState';
import { useToast } from '../components/ui/ToastProvider';
import {
  GitCompare,
  RotateCcw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';

interface ConsistencyPageProps {
  selectedProjectId: string | null;
  onNavigate?: (tab: string) => void;
}

export const ConsistencyPage: React.FC<ConsistencyPageProps> = ({ selectedProjectId, onNavigate }) => {
  const { notify } = useToast();
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [simAId, setSimAId] = useState<string>('');
  const [simBId, setSimBId] = useState<string>('');
  const [simA, setSimA] = useState<SimulationRun | null>(null);
  const [compareResult, setCompareResult] = useState<CompareResult | null>(null);
  const [replayRun, setReplayRun] = useState<SimulationRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadData = async () => {
    if (!selectedProjectId) return;
    setLoading(true);
    try {
      const res = await api.getReports(selectedProjectId);
      setReports(res.items);
      if (res.items.length > 0) {
        const firstSimId = res.items[0].simulation_id;
        setSimAId((prev) => prev || firstSimId);
        if (res.items.length > 1) {
          setSimBId((prev) => prev || res.items[1].simulation_id);
        } else {
          setSimBId((prev) => prev || firstSimId);
        }
      }
    } catch (err: any) {
      notify(err.message || 'Failed to load execution history', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedProjectId]);

  useEffect(() => {
    if (!simAId) {
      setSimA(null);
      return;
    }
    api.getSimulation(simAId).then(setSimA).catch(() => setSimA(null));
  }, [simAId]);

  const handleCompare = async () => {
    if (!simAId || !simBId) return;
    setBusy(true);
    try {
      const res = await api.compareSimulations(simAId, simBId);
      setCompareResult(res);
      notify('Side-by-side simulation comparison computed.', 'success');
    } catch (err: any) {
      notify(err.message || 'Comparison failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleExactReplay = async () => {
    if (!simAId) return;
    setBusy(true);
    try {
      const replayed = await api.replaySimulation(simAId);
      setReplayRun(replayed);
      const cmp = await api.compareSimulations(simAId, replayed.id);
      setCompareResult(cmp);
      notify(
        cmp.differences.state_identical
          ? 'Exact replay verified: bit-identical final state!'
          : 'Replay completed with state differences.',
        cmp.differences.state_identical ? 'success' : 'warning',
        'REPLAY VERIFICATION'
      );
      await loadData();
    } catch (err: any) {
      notify(err.message || 'Replay failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (!selectedProjectId) {
    return (
      <EmptyState
        icon={<GitCompare className="h-5 w-5" />}
        title="No Project Context Selected"
        description="Select a project workspace to inspect consistency violations, compare strategies, and verify deterministic replay."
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

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="CONSISTENCY ANALYSIS & REPLAY"
        eyebrowColor="violet"
        title="Consistency & Deterministic Replay"
        subtitle="Compare real simulation runs side-by-side, inspect violated invariants, and verify bit-identical execution replay."
        actions={
          simAId && (
            <button
              onClick={handleExactReplay}
              disabled={busy}
              className="px-4 py-2 rounded bg-accent-lime text-black font-tech font-bold text-xs hover:bg-[#d6ff70] shadow-glow-lime transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <RotateCcw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
              <span>EXECUTE & VERIFY EXACT REPLAY</span>
            </button>
          )
        }
      />

      {reports.length === 0 && !loading ? (
        <EmptyState
          icon={<ShieldCheck className="h-5 w-5" />}
          title="No Simulation Executions Recorded"
          description="Run at least one simulation in the Simulation Workspace to analyze consistency and compare outcomes."
          action={
            onNavigate && (
              <button
                onClick={() => onNavigate('simulations')}
                className="px-4 py-2 rounded bg-accent-lime text-black font-tech font-bold text-xs flex items-center gap-1.5"
              >
                <span>Open Simulation Workspace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )
          }
        />
      ) : (
        <>
          {/* Selection & Comparison Bar */}
          <div className="sentry-panel rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <span className="sentry-tag text-accent-cyan">REAL RUN COMPARISON ENGINE</span>
              <span className="font-mono text-[11px] text-txt-muted">
                {reports.length} RECORDED EXECUTION(S)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-end">
              <div className="md:col-span-4">
                <label className="block sentry-tag text-txt-muted mb-1.5">BASELINE SIMULATION (A)</label>
                <select
                  value={simAId}
                  onChange={(e) => setSimAId(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-surface-elevated border border-border text-white text-xs font-mono focus:border-accent-lime focus:outline-none"
                >
                  {reports.map((r) => (
                    <option key={r.id} value={r.simulation_id}>
                      {r.report_data.strategy_id} · {r.report_data.scenario_name} ({r.simulation_id.slice(0, 6)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-4">
                <label className="block sentry-tag text-txt-muted mb-1.5">COMPARISON TARGET (B)</label>
                <select
                  value={simBId}
                  onChange={(e) => setSimBId(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-surface-elevated border border-border text-white text-xs font-mono focus:border-accent-cyan focus:outline-none"
                >
                  {reports.map((r) => (
                    <option key={r.id} value={r.simulation_id}>
                      {r.report_data.strategy_id} · {r.report_data.scenario_name} ({r.simulation_id.slice(0, 6)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <button
                  onClick={handleCompare}
                  disabled={busy || !simAId || !simBId}
                  className="w-full py-2 px-4 rounded bg-accent-cyan text-black font-tech font-bold text-xs hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <GitCompare className="h-3.5 w-3.5" />
                  <span>COMPARE RUNS</span>
                </button>
              </div>
            </div>
          </div>

          {/* Replay Verification Banner */}
          {replayRun && (
            <div className="sentry-panel rounded-lg p-4 border-accent-lime/40 bg-accent-lime/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-accent-lime flex-shrink-0" />
                <div className="text-xs">
                  <span className="font-tech font-bold text-white">Replay Run Created: </span>
                  <span className="font-mono text-accent-lime">{replayRun.id}</span>
                  <span className="text-txt-secondary ml-2">
                    (Replay of {replayRun.replay_of_simulation_id?.slice(0, 8)} · Seed {replayRun.random_seed})
                  </span>
                </div>
              </div>
              <span className="sentry-tag text-accent-lime">
                {compareResult?.differences.state_identical ? 'STATE IDENTICAL' : 'REPLAYED'}
              </span>
            </div>
          )}

          {/* Comparison Result Matrix */}
          {compareResult && (
            <div className="sentry-panel rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <h3 className="font-tech font-bold text-base text-white">Side-by-Side Comparison</h3>
                <span
                  className={`sentry-tag px-2.5 py-1 rounded border ${
                    compareResult.differences.state_identical
                      ? 'bg-accent-lime/10 text-accent-lime border-accent-lime/30'
                      : 'bg-accent-cyan/10 text-accent-cyan border-accent-cyan/30'
                  }`}
                >
                  {compareResult.differences.state_identical ? 'STATES IDENTICAL' : 'STATES DIVERGED'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
                {[
                  {
                    label: 'BASELINE (A)',
                    strategy: compareResult.differences.strategy_a,
                    state: compareResult.differences.final_state_a,
                    violations: compareResult.differences.violations_a_count,
                    convergence: compareResult.differences.convergence_a,
                  },
                  {
                    label: 'TARGET (B)',
                    strategy: compareResult.differences.strategy_b,
                    state: compareResult.differences.final_state_b,
                    violations: compareResult.differences.violations_b_count,
                    convergence: compareResult.differences.convergence_b,
                  },
                ].map((side) => (
                  <div key={side.label} className="p-4 rounded border border-border bg-surface-subtle space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="sentry-tag text-txt-muted">{side.label}</span>
                      <span className="text-white font-bold">{side.strategy}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-txt-muted">Convergence:</span>
                      <span className={side.violations > 0 ? 'text-status-error' : 'text-accent-lime'}>
                        {side.convergence}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-txt-muted">Violations:</span>
                      <span className={side.violations > 0 ? 'text-status-error font-bold' : 'text-accent-lime font-bold'}>
                        {side.violations}
                      </span>
                    </div>
                    <div className="p-2.5 rounded bg-background border border-border">
                      <span className="sentry-tag text-[9px] text-txt-muted block mb-1">FINAL STATE</span>
                      <pre className="text-[11px] text-txt-secondary overflow-x-auto">
                        {JSON.stringify(side.state, null, 2)}
                      </pre>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Selected Simulation Invariant Breakdown */}
          {simA && (
            <div className="sentry-panel rounded-lg p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <span className="sentry-tag text-txt-muted">SELECTED RUN INVARIANT AUDIT</span>
                  <h3 className="font-tech font-bold text-base text-white mt-0.5">
                    {simA.strategy_id} · Seed {simA.random_seed}
                  </h3>
                </div>
                <span
                  className={`sentry-tag px-2.5 py-1 rounded border ${
                    simA.violations.length > 0
                      ? 'bg-status-error/10 text-status-error border-status-error/30'
                      : 'bg-accent-lime/10 text-accent-lime border-accent-lime/30'
                  }`}
                >
                  {simA.violations.length} VIOLATION(S)
                </span>
              </div>

              {simA.violations.length === 0 ? (
                <div className="p-4 rounded border border-accent-lime/30 bg-accent-lime/5 text-xs flex items-center gap-2.5 text-accent-lime">
                  <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
                  <span>Zero invariant violations detected in this simulation run.</span>
                </div>
              ) : (
                <div className="space-y-3">
                  {simA.violations.map((v, i) => (
                    <div
                      key={i}
                      className="p-4 rounded border border-status-error/40 bg-status-error/5 space-y-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 font-mono font-bold text-status-error">
                          <XCircle className="h-4 w-4" />
                          <span>{v.violation_type.toUpperCase()}</span>
                        </div>
                        <span className="sentry-tag px-2 py-0.5 rounded bg-status-error/20 text-status-error">
                          {v.severity}
                        </span>
                      </div>
                      <p className="text-white leading-relaxed">{v.explanation}</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono">
                        <div className="p-3 rounded bg-background border border-border">
                          <span className="sentry-tag text-[9px] text-txt-muted block mb-1">EXPECTED</span>
                          <span className="text-accent-lime">{v.expected_condition || 'Invariant satisfied'}</span>
                        </div>
                        <div className="p-3 rounded bg-background border border-status-error/30">
                          <span className="sentry-tag text-[9px] text-txt-muted block mb-1">ACTUAL</span>
                          <span className="text-status-error">{v.actual_result || 'Invariant violated'}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
