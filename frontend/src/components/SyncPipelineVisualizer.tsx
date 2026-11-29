import React, { useMemo } from 'react';
import {
  Smartphone,
  Server,
  Cpu,
  Layers,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  WifiOff,
  Wifi,
  Play,
  CopyCheck,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Clock,
  Sparkles,
  Info,
} from 'lucide-react';
import { Scenario, SimulationRun, SimulationTraceStep } from '../types';
import { Tooltip } from './ui/Tooltip';

export const LIFECYCLE_STAGES = [
  'CREATED',
  'LOCAL_PENDING',
  'DELIVERED',
  'RECEIVED',
  'PROCESSING',
  'DECISION',
  'APPLIED',
  'RECONCILED',
] as const;

interface SyncPipelineVisualizerProps {
  scenario?: Scenario | null;
  simulation?: SimulationRun | null;
  trace?: SimulationTraceStep[];
  activeStepIndex?: number;
  onStepChange?: (index: number) => void;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
  onLaunchSimulation?: () => void;
  compact?: boolean;
}

function getStageIndex(step?: SimulationTraceStep): number {
  if (!step) return -1;
  const s = (step.status || '').toUpperCase();
  const a = (step.action || '').toUpperCase();
  if (a.includes('OFFLINE') || s === 'LOCAL_PENDING') return 1;
  if (s === 'DELIVERED') return 2;
  if (s === 'RECEIVED') return 3;
  if (s === 'PROCESSING') return 4;
  if (s === 'ACCEPTED' || s === 'REJECTED' || a.includes('REJECTED')) return 5;
  if (s === 'APPLIED' || a.includes('ACCEPTED')) return 6;
  if (s === 'RECONCILED') return 7;
  return 5;
}

export const SyncPipelineVisualizer: React.FC<SyncPipelineVisualizerProps> = ({
  scenario,
  simulation,
  trace = [],
  activeStepIndex,
  onStepChange,
  isPlaying = false,
  onTogglePlay,
  onLaunchSimulation,
  compact = false,
}) => {
  const hasTrace = trace.length > 0;
  const resolvedIndex =
    hasTrace && activeStepIndex !== undefined && activeStepIndex >= 0
      ? Math.min(activeStepIndex, trace.length - 1)
      : hasTrace
      ? trace.length - 1
      : -1;

  const activeStep = resolvedIndex >= 0 ? trace[resolvedIndex] : undefined;
  const stageIdx = getStageIndex(activeStep);

  // Compute stock levels & devices
  const initialStock =
    scenario?.initial_state?.products?.P101?.stock ??
    simulation?.initial_state_snapshot?.products?.P101?.stock ??
    10;

  const devices = scenario?.device_definitions || [
    { id: 'device_a', name: 'Device A' },
    { id: 'device_b', name: 'Device B' },
  ];
  const devA = devices[0] || { id: 'device_a', name: 'Device A' };
  const devB = devices[1] || { id: 'device_b', name: 'Device B' };

  const stepsSoFar = resolvedIndex >= 0 ? trace.slice(0, resolvedIndex + 1) : [];

  // Group events by device from scenario definitions
  const allEvents = scenario?.event_definitions || [];
  const devAEvents = allEvents.filter((e) => e.device_id === devA.id);
  const devBEvents = allEvents.filter((e) => e.device_id === devB.id);

  const devATotalRequestedDelta = devAEvents.reduce((sum, e) => sum + (e.payload?.delta || 0), 0);
  const devBTotalRequestedDelta = devBEvents.reduce((sum, e) => sum + (e.payload?.delta || 0), 0);

  // Compute authoritative stock from trace steps
  let currentAuthStock: number = initialStock;
  if (simulation) {
    if (resolvedIndex === trace.length - 1 && simulation.final_state?.products?.P101?.stock !== undefined) {
      currentAuthStock = simulation.final_state.products.P101.stock;
    } else {
      for (const st of stepsSoFar) {
        if (st.resulting_state?.products?.P101?.stock !== undefined) {
          currentAuthStock = st.resulting_state.products.P101.stock;
        } else if (st.action === 'ACCEPTED_AND_APPLIED' && st.details?.applied?.stock !== undefined) {
          currentAuthStock = st.details.applied.stock;
        }
      }
    }
  }

  // Accepted & Rejected breakdown
  const acceptedSteps = stepsSoFar.filter(
    (s) => s.action === 'ACCEPTED_AND_APPLIED' && !s.details?.idempotency_hit
  );
  const rejectedSteps = stepsSoFar.filter(
    (s) => s.action === 'TRANSACTION_REJECTED' || s.status === 'REJECTED'
  );
  const duplicateSteps = stepsSoFar.filter((s) => Boolean(s.details?.idempotency_hit));

  const violations = simulation?.violations || [];
  const hasViolations = violations.length > 0;
  const isNegativeStock = currentAuthStock < 0;

  // Conflict calculation
  const totalDemand = Math.abs(devATotalRequestedDelta) + Math.abs(devBTotalRequestedDelta);
  const hasPotentialConflict = totalDemand > initialStock && totalDemand > 0;
  const shortfall = totalDemand - initialStock;

  // Idle state when nothing selected
  if (!simulation && !scenario) {
    return (
      <div className="sentry-panel rounded-2xl p-6 sm:p-8 border-border bg-surface text-center space-y-6">
        <div className="max-w-md mx-auto space-y-2">
          <div className="w-12 h-12 rounded-xl bg-accent-lime/10 border border-accent-lime/30 flex items-center justify-center mx-auto text-accent-lime">
            <Cpu className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-bold text-txt-primary">Simulation Visualizer Ready</h3>
          <p className="text-xs text-txt-secondary leading-relaxed">
            Select a project scenario and click <strong className="text-txt-primary">Run Simulation</strong> to visualize multi-device operations, delivery order, and conflicts.
          </p>
        </div>

        {onLaunchSimulation && (
          <button
            onClick={onLaunchSimulation}
            className="px-5 py-2.5 rounded-xl bg-accent-lime text-black font-semibold text-xs hover:bg-[#c6e68d] transition-all inline-flex items-center gap-2 shadow-sm"
          >
            <Play className="h-4 w-4" />
            <span>Launch Inventory Benchmark Simulation</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* 1. TOP CONTROL & TIMELINE HEADER */}
      <div className="sentry-panel rounded-2xl p-5 border-border bg-surface space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full border ${
                  simulation
                    ? hasViolations
                      ? 'bg-status-error/10 text-status-error border-status-error/30'
                      : 'bg-accent-lime/10 text-accent-lime border-accent-lime/30'
                    : 'bg-accent-cyan/10 text-accent-cyan border-accent-cyan/30'
                }`}
              >
                {simulation ? (hasViolations ? 'CONFLICT EXPOSED' : 'CLEAN CONVERGENCE') : 'READY TO SIMULATE'}
              </span>
              {simulation && (
                <span className="text-xs text-txt-secondary font-mono">
                  Strategy: <strong className="text-txt-primary">{simulation.strategy_id}</strong> · Seed {simulation.random_seed}
                </span>
              )}
            </div>
            <h3 className="text-base sm:text-lg font-bold text-txt-primary mt-1">
              {scenario?.name || 'Multi-Device Simulation Results'}
            </h3>
          </div>

          {/* Trace Scrubber / Play Controls */}
          {hasTrace && onStepChange && (
            <div className="flex items-center gap-2 bg-surface-elevated border border-border rounded-xl p-1.5 text-xs font-mono">
              <button
                type="button"
                onClick={() => onStepChange(Math.max(0, resolvedIndex - 1))}
                disabled={resolvedIndex <= 0}
                className="p-1.5 rounded-lg hover:bg-surface text-txt-secondary hover:text-txt-primary disabled:opacity-30 transition-colors"
                title="Previous event step"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {onTogglePlay && (
                <button
                  type="button"
                  onClick={onTogglePlay}
                  className="px-3 py-1 rounded-lg bg-accent-lime text-black font-semibold text-xs flex items-center gap-1.5 hover:bg-[#c6e68d] transition-colors"
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{isPlaying ? 'Pause' : 'Replay Trace'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onStepChange(Math.min(trace.length - 1, resolvedIndex + 1))}
                disabled={resolvedIndex >= trace.length - 1}
                className="p-1.5 rounded-lg hover:bg-surface text-txt-secondary hover:text-txt-primary disabled:opacity-30 transition-colors"
                title="Next event step"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <span className="px-2 text-[11px] text-txt-secondary font-semibold">
                Step {resolvedIndex + 1} of {trace.length}
              </span>
            </div>
          )}
        </div>

        {/* 2. EVENT DELIVERY ORDER TIMELINE (Chronological sequence) */}
        <div className="pt-3 border-t border-border">
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-accent-lime" />
              <span className="text-[11px] font-semibold text-txt-primary uppercase tracking-wide">
                Event Delivery Order (Arrival Sequence)
              </span>
              <Tooltip
                term="replay"
                content="Events arrive in deterministic logical clock order determined by network delays and PRNG seed."
              />
            </div>
            {activeStep && (
              <span className="text-[11px] font-mono text-txt-secondary truncate">
                Active: <strong className="text-accent-lime">{activeStep.action}</strong> (T+{activeStep.logical_time})
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
            {(scenario?.event_definitions || []).map((evt, idx) => {
              const isCurrent = activeStep?.event_id === evt.event_id;
              const stepResult = stepsSoFar.find((s) => s.event_id === evt.event_id);
              const isRejected = stepResult?.action === 'TRANSACTION_REJECTED';
              const isAccepted = stepResult?.action === 'ACCEPTED_AND_APPLIED';
              const isDevA = evt.device_id === devA.id;

              return (
                <div
                  key={evt.event_id}
                  onClick={() => {
                    const stepIdx = trace.findIndex((t) => t.event_id === evt.event_id);
                    if (stepIdx >= 0 && onStepChange) onStepChange(stepIdx);
                  }}
                  className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                    isCurrent
                      ? 'border-accent-lime bg-accent-lime/10 ring-1 ring-accent-lime'
                      : isRejected
                      ? 'border-status-error/50 bg-status-error/10 text-status-error'
                      : isAccepted
                      ? 'border-status-success/40 bg-status-success/5 text-txt-primary'
                      : 'border-border bg-surface-elevated text-txt-secondary hover:border-border-bright'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                    <span className="font-bold text-accent-lime">Order #{idx + 1}</span>
                    <span className="text-txt-muted">T+{evt.scheduled_time}</span>
                  </div>
                  <div className="font-semibold text-txt-primary truncate">
                    {isDevA ? devA.name : devB.name}
                  </div>
                  <div className="flex items-center justify-between mt-1 text-[11px] font-mono">
                    <span className="text-txt-secondary">Sale: {Math.abs(evt.payload?.delta || 0)} units</span>
                    {isAccepted ? (
                      <span className="text-status-success font-semibold">Accepted ✓</span>
                    ) : isRejected ? (
                      <span className="text-status-error font-semibold">Rejected ✕</span>
                    ) : (
                      <span className="text-txt-muted">Queued</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. CONFLICT DETECTION BANNER (If concurrent demand exceeds stock) */}
      {hasPotentialConflict && (
        <div
          className={`sentry-panel rounded-2xl p-4 sm:p-5 border transition-all ${
            hasViolations
              ? 'border-status-error/60 bg-status-error/10 text-txt-primary'
              : 'border-accent-lime/40 bg-accent-lime/5 text-txt-primary'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className={`p-2 rounded-xl flex-shrink-0 ${
                  hasViolations ? 'bg-status-error/20 text-status-error' : 'bg-accent-lime/20 text-accent-lime'
                }`}
              >
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-txt-primary flex items-center gap-2">
                  <span>Detected Concurrent Conflict: Over-Allocation</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-surface border border-border">
                    Stock {initialStock} vs Demand {totalDemand}
                  </span>
                </h4>
                <p className="text-xs text-txt-secondary mt-1 leading-relaxed">
                  Both devices sold items offline simultaneously. Device A sold{' '}
                  <strong className="text-txt-primary">{Math.abs(devATotalRequestedDelta)}</strong> items and Device B
                  sold <strong className="text-txt-primary">{Math.abs(devBTotalRequestedDelta)}</strong> items (Total:{' '}
                  <strong className="text-txt-primary">{totalDemand}</strong>), but available inventory is only{' '}
                  <strong className="text-txt-primary">{initialStock}</strong> (Shortfall of {shortfall} units).
                </p>
              </div>
            </div>

            <div className="text-right font-mono flex-shrink-0">
              <div className="text-xs text-txt-muted">Conflict Status</div>
              <div
                className={`text-sm font-bold ${
                  hasViolations ? 'text-status-error' : 'text-status-success'
                }`}
              >
                {hasViolations ? 'INVARIANT VIOLATED' : 'SAFELY RESOLVED'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. VISUAL COMPARISON PANELS: DEVICE A, SYNC ENGINE, FINAL STATE, DEVICE B */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* PANEL 1: DEVICE A OPERATIONS */}
        <div className="sentry-panel rounded-2xl p-4 sm:p-5 border-border bg-surface flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-surface-elevated text-accent-lime">
                  <Smartphone className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold text-xs text-txt-primary">{devA.name}</div>
                  <div className="text-[10px] text-txt-muted">Offline Client 1</div>
                </div>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-status-warning/10 text-status-warning border border-status-warning/30 flex items-center gap-1">
                <WifiOff className="h-2.5 w-2.5" />
                Offline
              </span>
            </div>

            <div className="space-y-2">
              <span className="text-[11px] font-semibold text-txt-secondary uppercase">
                Device A Operations
              </span>
              {devAEvents.length === 0 ? (
                <div className="text-xs text-txt-muted">No operations scheduled</div>
              ) : (
                devAEvents.map((evt) => (
                  <div
                    key={evt.event_id}
                    className="p-2.5 rounded-xl bg-surface-elevated border border-border text-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="font-semibold text-txt-primary">Offline Sale</div>
                      <div className="text-[10px] font-mono text-txt-muted">{evt.operation_id}</div>
                    </div>
                    <span className="font-mono font-bold text-status-warning">
                      {evt.payload?.delta} units
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-border flex items-center justify-between text-xs font-mono">
            <span className="text-txt-muted">Local View Stock:</span>
            <span className="font-bold text-txt-primary">
              {initialStock + devATotalRequestedDelta} units
            </span>
          </div>
        </div>

        {/* PANEL 2: DEVICE B OPERATIONS */}
        <div className="sentry-panel rounded-2xl p-4 sm:p-5 border-border bg-surface flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-surface-elevated text-accent-cyan">
                  <Smartphone className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold text-xs text-txt-primary">{devB.name}</div>
                  <div className="text-[10px] text-txt-muted">Offline Client 2</div>
                </div>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-status-warning/10 text-status-warning border border-status-warning/30 flex items-center gap-1">
                <WifiOff className="h-2.5 w-2.5" />
                Offline
              </span>
            </div>

            <div className="space-y-2">
              <span className="text-[11px] font-semibold text-txt-secondary uppercase">
                Device B Operations
              </span>
              {devBEvents.length === 0 ? (
                <div className="text-xs text-txt-muted">No operations scheduled</div>
              ) : (
                devBEvents.map((evt) => (
                  <div
                    key={evt.event_id}
                    className="p-2.5 rounded-xl bg-surface-elevated border border-border text-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="font-semibold text-txt-primary">Offline Sale</div>
                      <div className="text-[10px] font-mono text-txt-muted">{evt.operation_id}</div>
                    </div>
                    <span className="font-mono font-bold text-status-warning">
                      {evt.payload?.delta} units
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-border flex items-center justify-between text-xs font-mono">
            <span className="text-txt-muted">Local View Stock:</span>
            <span className="font-bold text-txt-primary">
              {initialStock + devBTotalRequestedDelta} units
            </span>
          </div>
        </div>

        {/* PANEL 3: ACCEPTED & REJECTED OPERATIONS */}
        <div className="sentry-panel rounded-2xl p-4 sm:p-5 border-border bg-surface flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-surface-elevated text-accent-lime">
                  <Cpu className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold text-xs text-txt-primary">Sync Engine Decisions</div>
                  <div className="text-[10px] text-txt-muted">Operations Evaluation</div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {/* Accepted operations card */}
              <div className="p-3 rounded-xl bg-status-success/10 border border-status-success/30 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-status-success flex-shrink-0" />
                  <div>
                    <div className="font-bold text-xs text-status-success">Accepted Operations</div>
                    <div className="text-[10px] text-txt-secondary">Applied to authoritative state</div>
                  </div>
                </div>
                <span className="text-lg font-bold font-mono text-status-success">
                  {acceptedSteps.length}
                </span>
              </div>

              {/* Rejected operations card */}
              <div className="p-3 rounded-xl bg-status-error/10 border border-status-error/30 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-status-error flex-shrink-0" />
                  <div>
                    <div className="font-bold text-xs text-status-error">Rejected Operations</div>
                    <div className="text-[10px] text-txt-secondary">Prevented rule violations</div>
                  </div>
                </div>
                <span className="text-lg font-bold font-mono text-status-error">
                  {rejectedSteps.length}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-border flex items-center justify-between text-xs font-mono">
            <span className="text-txt-muted">Deduplicated (Retries):</span>
            <span className="font-bold text-accent-cyan">{duplicateSteps.length}</span>
          </div>
        </div>

        {/* PANEL 4: FINAL APPLICATION STATE */}
        <div
          className={`sentry-panel rounded-2xl p-4 sm:p-5 border flex flex-col justify-between space-y-4 ${
            isNegativeStock || hasViolations
              ? 'border-status-error/50 bg-status-error/5'
              : 'border-accent-lime/40 bg-accent-lime/5'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <div className="flex items-center gap-2">
                <div
                  className={`p-1.5 rounded-lg bg-surface-elevated ${
                    hasViolations ? 'text-status-error' : 'text-accent-lime'
                  }`}
                >
                  <Server className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold text-xs text-txt-primary">Final Application State</div>
                  <div className="text-[10px] text-txt-muted">Authoritative Server Truth</div>
                </div>
              </div>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                  hasViolations
                    ? 'bg-status-error text-white'
                    : 'bg-accent-lime text-black'
                }`}
              >
                {hasViolations ? 'VIOLATION' : 'VALID'}
              </span>
            </div>

            <div className="text-center py-3 bg-surface/70 rounded-xl border border-border space-y-1">
              <span className="text-[10px] font-mono uppercase text-txt-muted">
                Final Authoritative Stock (P101)
              </span>
              <div
                className={`text-3xl font-extrabold font-mono ${
                  isNegativeStock
                    ? 'text-status-error animate-pulse'
                    : hasViolations
                    ? 'text-status-warning'
                    : 'text-accent-lime'
                }`}
              >
                {currentAuthStock}
              </div>
              <div className="text-[11px] text-txt-secondary font-mono">
                Initial: {initialStock} units
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-border flex items-center justify-between text-xs font-mono">
            <span className="text-txt-muted">Invariant Status:</span>
            <span
              className={`font-bold ${
                hasViolations ? 'text-status-error' : 'text-status-success'
              }`}
            >
              {hasViolations ? `${violations.length} broken` : 'Rule Preserved ✓'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
