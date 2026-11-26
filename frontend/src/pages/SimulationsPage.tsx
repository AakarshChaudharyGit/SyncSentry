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
      // Fetch full event timeline trace
      const traceRes = await api.getSimulationEvents(res.id);
      setTrace(traceRes.trace);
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
      alert('Replay failed: ' + err.message);
    } finally {
      setRunning(false);
    }
  };

  const currentScenario = scenarios.find((s) => s.id === scenarioId);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Simulation Workspace</h2>
          <p className="text-sm text-txt-secondary mt-1">
            Execute deterministic multi-device simulations, test conflict-resolution strategies, and inspect state transitions.
          </p>
        </div>
        <div className="flex space-x-3">
          {simulation && (
            <button
              onClick={handleReplay}
              disabled={running}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-card hover:bg-surface border border-[#1B2632] text-xs font-semibold text-txt-secondary hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5 text-accent-secondary" />
              <span>Exact Replay</span>
            </button>
          )}
          <button
            onClick={handleRunSimulation}
            disabled={running || !scenarioId}
            className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-accent-primary text-background text-xs font-bold hover:bg-accent-primary/90 disabled:opacity-50 shadow-md shadow-accent-primary/10"
          >
            <Play className={`h-3.5 w-3.5 ${running ? 'animate-spin' : ''}`} />
            <span>{running ? 'Simulating Interleavings...' : 'Run Simulation'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-status-error/10 border border-status-error/30 text-status-error text-xs flex items-center space-x-2">
          <AlertTriangle className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Configuration Controls Bar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5 rounded-xl bg-card border border-[#1B2632]">
        <div>
          <label className="block text-xs font-medium text-txt-secondary mb-1.5">Selected Scenario</label>
          <select
            value={scenarioId || ''}
            onChange={(e) => setScenarioId(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-surface border border-[#2D3D4E] text-white text-sm focus:outline-none focus:border-accent-primary"
          >
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.category})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-txt-secondary mb-1.5">Synchronization Strategy</label>
          <select
            value={strategyId}
            onChange={(e) => setStrategyId(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-surface border border-[#2D3D4E] text-white text-sm focus:outline-none focus:border-accent-primary"
          >
            <option value="validated_transactional">Validated Transactional Processing (Accept / Reject)</option>
            <option value="unsafe_additive">Unsafe Additive Merge (Causes Negative Inventory)</option>
            <option value="naive_lww">Naive Last-Write-Wins (Snapshot Overwrite / Lost Update)</option>
            <option value="idempotent_wrapper">Idempotent Processing Ledger (Duplicate Protection)</option>
          </select>
        </div>
      </div>

      {/* State Inspection Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Authoritative State */}
        <div className="p-5 rounded-xl bg-card border border-[#1B2632]">
          <div className="flex items-center space-x-2 mb-3">
            <Server className="h-4 w-4 text-accent-primary" />
            <h3 className="font-semibold text-white text-sm">Authoritative Server State</h3>
          </div>
          <div className="p-4 rounded-lg bg-surface/60 border border-[#2D3D4E] space-y-2 font-mono text-xs">
            <div className="flex justify-between">
              <span className="text-txt-muted">Product ID:</span>
              <span className="text-white">P101 (Laptop)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-txt-muted">Initial Stock:</span>
              <span className="text-txt-secondary">
                {currentScenario?.initial_state?.products?.P101?.stock ?? 10}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#2D3D4E] pt-2">
              <span className="text-txt-muted font-bold">Current Authoritative:</span>
              <span className={`text-base font-bold ${
                (simulation?.final_state?.products?.P101?.stock ?? 10) < 0
                  ? 'text-status-error'
                  : 'text-accent-primary'
              }`}>
                {simulation?.final_state?.products?.P101?.stock ?? (currentScenario?.initial_state?.products?.P101?.stock ?? 10)}
              </span>
            </div>
          </div>
        </div>

        {/* Offline Devices */}
        <div className="p-5 rounded-xl bg-card border border-[#1B2632] lg:col-span-2">
          <div className="flex items-center space-x-2 mb-3">
            <Smartphone className="h-4 w-4 text-accent-secondary" />
            <h3 className="font-semibold text-white text-sm">Offline Devices & Local Views</h3>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-lg bg-surface/60 border border-[#2D3D4E]">
              <div className="flex items-center justify-between text-xs font-semibold text-white">
                <span>Device A (Field Store)</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-accent-secondary/10 text-accent-secondary">Offline Sale: -7</span>
              </div>
              <p className="text-[11px] text-txt-muted mt-1">Local View: 10 - 7 = 3</p>
              <div className="mt-2 text-[10px] text-txt-muted">Status: {simulation ? 'Reconciled' : 'LOCAL_PENDING'}</div>
            </div>

            <div className="p-3.5 rounded-lg bg-surface/60 border border-[#2D3D4E]">
              <div className="flex items-center justify-between text-xs font-semibold text-white">
                <span>Device B (Warehouse)</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-accent-secondary/10 text-accent-secondary">Offline Sale: -5</span>
              </div>
              <p className="text-[11px] text-txt-muted mt-1">Local View: 10 - 5 = 5</p>
              <div className="mt-2 text-[10px] text-txt-muted">Status: {simulation ? 'Reconciled' : 'LOCAL_PENDING'}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Outcome Verdict Bar */}
      {simulation && (
        <div className={`p-4 rounded-xl border flex items-center justify-between ${
          simulation.violations.length > 0
            ? 'bg-status-error/10 border-status-error/40 text-status-error'
            : 'bg-status-success/10 border-status-success/40 text-status-success'
        }`}>
          <div className="flex items-center space-x-3">
            {simulation.violations.length > 0 ? (
              <XCircle className="h-6 w-6 flex-shrink-0" />
            ) : (
              <CheckCircle2 className="h-6 w-6 flex-shrink-0" />
            )}
            <div>
              <span className="font-bold text-sm">
                Convergence Verdict: {simulation.convergence_result?.replace(/_/g, ' ').toUpperCase()}
              </span>
              <p className="text-xs opacity-90 mt-0.5">
                {simulation.violations.length > 0
                  ? `Detected ${simulation.violations.length} consistency violations under strategy '${simulation.strategy_id}'.`
                  : `All approved invariants satisfied. Final authoritative stock is ${simulation.final_state?.products?.P101?.stock}.`}
              </p>
            </div>
          </div>
          <span className="text-xs px-2.5 py-1 rounded bg-black/20 font-mono">
            Seed: {simulation.random_seed}
          </span>
        </div>
      )}

      {/* Step-by-Step Event Timeline */}
      <div className="p-6 rounded-xl bg-card border border-[#1B2632] space-y-4">
        <h3 className="text-base font-semibold text-white flex items-center space-x-2">
          <Layers className="h-4 w-4 text-accent-primary" />
          <span>Deterministic Event Execution Trace ({trace.length} Steps)</span>
        </h3>

        {trace.length === 0 ? (
          <div className="text-center py-10 border border-dashed border-[#1B2632] rounded-lg text-txt-muted text-xs">
            Run a simulation to generate and inspect the step-by-step event lifecycle trace.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface/60 text-txt-muted uppercase font-mono text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">Step</th>
                  <th className="py-2.5 px-3">Device</th>
                  <th className="py-2.5 px-3">Operation ID</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Result / Explanation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1B2632]">
                {trace.map((step) => {
                  const isAccepted = step.action.includes('ACCEPTED');
                  const isRejected = step.action.includes('REJECTED');
                  return (
                    <tr key={step.step} className="hover:bg-surface/30 font-mono">
                      <td className="py-2.5 px-3 font-semibold text-white">#{step.step}</td>
                      <td className="py-2.5 px-3 text-txt-secondary">{step.device_id}</td>
                      <td className="py-2.5 px-3 text-accent-secondary">{step.operation_id}</td>
                      <td className="py-2.5 px-3 text-txt-primary">{step.action}</td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          isAccepted
                            ? 'bg-status-success/10 text-status-success'
                            : isRejected
                            ? 'bg-status-error/10 text-status-error'
                            : 'bg-surface text-txt-muted'
                        }`}>
                          {step.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-txt-secondary font-sans text-xs max-w-xs truncate">
                        {step.explanation || JSON.stringify(step.details)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
