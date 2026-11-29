import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Scenario } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/EmptyState';
import { useToast } from '../components/ui/ToastProvider';
import { preferences, SavedScenarioTemplate } from '../utils/preferences';
import {
  GitFork,
  Plus,
  Play,
  Sliders,
  ArrowRight,
  Layers,
  Smartphone,
  Copy,
  BookmarkPlus,
  Trash2,
  Edit3,
} from 'lucide-react';

interface ScenariosPageProps {
  selectedProjectId: string | null;
  onSelectScenario: (scenarioId: string) => void;
  onNavigate?: (tab: string) => void;
  defaultSeed?: number;
}

export const ScenariosPage: React.FC<ScenariosPageProps> = ({
  selectedProjectId,
  onSelectScenario,
  onNavigate,
  defaultSeed = 42,
}) => {
  const { notify } = useToast();
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'template' | 'custom'>('template');
  const [template, setTemplate] = useState<'concurrent_sales_conflict' | 'duplicate_delivery_retry'>(
    'concurrent_sales_conflict'
  );
  const [initialStock, setInitialStock] = useState(10);
  const [saleA, setSaleA] = useState(7);
  const [saleB, setSaleB] = useState(5);
  const [dupQty, setDupQty] = useState(7);
  const [generating, setGenerating] = useState(false);

  // Saved user templates
  const [savedTemplates, setSavedTemplates] = useState<SavedScenarioTemplate[]>(() =>
    preferences.getSavedTemplates()
  );

  // Custom scenario builder state (with autosave)
  const [customName, setCustomName] = useState<string>(
    () => preferences.getCustomScenarioDraft()?.name || 'Custom Multi-Device Conflict'
  );
  const [customStock, setCustomStock] = useState<number>(
    () => preferences.getCustomScenarioDraft()?.stock ?? 10
  );
  const [customEvents, setCustomEvents] = useState<
    Array<{ device_id: string; operation_id: string; delta: number; scheduled_time: number }>
  >(
    () =>
      preferences.getCustomScenarioDraft()?.events || [
        { device_id: 'device_a', operation_id: 'op_custom_1', delta: -6, scheduled_time: 100 },
        { device_id: 'device_b', operation_id: 'op_custom_2', delta: -6, scheduled_time: 200 },
      ]
  );

  // Autosave custom scenario draft
  useEffect(() => {
    preferences.saveCustomScenarioDraft({
      name: customName,
      stock: customStock,
      events: customEvents,
    });
  }, [customName, customStock, customEvents]);

  const loadScenarios = async () => {
    if (!selectedProjectId) return;
    setLoading(true);
    try {
      const res = await api.getScenarios(selectedProjectId);
      setScenarios(res.items);
    } catch (err: any) {
      notify(err.message || 'Failed to load scenarios', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadScenarios();
  }, [selectedProjectId]);

  const handleGenerateTemplate = async () => {
    if (!selectedProjectId) return;
    setGenerating(true);
    try {
      const params =
        template === 'concurrent_sales_conflict'
          ? { initial_stock: initialStock, sale_a: saleA, sale_b: saleB, random_seed: defaultSeed }
          : { initial_stock: initialStock, sale_quantity: dupQty, random_seed: defaultSeed };
      const created = await api.generateScenario(selectedProjectId, template, params);
      notify(`Scenario '${created.name}' created.`, 'success', 'SCENARIO READY');
      await loadScenarios();
    } catch (err: any) {
      notify(err.message || 'Failed to create scenario', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId || customEvents.length === 0) return;
    setGenerating(true);
    try {
      const uniqueDevices = Array.from(new Set(customEvents.map((ev) => ev.device_id)));
      const created = await api.createScenario(selectedProjectId, {
        name: customName.trim() || 'Custom Scenario',
        description: `Custom ${uniqueDevices.length}-device interleaving with ${customEvents.length} events.`,
        category: 'custom',
        initial_state: { products: { P101: { name: 'Laptop', stock: customStock } } },
        device_definitions: uniqueDevices.map((id) => ({
          id,
          name: id.replace('_', ' ').toUpperCase(),
          initial_state: { stock: customStock },
        })),
        event_definitions: customEvents.map((ev, idx) => ({
          event_id: `evt_custom_${idx + 1}`,
          operation_id: ev.operation_id || `op_custom_${idx + 1}`,
          device_id: ev.device_id,
          scheduled_time: ev.scheduled_time,
          payload: {
            delta: ev.delta,
            quantity: Math.abs(ev.delta),
            local_snapshot: customStock + ev.delta,
          },
        })),
        delivery_schedule: customEvents.map((ev, idx) => ({
          event_id: `evt_custom_${idx + 1}`,
          delivery_time: ev.scheduled_time,
        })),
        configuration: { random_seed: defaultSeed },
        selected_rule_ids: [],
      });
      notify(`Custom scenario '${created.name}' saved.`, 'success');
      await loadScenarios();
    } catch (err: any) {
      notify(err.message || 'Failed to create custom scenario', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedProjectId || !e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const text = evt.target?.result as string;
        const json = JSON.parse(text);
        const imported = await api.importScenarioJson(selectedProjectId, json);
        notify(`Scenario '${imported.name}' validated & imported. Ready for execution.`, 'success', 'SCHEMA VALIDATED');
        await loadScenarios();
      } catch (err: any) {
        notify(err.message || 'Failed to import scenario: validation error', 'error', 'VALIDATION ERROR');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleSyncMentorSuite = async () => {
    if (!selectedProjectId) return;
    try {
      const res = await api.syncMentorSuiteScenarios(selectedProjectId);
      notify(`Synced ${res.imported_count} mentor scenarios (${res.skipped_count} skipped). Ready for execution.`, 'success', 'MENTOR SUITE');
      await loadScenarios();
    } catch (err: any) {
      notify(err.message || 'Failed to sync mentor suite', 'error');
    }
  };

  const handleExecuteAll = async () => {
    if (!selectedProjectId) return;
    try {
      const res = await api.executeAllSupportedScenarios(selectedProjectId);
      notify(`Executed ${res.executed_count} scenarios: ${res.passed_count} passed, ${res.failed_count} invariant violations detected.`, 'success', 'SIMULATION RESULTS');
      await loadScenarios();
    } catch (err: any) {
      notify(err.message || 'Execution failed', 'error');
    }
  };

  const handleDuplicateScenario = async (s: Scenario) => {
    if (!selectedProjectId) return;
    try {
      const created = await api.createScenario(selectedProjectId, {
        name: `${s.name} (Copy)`,
        description: s.description || 'Duplicated scenario configuration.',
        category: s.category || 'custom',
        initial_state: s.initial_state,
        device_definitions: s.device_definitions,
        event_definitions: s.event_definitions,
        delivery_schedule: s.delivery_schedule,
        configuration: s.configuration || { random_seed: defaultSeed },
        selected_rule_ids: s.selected_rule_ids || [],
      });
      notify(`Duplicated '${s.name}' as '${created.name}'.`, 'success', 'SCENARIO DUPLICATED');
      await loadScenarios();
    } catch (err: any) {
      notify(err.message || 'Failed to duplicate scenario', 'error');
    }
  };

  const handleLoadIntoBuilder = (s: Scenario) => {
    setCustomName(`${s.name} (Edited)`);
    setCustomStock(s.initial_state?.products?.P101?.stock ?? 10);
    setCustomEvents(
      (s.event_definitions || []).map((ev, idx) => ({
        device_id: ev.device_id || 'device_a',
        operation_id: ev.operation_id || `op_${idx + 1}`,
        delta: ev.payload?.delta ?? -1,
        scheduled_time: ev.scheduled_time ?? (idx + 1) * 100,
      }))
    );
    setMode('custom');
    notify(`Loaded '${s.name}' into Custom Builder.`, 'info');
  };

  const handleSaveAsTemplate = () => {
    const saved = preferences.saveTemplate({
      name: customName.trim() || 'Saved Template',
      description: `Stock ${customStock}, ${customEvents.length} event(s)`,
      initialStock: customStock,
      events: customEvents,
    });
    setSavedTemplates(preferences.getSavedTemplates());
    notify(`Saved '${saved.name}' to your reusable templates.`, 'success', 'TEMPLATE SAVED');
  };

  const handleApplySavedTemplate = (tpl: SavedScenarioTemplate) => {
    setCustomName(tpl.name);
    setCustomStock(tpl.initialStock);
    setCustomEvents(tpl.events);
    setMode('custom');
    notify(`Loaded template '${tpl.name}'.`, 'info');
  };

  const handleDeleteTemplate = (id: string) => {
    preferences.deleteTemplate(id);
    setSavedTemplates(preferences.getSavedTemplates());
  };

  if (!selectedProjectId) {
    return (
      <EmptyState
        icon={<GitFork className="h-5 w-5" />}
        title="No Project Context Selected"
        description="Select a project workspace to configure multi-device synchronization scenarios and conflict vectors."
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
        eyebrow="STAGE 4 · SCENARIO CREATION"
        eyebrowColor="cyan"
        title="Scenario Generator"
        subtitle="Configure offline devices, initial stock, and concurrent events — or duplicate and tweak an existing scenario."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <label className="cursor-pointer px-3 py-1.5 rounded border border-border bg-surface-subtle text-xs font-mono text-txt-primary hover:bg-surface-elevated flex items-center gap-1.5">
              <span>Import Scenario JSON</span>
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleImportJsonFile}
              />
            </label>
            <button
              onClick={handleSyncMentorSuite}
              className="px-3 py-1.5 rounded border border-accent-cyan/40 bg-accent-cyan/10 text-accent-cyan text-xs font-mono font-bold hover:bg-accent-cyan/20"
              title="Import 10 mentor scenarios without marking them completed"
            >
              Sync 10 Mentor Cases
            </button>
            <button
              onClick={handleExecuteAll}
              className="px-3 py-1.5 rounded bg-accent-lime text-black font-tech font-bold text-xs hover:bg-[#d6ff70] shadow-glow-lime flex items-center gap-1.5"
              title="Execute all supported scenarios and record real results"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Execute Supported Cases</span>
            </button>
            <div className="flex rounded bg-surface-elevated p-1 border border-border">
              <button
                onClick={() => setMode('template')}
                className={`px-3 py-1.5 rounded text-xs font-mono transition-colors ${
                  mode === 'template' ? 'bg-accent-lime text-black font-bold' : 'text-txt-muted hover:text-white'
                }`}
              >
                QUICK TEMPLATES
              </button>
              <button
                onClick={() => setMode('custom')}
                className={`px-3 py-1.5 rounded text-xs font-mono transition-colors ${
                  mode === 'custom' ? 'bg-accent-cyan text-black font-bold' : 'text-txt-muted hover:text-white'
                }`}
              >
                CUSTOM BUILDER
              </button>
            </div>
          </div>
        }
      />

      {mode === 'template' ? (
        <div className="sentry-panel rounded-lg p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-accent-lime" />
              <span className="sentry-tag text-white">SYNCHRONIZATION CONFLICT TEMPLATES</span>
            </div>
            <span className="font-mono text-[11px] text-txt-muted">SEED: {defaultSeed}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setTemplate('concurrent_sales_conflict')}
              className={`text-left p-4 rounded border transition-colors ${
                template === 'concurrent_sales_conflict'
                  ? 'border-accent-lime bg-accent-lime/5'
                  : 'border-border bg-surface-subtle hover:border-border-bright'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="sentry-tag text-accent-lime">PRIMARY BENCHMARK</span>
                {template === 'concurrent_sales_conflict' && (
                  <span className="sentry-tag px-1.5 py-0.5 rounded bg-accent-lime text-black">SELECTED</span>
                )}
              </div>
              <h4 className="font-tech font-bold text-sm text-white">Concurrent Sales Conflict</h4>
              <p className="text-xs text-txt-secondary mt-1 leading-relaxed">
                Device A and Device B go offline with initial stock 10, selling 7 and 5 units concurrently before synchronizing.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTemplate('duplicate_delivery_retry')}
              className={`text-left p-4 rounded border transition-colors ${
                template === 'duplicate_delivery_retry'
                  ? 'border-accent-cyan bg-accent-cyan/5'
                  : 'border-border bg-surface-subtle hover:border-border-bright'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="sentry-tag text-accent-cyan">IDEMPOTENCY VECTOR</span>
                {template === 'duplicate_delivery_retry' && (
                  <span className="sentry-tag px-1.5 py-0.5 rounded bg-accent-cyan text-black">SELECTED</span>
                )}
              </div>
              <h4 className="font-tech font-bold text-sm text-white">Duplicate Delivery & Retry</h4>
              <p className="text-xs text-txt-secondary mt-1 leading-relaxed">
                At-least-once network delivery transmits the same operation ID twice to test deduplication and idempotency.
              </p>
            </button>
          </div>

          <div className="p-4 rounded border border-border bg-surface-subtle space-y-4">
            <div className="sentry-tag text-txt-muted">SCENARIO PARAMETERS (PRODUCT P101)</div>
            {template === 'concurrent_sales_conflict' ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-mono text-txt-secondary mb-1">INITIAL STOCK</label>
                    <input
                      type="number"
                      min={0}
                      value={initialStock}
                      onChange={(e) => setInitialStock(parseInt(e.target.value, 10) || 0)}
                      className="w-full px-3 py-2 rounded bg-surface border border-border text-white font-mono text-sm focus:border-accent-lime focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono text-txt-secondary mb-1">DEVICE A SALE</label>
                    <input
                      type="number"
                      min={1}
                      value={saleA}
                      onChange={(e) => setSaleA(parseInt(e.target.value, 10) || 0)}
                      className="w-full px-3 py-2 rounded bg-surface border border-border text-white font-mono text-sm focus:border-accent-lime focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono text-txt-secondary mb-1">DEVICE B SALE</label>
                    <input
                      type="number"
                      min={1}
                      value={saleB}
                      onChange={(e) => setSaleB(parseInt(e.target.value, 10) || 0)}
                      className="w-full px-3 py-2 rounded bg-surface border border-border text-white font-mono text-sm focus:border-accent-lime focus:outline-none"
                    />
                  </div>
                </div>
                <div className="text-xs font-mono text-txt-secondary">
                  Combined Demand: <strong className="text-white">{saleA + saleB}</strong> vs Stock{' '}
                  <strong className="text-accent-lime">{initialStock}</strong> →{' '}
                  {saleA + saleB > initialStock ? (
                    <span className="text-status-error font-bold">
                      Conflict Deficit of {saleA + saleB - initialStock} units
                    </span>
                  ) : (
                    <span className="text-status-success">Within available stock</span>
                  )}
                </div>
              </>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-mono text-txt-secondary mb-1">INITIAL STOCK</label>
                  <input
                    type="number"
                    min={0}
                    value={initialStock}
                    onChange={(e) => setInitialStock(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3 py-2 rounded bg-surface border border-border text-white font-mono text-sm focus:border-accent-cyan focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-txt-secondary mb-1">RETRIED SALE QUANTITY</label>
                  <input
                    type="number"
                    min={1}
                    value={dupQty}
                    onChange={(e) => setDupQty(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3 py-2 rounded bg-surface border border-border text-white font-mono text-sm focus:border-accent-cyan focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleGenerateTemplate}
              disabled={generating}
              className="px-5 py-2.5 rounded bg-accent-lime text-black font-tech font-bold text-xs hover:bg-[#d6ff70] shadow-glow-lime transition-all flex items-center gap-2 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>{generating ? 'CREATING...' : 'CREATE SCENARIO'}</span>
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleCreateCustom} className="sentry-panel rounded-lg p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <span className="sentry-tag text-accent-cyan">CUSTOM SCENARIO BUILDER (AUTOSAVED)</span>
            <button
              type="button"
              onClick={handleSaveAsTemplate}
              className="text-xs font-mono text-accent-lime hover:underline flex items-center gap-1"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              <span>Save as Template</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block sentry-tag text-txt-muted mb-1.5">SCENARIO NAME</label>
              <input
                type="text"
                required
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="w-full px-3 py-2 rounded bg-surface-subtle border border-border text-white text-xs font-mono focus:border-accent-cyan focus:outline-none"
              />
            </div>
            <div>
              <label className="block sentry-tag text-txt-muted mb-1.5">INITIAL AUTHORITATIVE STOCK</label>
              <input
                type="number"
                value={customStock}
                onChange={(e) => setCustomStock(parseInt(e.target.value, 10) || 0)}
                className="w-full px-3 py-2 rounded bg-surface-subtle border border-border text-white text-xs font-mono focus:border-accent-cyan focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="sentry-tag text-txt-muted">SCHEDULED DEVICE EVENTS ({customEvents.length})</span>
              <button
                type="button"
                onClick={() =>
                  setCustomEvents((prev) => [
                    ...prev,
                    {
                      device_id: prev.length % 2 === 0 ? 'device_a' : 'device_b',
                      operation_id: `op_custom_${prev.length + 1}`,
                      delta: -2,
                      scheduled_time: (prev.length + 1) * 100,
                    },
                  ])
                }
                className="text-xs font-mono text-accent-cyan hover:underline flex items-center gap-1"
              >
                <Plus className="h-3.5 w-3.5" /> Add Event
              </button>
            </div>

            {customEvents.map((ev, idx) => (
              <div
                key={idx}
                className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 rounded border border-border bg-surface-subtle font-mono text-xs"
              >
                <input
                  type="text"
                  value={ev.device_id}
                  onChange={(e) => {
                    const next = [...customEvents];
                    next[idx].device_id = e.target.value;
                    setCustomEvents(next);
                  }}
                  placeholder="device_a"
                  className="px-2.5 py-1.5 rounded bg-surface border border-border text-white"
                />
                <input
                  type="text"
                  value={ev.operation_id}
                  onChange={(e) => {
                    const next = [...customEvents];
                    next[idx].operation_id = e.target.value;
                    setCustomEvents(next);
                  }}
                  placeholder="op_id"
                  className="px-2.5 py-1.5 rounded bg-surface border border-border text-white"
                />
                <input
                  type="number"
                  value={ev.delta}
                  onChange={(e) => {
                    const next = [...customEvents];
                    next[idx].delta = parseInt(e.target.value, 10) || 0;
                    setCustomEvents(next);
                  }}
                  placeholder="delta (-5)"
                  className="px-2.5 py-1.5 rounded bg-surface border border-border text-white"
                />
                <input
                  type="number"
                  value={ev.scheduled_time}
                  onChange={(e) => {
                    const next = [...customEvents];
                    next[idx].scheduled_time = parseInt(e.target.value, 10) || 0;
                    setCustomEvents(next);
                  }}
                  placeholder="time (ms)"
                  className="px-2.5 py-1.5 rounded bg-surface border border-border text-white"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={generating}
              className="px-5 py-2.5 rounded bg-accent-cyan text-black font-tech font-bold text-xs hover:opacity-90 transition-all flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              <span>{generating ? 'SAVING...' : 'CREATE CUSTOM SCENARIO'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Saved Reusable Templates */}
      {savedTemplates.length > 0 && (
        <div className="sentry-panel rounded-lg p-4 space-y-3">
          <div className="sentry-tag text-accent-violet">SAVED TEMPLATES ({savedTemplates.length})</div>
          <div className="flex flex-wrap gap-2">
            {savedTemplates.map((tpl) => (
              <div
                key={tpl.id}
                className="flex items-center gap-2 px-3 py-1.5 rounded border border-border bg-surface-subtle text-xs font-mono"
              >
                <button
                  type="button"
                  onClick={() => handleApplySavedTemplate(tpl)}
                  className="text-white hover:text-accent-lime font-bold"
                >
                  {tpl.name}
                </button>
                <span className="text-txt-muted text-[10px]">({tpl.description})</span>
                <button
                  type="button"
                  onClick={() => handleDeleteTemplate(tpl.id)}
                  className="text-txt-muted hover:text-status-error"
                  title="Remove template"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Scenario Roster */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-tech font-bold text-base text-white">
            Configured Scenarios ({scenarios.length})
          </h3>
          <span className="text-xs font-mono text-txt-muted">DUPLICATE, EDIT OR SIMULATE</span>
        </div>

        {scenarios.length === 0 && !loading ? (
          <EmptyState
            icon={<Layers className="h-5 w-5" />}
            title="No Scenarios Yet"
            description="Generate a scenario template above to start simulating offline device interleavings."
          />
        ) : (
          <div className="space-y-3">
            {scenarios.map((s) => (
              <div
                key={s.id}
                className="sentry-panel rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-tech font-bold text-white text-base">{s.name}</span>
                    <span className="sentry-tag px-2 py-0.5 rounded bg-surface-elevated border border-border text-accent-cyan">
                      {s.category}
                    </span>
                  </div>
                  <p className="text-xs text-txt-secondary leading-relaxed">{s.description}</p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-txt-muted pt-1">
                    <span className="flex items-center gap-1">
                      <Smartphone className="h-3 w-3 text-accent-cyan" />
                      {s.device_definitions?.length || 0} Devices
                    </span>
                    <span>· {s.event_definitions?.length || 0} Events</span>
                    <span>
                      · Initial Stock:{' '}
                      <strong className="text-accent-lime">
                        {s.initial_state?.products?.P101?.stock ?? 'N/A'}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start md:self-center flex-shrink-0">
                  <button
                    onClick={() => handleLoadIntoBuilder(s)}
                    title="Edit configuration in Custom Builder"
                    className="px-3 py-2 rounded border border-border bg-surface-subtle hover:border-border-bright text-txt-secondary hover:text-white text-xs font-mono flex items-center gap-1.5"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit Copy</span>
                  </button>
                  <button
                    onClick={() => handleDuplicateScenario(s)}
                    title="Duplicate scenario immediately"
                    className="px-3 py-2 rounded border border-border bg-surface-subtle hover:border-accent-cyan text-txt-secondary hover:text-white text-xs font-mono flex items-center gap-1.5"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Duplicate</span>
                  </button>
                  <button
                    onClick={() => onSelectScenario(s.id)}
                    className="px-4 py-2 rounded bg-accent-lime text-black text-xs font-tech font-bold hover:bg-[#d6ff70] transition-all flex items-center gap-1.5"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>SIMULATE</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
