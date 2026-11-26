import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Scenario } from '../types';
import { GitFork, Plus, Play, Sparkles, AlertCircle, CheckCircle2, Sliders, Cpu, Activity, ArrowRight } from 'lucide-react';

interface ScenariosPageProps {
  selectedProjectId: string | null;
  onSelectScenario: (scenarioId: string) => void;
}

export const ScenariosPage: React.FC<ScenariosPageProps> = ({ selectedProjectId, onSelectScenario }) => {
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [loading, setLoading] = useState(true);
  const [template, setTemplate] = useState('concurrent_sales_conflict');
  const [initialStock, setInitialStock] = useState(10);
  const [saleA, setSaleA] = useState(7);
  const [saleB, setSaleB] = useState(5);
  const [generating, setGenerating] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const loadScenarios = async () => {
    if (!selectedProjectId) return;
    setLoading(true);
    try {
      const res = await api.getScenarios(selectedProjectId);
      setScenarios(res.items);
    } catch (err: any) {
      alert('Failed to load scenarios: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadScenarios();
  }, [selectedProjectId]);

  const handleGenerate = async () => {
    if (!selectedProjectId) return;
    setGenerating(true);
    setMsg(null);
    try {
      const created = await api.generateScenario(selectedProjectId, template, {
        initial_stock: initialStock,
        sale_a: saleA,
        sale_b: saleB,
      });
      await loadScenarios();
      setMsg(`Scenario '${created.name}' synthesized and registered.`);
    } catch (err: any) {
      alert('Failed to generate scenario: ' + err.message);
    } finally {
      setGenerating(false);
    }
  };

  if (!selectedProjectId) {
    return (
      <div className="p-16 text-center border border-dashed border-white/10 rounded-2xl bg-midnight-surface/50 backdrop-blur-md max-w-xl mx-auto my-12">
        <div className="w-14 h-14 rounded-xl bg-accent-violet/10 border border-accent-violet/20 flex items-center justify-center mx-auto mb-4 text-accent-violet">
          <GitFork className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-display font-semibold text-white tracking-wide">No Active Workspace Selected</h3>
        <p className="text-xs text-text-secondary mt-2 leading-relaxed">
          Please select or import a target workspace in the Project Explorer to synthesize and execute multi-device synchronization interleavings.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Editorial Header */}
      <div className="border-b border-white/5 pb-6">
        <div className="flex items-center space-x-2 text-[10px] font-mono uppercase tracking-widest text-accent-cyan mb-2">
          <Sliders className="h-3 w-3" />
          <span>// SCENARIO SYNTHESIZER & INTERLEAVING CONFIGURATOR</span>
        </div>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight">
              Synchronization Scenarios
            </h1>
            <p className="text-xs text-text-secondary mt-1 max-w-2xl leading-relaxed">
              Synthesize offline multi-device network interleavings, race conditions, causal delivery lags, and split-brain transactions.
            </p>
          </div>
          <div className="flex items-center space-x-3 text-xs font-mono">
            <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-text-secondary flex items-center space-x-2">
              <span className="w-1.5 h-1.5 rounded-full bg-accent-lime animate-pulse" />
              <span>INTERLEAVING ENGINE READY</span>
            </span>
          </div>
        </div>
      </div>

      {msg && (
        <div className="p-4 rounded-xl bg-accent-lime/10 border border-accent-lime/30 text-accent-lime text-xs font-mono flex items-center space-x-3 shadow-lg shadow-accent-lime/5">
          <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      {/* Generator Configuration Matrix */}
      <div className="p-6 rounded-2xl bg-midnight-surface/80 border border-white/10 shadow-2xl relative overflow-hidden space-y-6">
        <div className="absolute top-0 right-0 w-80 h-80 bg-accent-lime/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Cpu className="h-4 w-4 text-accent-lime" />
            <span className="text-xs font-mono font-bold tracking-wider text-white uppercase">
              Conflict Vector Template
            </span>
          </div>
          <span className="text-[10px] font-mono text-text-muted">
            SPECIFICATION COMPLIANT: V3.1
          </span>
        </div>

        {/* Template Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div
            onClick={() => setTemplate('concurrent_sales_conflict')}
            className={`p-4 rounded-xl border cursor-pointer transition-all relative ${
              template === 'concurrent_sales_conflict'
                ? 'bg-accent-lime/10 border-accent-lime shadow-lg shadow-accent-lime/10'
                : 'bg-midnight-card/50 border-white/5 hover:border-white/15 text-text-secondary'
            }`}
          >
            {template === 'concurrent_sales_conflict' && (
              <span className="absolute top-3 right-3 text-[9px] font-mono px-2 py-0.5 rounded bg-accent-lime text-background font-bold">
                ACTIVE
              </span>
            )}
            <div className="text-[10px] font-mono text-accent-lime mb-1 uppercase tracking-wider">
              Primary Benchmark
            </div>
            <h4 className="text-sm font-bold text-white mb-1">Concurrent Sales Conflict</h4>
            <p className="text-xs text-text-secondary leading-relaxed">
              Device A and B execute concurrent offline sales exceeding authoritative stock. Exposes naive Last-Write-Wins over-allocation.
            </p>
          </div>

          <div
            onClick={() => setTemplate('duplicate_delivery_retry')}
            className={`p-4 rounded-xl border cursor-pointer transition-all relative ${
              template === 'duplicate_delivery_retry'
                ? 'bg-accent-violet/10 border-accent-violet shadow-lg shadow-accent-violet/10'
                : 'bg-midnight-card/50 border-white/5 hover:border-white/15 text-text-secondary'
            }`}
          >
            {template === 'duplicate_delivery_retry' && (
              <span className="absolute top-3 right-3 text-[9px] font-mono px-2 py-0.5 rounded bg-accent-violet text-background font-bold">
                ACTIVE
              </span>
            )}
            <div className="text-[10px] font-mono text-accent-violet mb-1 uppercase tracking-wider">
              Network Flaky Vector
            </div>
            <h4 className="text-sm font-bold text-white mb-1">Duplicate Delivery & Retry</h4>
            <p className="text-xs text-text-secondary leading-relaxed">
              At-least-once network transmission delivers identical operation twice with backoff retry. Verifies idempotency deduplication.
            </p>
          </div>

          <div
            onClick={() => setTemplate('causal_ordering_delay')}
            className={`p-4 rounded-xl border cursor-pointer transition-all relative ${
              template === 'causal_ordering_delay'
                ? 'bg-accent-cyan/10 border-accent-cyan shadow-lg shadow-accent-cyan/10'
                : 'bg-midnight-card/50 border-white/5 hover:border-white/15 text-text-secondary'
            }`}
          >
            {template === 'causal_ordering_delay' && (
              <span className="absolute top-3 right-3 text-[9px] font-mono px-2 py-0.5 rounded bg-accent-cyan text-background font-bold">
                ACTIVE
              </span>
            )}
            <div className="text-[10px] font-mono text-accent-cyan mb-1 uppercase tracking-wider">
              Asynchronous Latency
            </div>
            <h4 className="text-sm font-bold text-white mb-1">Causal Dependency Delay</h4>
            <p className="text-xs text-text-secondary leading-relaxed">
              Dependent update operations arrive prior to root creation events. Stresses causal DAG resolution and out-of-order buffering.
            </p>
          </div>
        </div>

        {/* Dynamic Parameter Tuning Controls */}
        {template === 'concurrent_sales_conflict' && (
          <div className="p-4 rounded-xl bg-midnight-card/40 border border-white/5 space-y-3">
            <span className="text-[10px] font-mono text-text-muted uppercase tracking-wider block">
              // TELEMETRY PARAMETERS (PRODUCT P101)
            </span>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-mono text-text-secondary mb-1.5">
                  INITIAL_AUTHORITATIVE_STOCK
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={initialStock}
                    onChange={(e) => setInitialStock(parseInt(e.target.value) || 0)}
                    className="w-full px-3.5 py-2 rounded-lg bg-midnight-surface border border-white/10 text-white font-mono text-sm focus:outline-none focus:border-accent-lime transition-all"
                  />
                  <span className="absolute right-3 top-2.5 text-[10px] font-mono text-text-muted">UNITS</span>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-mono text-text-secondary mb-1.5">
                  DEVICE_A_OFFLINE_DECREMENT
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={saleA}
                    onChange={(e) => setSaleA(parseInt(e.target.value) || 0)}
                    className="w-full px-3.5 py-2 rounded-lg bg-midnight-surface border border-white/10 text-white font-mono text-sm focus:outline-none focus:border-accent-lime transition-all"
                  />
                  <span className="absolute right-3 top-2.5 text-[10px] font-mono text-text-muted">UNITS</span>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-mono text-text-secondary mb-1.5">
                  DEVICE_B_OFFLINE_DECREMENT
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={saleB}
                    onChange={(e) => setSaleB(parseInt(e.target.value) || 0)}
                    className="w-full px-3.5 py-2 rounded-lg bg-midnight-surface border border-white/10 text-white font-mono text-sm focus:outline-none focus:border-accent-lime transition-all"
                  />
                  <span className="absolute right-3 top-2.5 text-[10px] font-mono text-text-muted">UNITS</span>
                </div>
              </div>
            </div>
            <div className="text-[11px] text-text-muted font-mono pt-1">
              Deterministic Invariant Condition: <span className="text-accent-lime">Sale A ({saleA}) + Sale B ({saleB}) = {saleA + saleB}</span> vs Stock ({initialStock}) → Deficit of <span className="text-status-error font-bold">{(saleA + saleB) - initialStock} units</span>.
            </div>
          </div>
        )}

        {/* Action Button */}
        <div className="flex items-center justify-between pt-2">
          <div className="text-[11px] font-mono text-text-muted flex items-center space-x-2">
            <Activity className="h-3.5 w-3.5 text-accent-lime" />
            <span>SYNTHESIS LATENCY: &lt;15ms</span>
          </div>

          <button
            onClick={handleGenerate}
            disabled={generating}
            className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-accent-lime text-background font-mono font-bold text-xs hover:bg-accent-lime/90 transition-all shadow-lg shadow-accent-lime/20 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>{generating ? 'SYNTHESIZING SCENARIO...' : 'SYNTHESIZE CONFLICT VECTOR'}</span>
          </button>
        </div>
      </div>

      {/* Available Scenarios Roster */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-display font-bold text-white flex items-center space-x-2">
            <span>Synthesized Scenarios</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-text-secondary">
              {scenarios.length}
            </span>
          </h3>
          <span className="text-xs font-mono text-text-muted">
            CLICK TO EXECUTE IN SIMULATION WORKSPACE
          </span>
        </div>

        {scenarios.length === 0 ? (
          <div className="p-8 text-center rounded-xl bg-midnight-surface/40 border border-white/5 text-xs text-text-muted font-mono">
            No scenario vectors generated yet. Select a template above to synthesize.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {scenarios.map((s) => (
              <div
                key={s.id}
                className="p-5 rounded-2xl bg-midnight-surface/70 border border-white/5 hover:border-accent-lime/40 transition-all group flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center space-x-3">
                    <span className="font-display font-bold text-white text-base group-hover:text-accent-lime transition-colors">
                      {s.name}
                    </span>
                    <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-accent-cyan uppercase">
                      {s.category}
                    </span>
                    <span className="text-[9px] font-mono text-text-muted">
                      ID: {s.id.slice(0, 8)}...
                    </span>
                  </div>
                  <p className="text-xs text-text-secondary leading-relaxed max-w-2xl">
                    {s.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-text-muted pt-1">
                    <span className="px-2 py-0.5 rounded bg-midnight-card border border-white/5">
                      Devices: <span className="text-white">{s.device_definitions?.length || 2}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded bg-midnight-card border border-white/5">
                      Events: <span className="text-white">{s.event_definitions?.length || 2}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded bg-midnight-card border border-white/5">
                      Authoritative Stock: <span className="text-accent-lime">{s.initial_state?.products?.P101?.stock ?? 10}</span>
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => onSelectScenario(s.id)}
                  className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-accent-lime hover:text-background text-text-primary text-xs font-mono font-bold transition-all border border-white/10 hover:border-accent-lime self-start md:self-center"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>SIMULATE NOW</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
