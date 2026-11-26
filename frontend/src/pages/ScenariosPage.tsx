import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Scenario } from '../types';
import { GitFork, Plus, Play, Clock, Smartphone, Layers, CheckCircle2 } from 'lucide-react';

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
      setMsg(`Scenario '${created.name}' generated successfully.`);
    } catch (err: any) {
      alert('Failed to generate scenario: ' + err.message);
    } finally {
      setGenerating(false);
    }
  };

  if (!selectedProjectId) {
    return (
      <div className="p-12 text-center border border-dashed border-[#1B2632] rounded-xl bg-card">
        <GitFork className="h-10 w-10 text-txt-muted mx-auto mb-3" />
        <h3 className="text-base font-semibold text-white">No Project Selected</h3>
        <p className="text-xs text-txt-muted mt-1">Please select an active project to generate and inspect synchronization scenarios.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">Scenario Generator</h2>
        <p className="text-sm text-txt-secondary mt-1">
          Configure multi-device offline synchronization scenarios, event interleavings, and network delivery orders.
        </p>
      </div>

      {msg && (
        <div className="p-3.5 rounded-lg bg-status-success/10 border border-status-success/30 text-status-success text-xs flex items-center space-x-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>{msg}</span>
        </div>
      )}

      {/* Generator Configuration Panel */}
      <div className="p-5 rounded-xl bg-card border border-[#1B2632] space-y-4">
        <h3 className="text-base font-semibold text-white flex items-center space-x-2">
          <Layers className="h-4 w-4 text-accent-primary" />
          <span>Scenario Templates</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div
            onClick={() => setTemplate('concurrent_sales_conflict')}
            className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
              template === 'concurrent_sales_conflict'
                ? 'bg-accent-primary/10 border-accent-primary text-white'
                : 'bg-surface/50 border-[#2D3D4E] text-txt-secondary hover:border-[#3E5168]'
            }`}
          >
            <span className="font-bold text-sm block">1. Concurrent Sales Conflict</span>
            <span className="text-xs text-txt-muted mt-1 block">V3.1 Inventory Primary Demo: Stock 10, Device A sells 7, Device B sells 5.</span>
          </div>

          <div
            onClick={() => setTemplate('duplicate_delivery_retry')}
            className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
              template === 'duplicate_delivery_retry'
                ? 'bg-accent-primary/10 border-accent-primary text-white'
                : 'bg-surface/50 border-[#2D3D4E] text-txt-secondary hover:border-[#3E5168]'
            }`}
          >
            <span className="font-bold text-sm block">2. Duplicate Delivery & Retry</span>
            <span className="text-xs text-txt-muted mt-1 block">Network duplicate delivery without duplicate business effect.</span>
          </div>

          <div
            onClick={() => setTemplate('causal_ordering_delay')}
            className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
              template === 'causal_ordering_delay'
                ? 'bg-accent-primary/10 border-accent-primary text-white'
                : 'bg-surface/50 border-[#2D3D4E] text-txt-secondary hover:border-[#3E5168]'
            }`}
          >
            <span className="font-bold text-sm block">3. Causal Dependency Delay</span>
            <span className="text-xs text-txt-muted mt-1 block">Child operations arriving prior to required causal precursors.</span>
          </div>
        </div>

        {template === 'concurrent_sales_conflict' && (
          <div className="grid grid-cols-3 gap-4 pt-2">
            <div>
              <label className="block text-xs font-medium text-txt-secondary mb-1">Initial Authoritative Stock</label>
              <input
                type="number"
                value={initialStock}
                onChange={(e) => setInitialStock(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-1.5 rounded-lg bg-surface border border-[#2D3D4E] text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-txt-secondary mb-1">Device A Offline Sale</label>
              <input
                type="number"
                value={saleA}
                onChange={(e) => setSaleA(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-1.5 rounded-lg bg-surface border border-[#2D3D4E] text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-txt-secondary mb-1">Device B Offline Sale</label>
              <input
                type="number"
                value={saleB}
                onChange={(e) => setSaleB(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-1.5 rounded-lg bg-surface border border-[#2D3D4E] text-white text-sm"
              />
            </div>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-accent-primary text-background font-semibold text-xs hover:bg-accent-primary/90 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{generating ? 'Generating...' : 'Generate Conflict Scenario'}</span>
          </button>
        </div>
      </div>

      {/* Generated Scenarios List */}
      <div className="space-y-3">
        <h3 className="text-base font-semibold text-white">Available Scenarios ({scenarios.length})</h3>
        {scenarios.map((s) => (
          <div
            key={s.id}
            className="p-5 rounded-xl bg-card border border-[#1B2632] hover:border-[#2D3D4E] transition-all flex items-center justify-between"
          >
            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                <span className="font-semibold text-white text-base">{s.name}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-surface text-accent-secondary uppercase">
                  {s.category}
                </span>
              </div>
              <p className="text-xs text-txt-secondary">{s.description}</p>
              <div className="flex items-center space-x-4 text-xs text-txt-muted pt-1">
                <span>Devices: {s.device_definitions?.length || 2}</span>
                <span>Events: {s.event_definitions?.length || 2}</span>
                <span>Initial Stock: {s.initial_state?.products?.P101?.stock ?? 10}</span>
              </div>
            </div>

            <button
              onClick={() => onSelectScenario(s.id)}
              className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-surface hover:bg-[#2D3D4E] text-txt-primary hover:text-white text-xs font-semibold"
            >
              <Play className="h-3 w-3 text-accent-primary" />
              <span>Simulate in Workspace →</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
