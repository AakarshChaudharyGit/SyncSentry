import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Scenario, SimulationRun, SimulationTraceStep } from '../types';
import {
  PlaySquare,
  Play,
  RotateCcw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Smartphone,
  Server,
  Layers,
  ArrowRight,
  Cpu,
  Clock,
  Radio,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  X,
  ShieldAlert,
} from 'lucide-react';

interface SimulationsPageProps {
  selectedProjectId: string | null;
  selectedScenarioId: string | null;
}

export const SimulationsPage: React.FC<SimulationsPageProps> = ({
  selectedProjectId,
  selectedScenarioId,
}) => {
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [scenarioId, setScenarioId] = useState<string | null>(selectedScenarioId);
  const [strategyId, setStrategyId] = useState<string>('validated_transactional');
  const [running, setRunning] = useState(false);
  const [simulation, setSimulation] = useState<SimulationRun | null>(null);
  const [trace, setTrace] = useState<SimulationTraceStep[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selectedStep, setSelectedStep] = useState<number | null>(null);

  useEffect(() => {
    if (selectedProjectId) {
      api.getScenarios(selectedProjectId).then((res) => {
        setScenarios(res.items);
        if (res.items.length > 0 && !scenarioId) {
          setScenarioId(res.items[0].id);
        }
      });
    }
  }, [selectedProjectId]);

  useEffect(() => {
    if (selectedScenarioId) {
      setScenarioId(selectedScenarioId);
    }
  }, [selectedScenarioId]);

  const handleRunSimulation = async () => {
    if (!scenarioId) return;
    setRunning(true);
    setError(null);
    try {
      const res = await api.runSimulation(scenarioId, strategyId, 42);
      setSimulation(res);
      const traceRes = await api.getSimulationEvents(res.id);
      setTrace(traceRes.trace);
      if (traceRes.trace.length > 0) {
        setSelectedStep(traceRes.trace[0].step);
      }
    } catch (err: any) {
      setError(err.message || 'Simulation execution failed.');
    } finally {
      setRunning(false);
    }
  };

  const handleReplay = async () => {
    if (!simulation) return;
    setRunning(true);
    try {
      const replayRes = await api.replaySimulation(simulation.id);
      setSimulation(replayRes);
      const traceRes = await api.getSimulationEvents(replayRes.id);
      setTrace(traceRes.trace);
    } catch (err: any) {
      alert('Exact replay verification failed: ' + err.message);
    } finally {
      setRunning(false);
    }
  };

  const currentScenario = scenarios.find((s) => s.id === scenarioId);
  const initialStock = currentScenario?.initial_state?.products?.P101?.stock ?? 10;
  const currentAuthoritativeStock = simulation?.final_state?.products?.P101?.stock ?? initialStock;
  const isCorrupted = currentAuthoritativeStock < 0;

  return (
    <div className="space-y-6">
      {/* Header and Replay Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center space-x-2">
            <span className="cyber-tag text-accent-lime">DISCRETE-EVENT ENGINE</span>
            <span className="text-xs font-mono text-txt-muted">· DETERMINISTIC WORKSPACE</span>
          </div>
          <h2 className="text-2xl font-display font-bold text-white tracking-tight mt-1">
            Multi-Device Concurrency Simulation
          </h2>
        </div>

        <div className="flex items-center space-x-3">
          {simulation && (
            <button
              onClick={handleReplay}
              disabled={running}
              className="cyber-panel px-4 py-2 rounded-lg bg-surface-elevated text-xs font-tech font-bold text-accent-cyan hover:border-accent-cyan transition-all flex items-center space-x-1.5"
              title="Execute bit-identical deterministic replay"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>EXACT REPLAY (SEED 42)</span>
            </button>
          )}

          <button
            onClick={handleRunSimulation}
            disabled={running || !scenarioId}
            className="px-5 py-2 rounded-lg bg-accent-lime text-black font-tech font-bold text-xs hover:bg-[#d6ff70] hover:shadow-glow-lime transition-all flex items-center space-x-2 disabled:opacity-50"
          >
            <Play className={`h-3.5 w-3.5 ${running ? 'animate-spin' : ''}`} />
            <span>{running ? 'PROCESSING INTERLEAVINGS...' : 'RUN SIMULATION'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-status-error/10 border border-status-error/30 text-status-error text-xs font-mono flex items-center space-x-2">
          <AlertTriangle className="h-4 w-4 flex-shrink-0" />
          <span>ERROR: {error}</span>
        </div>
      )}

      {/* Control Selector Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 cyber-panel p-4 rounded-xl">
        <div>
          <label className="block cyber-tag text-txt-muted mb-1.5">ACTIVE SCENARIO</label>
          <select
            value={scenarioId || ''}
            onChange={(e) => setScenarioId(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-surface-elevated border border-border text-white text-xs font-mono focus:border-accent-lime focus:outline-none"
          >
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.category.toUpperCase()})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block cyber-tag text-txt-muted mb-1.5">SYNCHRONIZATION STRATEGY</label>
          <select
            value={strategyId}
            onChange={(e) => setStrategyId(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-surface-elevated border border-border text-white text-xs font-mono focus:border-accent-lime focus:outline-none"
          >
            <option value="validated_transactional">Validated Transactional (Atomic Acceptance / Rejection)</option>
            <option value="unsafe_additive">Unsafe Additive Merge (Blind Addition · Exposes Negative Stock)</option>
            <option value="naive_lww">Naive Last-Write-Wins (Snapshot Overwrite · Exposes Lost Update)</option>
            <option value="idempotent_wrapper">Idempotent Processing Ledger (Duplicate Delivery Safe)</option>
          </select>
        </div>
      </div>

      {/* SIGNATURE COMPONENT B: MULTI-DEVICE NODE ARCHITECTURE VISUALIZATION */}
      <div className="cyber-panel p-6 rounded-xl border border-border relative overflow-hidden bg-gradient-to-b from-surface to-background">
        <div className="flex items-center justify-between pb-4 border-b border-border/80">
          <div className="flex items-center space-x-2">
            <Radio className="h-4 w-4 text-accent-lime animate-pulse" />
            <span className="cyber-tag text-white font-bold">TOPOLOGICAL NODE TOPOLOGY</span>
          </div>
          <div className="flex items-center space-x-3 text-xs font-mono text-txt-muted">
            <span>NETWORK: SIMULATED ASYNCHRONOUS</span>
            <span>·</span>
            <span className="text-accent-cyan">PRODUCT P101 (LAPTOP)</span>
          </div>
        </div>

        {/* Nodes Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 items-center">
          {/* Node 1: Device A */}
          <div className="cyber-panel p-5 rounded-xl bg-surface-elevated/70 border border-border relative neo-corner">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Smartphone className="h-4 w-4 text-accent-cyan" />
                <span className="font-tech font-bold text-white text-sm">DEVICE A (FIELD)</span>
              </div>
              <span className="cyber-tag px-1.5 py-0.5 rounded bg-accent-cyan/10 text-accent-cyan border border-accent-cyan/30 text-[9px]">
                OFFLINE
              </span>
            </div>

            <div className="mt-4 p-3 rounded-lg bg-surface border border-border font-mono text-xs space-y-1">
              <div className="flex justify-between text-txt-muted">
                <span>Offline Intent:</span>
                <span className="text-status-error font-bold">-7 Laptops</span>
              </div>
              <div className="flex justify-between text-txt-muted">
                <span>Local Stock View:</span>
                <span className="text-white font-bold">3 Laptops</span>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-[10px] font-mono text-txt-muted">
              <span>Status:</span>
              <span className="text-accent-cyan font-bold">{simulation ? 'RECONCILED' : 'LOCAL_PENDING'}</span>
            </div>
          </div>

          {/* Central Authoritative Node */}
          <div className={`cyber-panel p-6 rounded-xl relative ${
            isCorrupted
              ? 'bg-status-error/10 border-status-error shadow-glow-error'
              : 'bg-surface-elevated border-accent-lime shadow-glow-lime'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Server className={`h-4 w-4 ${isCorrupted ? 'text-status-error' : 'text-accent-lime'}`} />
                <span className="font-tech font-bold text-white text-sm">AUTHORITATIVE SERVER</span>
              </div>
              <span className={`cyber-tag px-2 py-0.5 rounded text-[9px] ${
                isCorrupted
                  ? 'bg-status-error text-white font-bold'
                  : 'bg-accent-lime/10 text-accent-lime border border-accent-lime/30'
              }`}>
                {isCorrupted ? 'CORRUPTED' : 'COMMITTED'}
              </span>
            </div>

            <div className="mt-4 text-center py-2">
              <span className="cyber-tag text-txt-muted text-[10px] block">AUTHORITATIVE STOCK</span>
              <div className={`text-4xl lg:text-5xl font-mono font-extrabold tracking-tight mt-1 ${
                isCorrupted ? 'text-status-error' : 'text-accent-lime'
              }`}>
                {currentAuthoritativeStock}
              </div>
              <span className="text-[11px] font-mono text-txt-muted block mt-1">
                Initial: {initialStock} Laptops
              </span>
            </div>

            <div className="mt-3 pt-3 border-t border-border flex items-center justify-between text-[10px] font-mono">
              <span className="text-txt-muted">Active Strategy:</span>
              <span className="text-white font-bold">{strategyId.toUpperCase()}</span>
            </div>
          </div>

          {/* Node 2: Device B */}
          <div className="cyber-panel p-5 rounded-xl bg-surface-elevated/70 border border-border relative neo-corner">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Smartphone className="h-4 w-4 text-accent-violet" />
                <span className="font-tech font-bold text-white text-sm">DEVICE B (WAREHOUSE)</span>
              </div>
              <span className="cyber-tag px-1.5 py-0.5 rounded bg-accent-violet/10 text-accent-violet border border-accent-violet/30 text-[9px]">
                OFFLINE
              </span>
            </div>

            <div className="mt-4 p-3 rounded-lg bg-surface border border-border font-mono text-xs space-y-1">
              <div className="flex justify-between text-txt-muted">
                <span>Offline Intent:</span>
                <span className="text-status-error font-bold">-5 Laptops</span>
              </div>
              <div className="flex justify-between text-txt-muted">
                <span>Local Stock View:</span>
                <span className="text-white font-bold">5 Laptops</span>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-[10px] font-mono text-txt-muted">
              <span>Status:</span>
              <span className="text-accent-violet font-bold">{simulation ? 'RECONCILED' : 'LOCAL_PENDING'}</span>
            </div>
          </div>
        </div>

        {/* Verdict Banner */}
        {simulation && (
          <div className={`mt-6 p-4 rounded-lg border flex items-center justify-between ${
            simulation.violations.length > 0
              ? 'bg-status-error/10 border-status-error/40 text-status-error'
              : 'bg-status-success/10 border-status-success/40 text-status-success'
          }`}>
            <div className="flex items-center space-x-3">
              {simulation.violations.length > 0 ? (
                <XCircle className="h-5 w-5 flex-shrink-0" />
              ) : (
                <CheckCircle2 className="h-5 w-5 flex-shrink-0" />
              )}
              <div>
                <span className="font-tech font-bold text-xs uppercase tracking-wider block">
                  CONVERGENCE OUTCOME: {simulation.convergence_result?.replace(/_/g, ' ')}
                </span>
                <p className="text-xs font-sans text-txt-secondary mt-0.5">
                  {simulation.violations.length > 0
                    ? `Detected ${simulation.violations.length} invariant violation(s). Broken rule: ${simulation.violations[0].rule_id}.`
                    : `State converged cleanly. All transactions processed with zero consistency anomalies.`}
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-1 rounded bg-black/30">
              TRACE STEPS: {trace.length}
            </span>
          </div>
        )}
      </div>

      {/* SIGNATURE COMPONENT A: CONNECTED EVENT EXECUTION TIMELINE */}
      <div className="cyber-panel p-6 rounded-xl">
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div>
            <span className="cyber-tag text-txt-muted block">LIFECYCLE STATE MACHINE</span>
            <h3 className="text-lg font-tech font-bold text-white">Event Execution Trace ({trace.length} Steps)</h3>
          </div>
          <span className="text-xs font-mono text-txt-muted">ORDERED: LOGICAL CLOCK · STABLE TIEBREAK</span>
        </div>

        {trace.length === 0 ? (
          <div className="py-12 text-center text-txt-muted font-mono text-xs border border-dashed border-border rounded-lg mt-4">
            Click 'RUN SIMULATION' to generate the step-by-step event lifecycle timeline.
          </div>
        ) : (
          <div className="mt-6 space-y-3 relative before:absolute before:inset-y-0 before:left-[19px] before:w-[2px] before:bg-border">
            {trace.map((step) => {
              const isAccepted = step.action.includes('ACCEPTED') || step.status === 'ACCEPTED' || step.status === 'APPLIED';
              const isRejected = step.action.includes('REJECTED') || step.status === 'REJECTED';
              const isSelected = selectedStep === step.step;

              return (
                <div
                  key={step.step}
                  onClick={() => setSelectedStep(step.step)}
                  className={`relative flex items-start space-x-4 p-3.5 rounded-lg border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-surface-elevated border-accent-lime shadow-glow-lime/10'
                      : 'bg-surface-subtle hover:bg-surface-elevated/70 border-border/80'
                  }`}
                >
                  {/* Timeline Pulse Node */}
                  <div className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center font-mono font-bold text-xs border flex-shrink-0 ${
                    isAccepted
                      ? 'bg-accent-lime/20 border-accent-lime text-accent-lime shadow-glow-lime'
                      : isRejected
                      ? 'bg-status-error/20 border-status-error text-status-error'
                      : 'bg-surface-elevated border-border text-txt-muted'
                  }`}>
                    {isAccepted ? <Check className="h-3.5 w-3.5" /> : isRejected ? <X className="h-3.5 w-3.5" /> : step.step}
                  </div>

                  {/* Step Body */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <span className="font-tech font-bold text-white text-xs tracking-wide">{step.action}</span>
                        <span className="cyber-tag text-[9px] px-1.5 py-0.2 rounded bg-surface border border-border text-txt-muted">
                          {step.device_id}
                        </span>
                        <span className="font-mono text-[10px] text-accent-cyan">
                          {step.operation_id}
                        </span>
                      </div>

                      <div className="flex items-center space-x-2">
                        <span className={`cyber-tag text-[9px] px-2 py-0.5 rounded ${
                          isAccepted
                            ? 'bg-accent-lime/10 text-accent-lime border border-accent-lime/30'
                            : isRejected
                            ? 'bg-status-error/10 text-status-error border border-status-error/30'
                            : 'bg-surface-elevated text-txt-muted border border-border'
                        }`}>
                          {step.status}
                        </span>
                        <span className="font-mono text-[10px] text-txt-muted">T+{step.logical_time}</span>
                      </div>
                    </div>

                    <p className="text-xs text-txt-secondary mt-1 font-sans">
                      {step.explanation || JSON.stringify(step.details)}
                    </p>

                    {isSelected && (
                      <div className="mt-3 p-3 rounded bg-surface border border-border/80 grid grid-cols-2 gap-4 font-mono text-[11px]">
                        <div>
                          <span className="text-txt-muted block text-[10px]">PREVIOUS STATE</span>
                          <span className="text-txt-secondary truncate block">
                            {JSON.stringify(step.previous_state || {})}
                          </span>
                        </div>
                        <div>
                          <span className="text-txt-muted block text-[10px]">RESULTING STATE</span>
                          <span className="text-accent-lime font-bold truncate block">
                            {JSON.stringify(step.resulting_state || {})}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
