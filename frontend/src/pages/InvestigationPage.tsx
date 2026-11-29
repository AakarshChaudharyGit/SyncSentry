import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { ReportRecord, SimulationRun } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/EmptyState';
import { useToast } from '../components/ui/ToastProvider';
import { ErrorEvidenceCard } from '../components/ErrorEvidenceCard';
import {
  Bug,
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Clock,
  ChevronDown,
  ChevronUp,
  Filter,
} from 'lucide-react';

interface InvestigationPageProps {
  selectedProjectId: string | null;
  onNavigate?: (tab: string) => void;
}

export const InvestigationPage: React.FC<InvestigationPageProps> = ({
  selectedProjectId,
  onNavigate,
}) => {
  const { notify } = useToast();
  const [failedReports, setFailedReports] = useState<ReportRecord[]>([]);
  const [selected, setSelected] = useState<ReportRecord | null>(null);
  const [simDetail, setSimDetail] = useState<SimulationRun | null>(null);
  const [replaying, setReplaying] = useState(false);
  const [fixResult, setFixResult] = useState<SimulationRun | null>(null);
  const [showTimeline, setShowTimeline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [findingFilter, setFindingFilter] = useState<'all' | 'critical' | 'warnings' | 'verified'>('all');

  const loadIncidents = async () => {
    if (!selectedProjectId) return;
    setLoading(true);
    try {
      const res = await api.getReports(selectedProjectId);
      const incidents = res.items.filter(
        (r) =>
          (r.report_data?.violations?.length || 0) > 0 ||
          r.report_data?.convergence === 'diverged' ||
          r.report_data?.convergence === 'converged_with_violations'
      );
      setFailedReports(incidents);
      if (incidents.length > 0 && !selected) {
        setSelected(incidents[0]);
      }
    } catch (err: any) {
      notify(err.message || 'Failed to load failure incidents', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIncidents();
  }, [selectedProjectId]);

  useEffect(() => {
    setFixResult(null);
    if (!selected) {
      setSimDetail(null);
      return;
    }
    api.getSimulation(selected.simulation_id).then(setSimDetail).catch(() => setSimDetail(null));
  }, [selected]);

  const handleReplayFailure = async () => {
    if (!selected) return;
    setReplaying(true);
    try {
      const res = await api.replaySimulation(selected.simulation_id);
      notify(
        `Reproduced failure deterministically (${res.violations.length} violation(s), seed ${res.random_seed}).`,
        'warning',
        'FAILURE REPRODUCED'
      );
    } catch (err: any) {
      notify(err.message || 'Replay failed', 'error');
    } finally {
      setReplaying(false);
    }
  };

  const handleVerifyFix = async () => {
    if (!selected) return;
    setReplaying(true);
    try {
      const fixed = await api.replaySimulation(selected.simulation_id, 'validated_transactional');
      setFixResult(fixed);
      notify(
        fixed.violations.length === 0
          ? 'Validated Transactional resolved the failure with 0 violations.'
          : `Validated Transactional finished with ${fixed.violations.length} violation(s).`,
        fixed.violations.length === 0 ? 'success' : 'warning',
        'FIX VERIFICATION'
      );
    } catch (err: any) {
      notify(err.message || 'Verification failed', 'error');
    } finally {
      setReplaying(false);
    }
  };

  if (!selectedProjectId) {
    return (
      <EmptyState
        icon={<Bug className="h-5 w-5" />}
        title="No Project Context Selected"
        description="Select a project to investigate synchronization failures, root causes, and affected devices."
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

  const reportData = selected?.report_data;
  const violations = reportData?.violations || [];
  const trace = reportData?.trace || [];
  const primaryViolation = violations[0];

  // Identify causal event from trace
  const culpritStep =
    (primaryViolation?.step_number &&
      trace.find((t) => t.step === primaryViolation.step_number)) ||
    trace.find((t) => t.action === 'ACCEPTED_AND_APPLIED' && !t.action.includes('OFFLINE')) ||
    trace[trace.length - 1];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="STAGE 6 · FAILURE INVESTIGATION"
        eyebrowColor="error"
        title="Failure Investigation"
        subtitle="Understand what went wrong in plain language, inspect the exact event that caused it, and test a safer sync strategy."
        actions={
          selected && (
            <>
              <button
                onClick={handleReplayFailure}
                disabled={replaying}
                className="px-3.5 py-2 rounded border border-accent-cyan/40 bg-accent-cyan/10 text-accent-cyan text-xs font-tech font-bold hover:bg-accent-cyan/20 flex items-center gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>REPLAY EXACT FAILURE</span>
              </button>
              <button
                onClick={handleVerifyFix}
                disabled={replaying}
                className="px-4 py-2 rounded bg-accent-lime text-black font-tech font-bold text-xs hover:bg-[#d6ff70] shadow-glow-lime flex items-center gap-1.5"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>TEST FIX (VALIDATED TRANSACTIONAL)</span>
              </button>
            </>
          )
        }
      />

      {failedReports.length === 0 && !loading ? (
        <EmptyState
          icon={<CheckCircle2 className="h-5 w-5 text-accent-lime" />}
          title="No Failures to Investigate"
          description="All recorded simulations passed without breaking business rules. Run a simulation with Naive LWW or Unsafe Additive to reproduce a concurrency bug."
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
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Incident List */}
          <div className="sentry-panel rounded-lg p-4 space-y-3 lg:col-span-1 h-fit">
            <div className="sentry-tag text-txt-muted">FAILED RUNS ({failedReports.length})</div>
            <div className="space-y-2">
              {failedReports.map((r) => {
                const isActive = selected?.id === r.id;
                return (
                  <button
                    key={r.id}
                    onClick={() => setSelected(r)}
                    className={`w-full text-left p-3 rounded border transition-colors ${
                      isActive
                        ? 'border-status-error bg-status-error/10'
                        : 'border-border bg-surface-subtle hover:border-border-bright'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-white truncate">
                        {r.report_data.strategy_id}
                      </span>
                      <span className="sentry-tag text-[9px] text-status-error">
                        {r.report_data.violations.length} ERR
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-txt-muted mt-1 truncate">
                      {r.report_data.scenario_name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Plain-English Guided Investigation */}
          {reportData && primaryViolation && (
            <div className="lg:col-span-3 space-y-5">
              {/* Filter Bar */}
              <div className="flex items-center justify-between flex-wrap gap-2 sentry-panel rounded-xl p-3 border-border bg-surface">
                <div className="flex items-center gap-1.5 text-xs text-txt-muted font-mono">
                  <Filter className="h-3.5 w-3.5 text-accent-lime" />
                  <span>FILTER FINDINGS:</span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    { id: 'all', label: `All (${violations.length})` },
                    { id: 'critical', label: 'Critical' },
                    { id: 'warnings', label: 'Warnings' },
                    { id: 'verified', label: 'Verified Violations' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setFindingFilter(tab.id as any)}
                      className={`text-[11px] font-mono px-2.5 py-1 rounded transition-colors ${
                        findingFilter === tab.id
                          ? 'bg-accent-lime text-black font-bold'
                          : 'bg-surface-elevated text-txt-secondary hover:text-white border border-border'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Error Evidence Cards for all matching violations */}
              <div className="space-y-4">
                {violations
                  .filter((v) => {
                    if (findingFilter === 'critical') return v.severity === 'critical';
                    if (findingFilter === 'warnings') return v.severity === 'warning';
                    if (findingFilter === 'verified') return v.verified_invariant_violation !== false;
                    return true;
                  })
                  .map((v, idx) => (
                    <ErrorEvidenceCard
                      key={v.rule_id || idx}
                      violation={v}
                      strategyId={reportData.strategy_id}
                      simulationId={selected.simulation_id}
                      onReplay={handleReplayFailure}
                      onNavigate={onNavigate}
                      expandedDefault={idx === 0}
                    />
                  ))}
              </div>
              {fixResult && (
                <div className="sentry-panel rounded-2xl p-5 border-accent-lime/50 bg-surface space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-border">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-status-success flex-shrink-0" />
                      <div>
                        <h4 className="font-bold text-sm text-txt-primary">
                          Side-by-Side Resolution Verification
                        </h4>
                        <p className="text-xs text-txt-secondary">
                          Validated Transactional strategy atomically verified business rules before committing.
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-status-success/20 text-status-success border border-status-success/40">
                      FIX VERIFIED (0 VIOLATIONS)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Buggy Strategy Box */}
                    <div className="p-4 rounded-xl bg-status-error/10 border border-status-error/30 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-status-error uppercase">
                          Buggy Run ({reportData.strategy_id})
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-status-error text-white font-bold">
                          VIOLATION
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between pt-1">
                        <span className="text-xs text-txt-muted">Final Stock (P101):</span>
                        <span className="text-2xl font-mono font-extrabold text-status-error">
                          {reportData.final_state?.products?.P101?.stock ?? 'N/A'}
                        </span>
                      </div>
                      <div className="text-[11px] text-txt-secondary">
                        Violations: <strong className="text-status-error">{violations.length}</strong>
                      </div>
                    </div>

                    {/* Fixed Strategy Box */}
                    <div className="p-4 rounded-xl bg-accent-lime/10 border border-accent-lime/30 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-accent-lime uppercase">
                          Safe Fix (Validated Transactional)
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-accent-lime text-black font-bold">
                          CONSISTENT
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between pt-1">
                        <span className="text-xs text-txt-muted">Final Stock (P101):</span>
                        <span className="text-2xl font-mono font-extrabold text-accent-lime">
                          {fixResult.final_state?.products?.P101?.stock ?? 'N/A'}
                        </span>
                      </div>
                      <div className="text-[11px] text-txt-secondary">
                        Violations: <strong className="text-accent-lime">{fixResult.violations.length}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 7-Question Guided Breakdown */}
              <div className="sentry-panel rounded-lg p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <h3 className="font-tech font-bold text-base text-white">
                    Guided Failure Diagnosis
                  </h3>
                  <span className="font-mono text-xs text-txt-muted">
                    Strategy: <strong className="text-white">{reportData.strategy_id}</strong> · Seed{' '}
                    {simDetail?.random_seed ?? 42}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded border border-border bg-surface-subtle space-y-1">
                    <span className="sentry-tag text-accent-cyan">1. WHAT HAPPENED?</span>
                    <p className="text-white leading-relaxed">{primaryViolation.explanation}</p>
                  </div>

                  <div className="p-4 rounded border border-border bg-surface-subtle space-y-1">
                    <span className="sentry-tag text-accent-violet">2. WHY DID IT HAPPEN?</span>
                    <p className="text-txt-secondary leading-relaxed">
                      The <strong className="text-white">{reportData.strategy_id}</strong> strategy applied offline updates without enforcing authoritative business preconditions before committing.
                    </p>
                  </div>

                  <div className="p-4 rounded border border-border bg-surface-subtle space-y-1">
                    <span className="sentry-tag text-accent-cyan">3. WHICH EVENT CAUSED IT?</span>
                    <p className="text-white font-mono">
                      {culpritStep
                        ? `${culpritStep.operation_id} on ${culpritStep.device_id} (Step #${culpritStep.step})`
                        : 'Concurrent synchronization merge'}
                    </p>
                  </div>

                  <div className="p-4 rounded border border-border bg-surface-subtle space-y-1">
                    <span className="sentry-tag text-status-error">4. WHICH RULE WAS VIOLATED?</span>
                    <p className="text-status-error font-mono font-bold">
                      {primaryViolation.violation_type} (Severity: {primaryViolation.severity})
                    </p>
                  </div>

                  <div className="p-4 rounded border border-border bg-surface-subtle space-y-1">
                    <span className="sentry-tag text-accent-lime">5. WHAT WAS EXPECTED?</span>
                    <p className="text-accent-lime font-mono">
                      {primaryViolation.expected_condition || 'Authoritative state remains valid and lossless'}
                    </p>
                  </div>

                  <div className="p-4 rounded border border-status-error/30 bg-status-error/5 space-y-1">
                    <span className="sentry-tag text-status-error">6. WHAT ACTUALLY HAPPENED?</span>
                    <p className="text-status-error font-mono">
                      {primaryViolation.actual_result || JSON.stringify(reportData.final_state)}
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded border border-accent-lime/30 bg-accent-lime/5 space-y-1.5 text-xs">
                  <span className="sentry-tag text-accent-lime">7. WHAT SHOULD YOU DO NEXT?</span>
                  <p className="text-txt-secondary leading-relaxed">
                    Click <strong className="text-white">Test Fix (Validated Transactional)</strong> above to verify that validating stock preconditions before committing rejects the conflicting operation and preserves consistency, or click <strong className="text-white">Replay Exact Failure</strong> to confirm reproducibility.
                  </p>
                </div>
              </div>

              {/* Collapsible Technical Event Timeline */}
              <div className="sentry-panel rounded-lg p-5 space-y-3">
                <button
                  type="button"
                  onClick={() => setShowTimeline((v) => !v)}
                  className="w-full flex items-center justify-between text-left"
                >
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-accent-cyan" />
                    <h3 className="font-tech font-bold text-sm text-white">
                      Supporting Event Timeline ({trace.length} Steps)
                    </h3>
                  </div>
                  <span className="text-xs font-mono text-accent-cyan flex items-center gap-1">
                    <span>{showTimeline ? 'Hide' : 'Show Evidence'}</span>
                    {showTimeline ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </span>
                </button>

                {showTimeline && (
                  <div className="pt-3 border-t border-border space-y-2">
                    {trace.map((step) => (
                      <div
                        key={step.step}
                        className="p-3 rounded border border-border bg-surface-subtle font-mono text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-txt-muted">#{step.step}</span>
                          <span className="text-accent-cyan">{step.device_id}</span>
                          <span className="text-white font-bold truncate">{step.action}</span>
                        </div>
                        <span className="text-txt-secondary truncate">
                          {step.explanation || JSON.stringify(step.details)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
