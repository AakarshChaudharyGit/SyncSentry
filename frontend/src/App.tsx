import React, { useState, useEffect } from 'react';
import { AppLayout } from './layouts/AppLayout';
import { api } from './services/api';
import { DashboardStats, Project, HealthStatus } from './types';
import { ProjectsPage } from './pages/ProjectsPage';
import { AnalysisPage } from './pages/AnalysisPage';
import { RulesPage } from './pages/RulesPage';
import { ScenariosPage } from './pages/ScenariosPage';
import { SimulationsPage } from './pages/SimulationsPage';
import { ConsistencyPage } from './pages/ConsistencyPage';
import { SettingsPage } from './pages/SettingsPage';
import {
  FolderGit2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  PlaySquare,
  Plus,
  RefreshCw,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Zap,
  Radio,
  Cpu,
  Layers,
  Activity,
  Terminal,
  Smartphone,
  Server,
} from 'lucide-react';

export const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [healthRes, statsRes, projectsRes] = await Promise.all([
        api.getHealth(),
        api.getDashboardStats(),
        api.getProjects(),
      ]);
      setHealth(healthRes);
      setStats(statsRes);
      setProjects(projectsRes.items);
      if (projectsRes.items.length > 0 && !selectedProjectId) {
        setSelectedProjectId(projectsRes.items[0].id);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to connect to SyncSentry backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateSampleProject = async () => {
    try {
      const sample = await api.createProject({
        name: 'Offline Inventory Manager',
        description: 'V3.1 Primary Benchmark: Laptop stock 10. Device A sells 7, Device B sells 5 offline.',
        is_sample: true,
        supported_languages: ['python'],
      });
      // Add default stock invariant rule
      await api.createRule(sample.id, {
        name: 'Non-negative inventory',
        description: 'Authoritative stock must never drop below 0.',
        rule_type: 'numeric_minimum',
        rule_definition: { field: 'stock', minimum: 0, entity: 'Product' },
        evaluation_scope: 'authoritative_state',
        checkpoint: 'after_commit',
        severity: 'critical',
        source_type: 'heuristic',
        evidence: 'inventory.py: update_stock() validates delta against stock',
        confidence: 0.98,
        approval_status: 'approved',
      });
      await loadData();
      setSelectedProjectId(sample.id);
      setCurrentTab('scenarios');
    } catch (err: any) {
      alert('Error initializing sample project: ' + err.message);
    }
  };

  const totalSims = stats?.total_simulations || 0;
  const passedSims = stats?.passed_simulations || 0;
  const healthRate = totalSims > 0 ? Math.round((passedSims / totalSims) * 100) : 100;

  return (
    <AppLayout
      currentTab={currentTab}
      onTabChange={setCurrentTab}
      selectedProjectId={selectedProjectId}
    >
      {error && (
        <div className="mb-6 p-4 rounded-lg bg-status-error/10 border border-status-error/30 text-status-error flex items-center justify-between font-mono text-xs">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="h-4 w-4 flex-shrink-0" />
            <span>CRITICAL: {error}</span>
          </div>
          <button
            onClick={loadData}
            className="px-3 py-1 rounded bg-status-error/20 hover:bg-status-error/30 font-bold"
          >
            RECONNECT
          </button>
        </div>
      )}

      {/* 1. SIGNATURE DASHBOARD */}
      {currentTab === 'dashboard' && (
        <div className="space-y-8">
          {/* Editorial Welcome Header */}
          <div className="relative border-b border-border pb-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-3 max-w-3xl">
                <div className="flex items-center space-x-2">
                  <span className="cyber-tag px-2 py-0.5 rounded bg-accent-lime/10 text-accent-lime border border-accent-lime/30">
                    PROTOCOL 13TH · 2026
                  </span>
                  <span className="cyber-tag text-txt-muted font-mono">
                    DISCRETE EVENT VERIFICATION
                  </span>
                </div>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold text-white tracking-tight leading-[1.1]">
                  Make Sync Bugs Reproducible <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent-lime via-accent-cyan to-accent-violet">
                    Before Users Find Them.
                  </span>
                </h1>
                <p className="text-sm text-txt-secondary max-w-2xl leading-relaxed">
                  Autonomous synchronization testing platform for offline-first applications. 
                  Model multi-device concurrency, detect state corruption, and reproduce exact event interleavings with bit-identical replay.
                </p>
              </div>

              <div className="flex items-center space-x-3 flex-shrink-0">
                <button
                  onClick={loadData}
                  disabled={loading}
                  className="p-2.5 rounded-lg bg-surface border border-border text-txt-secondary hover:text-white hover:border-border-bright transition-colors"
                  title="Refresh telemetry"
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-accent-lime' : ''}`} />
                </button>
                <button
                  onClick={handleCreateSampleProject}
                  className="cyber-panel px-5 py-2.5 rounded-lg bg-accent-lime text-black font-tech font-bold text-xs hover:shadow-glow-lime hover:bg-[#d6ff70] transition-all flex items-center space-x-2"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>LAUNCH PRIMARY DEMO</span>
                </button>
              </div>
            </div>
          </div>

          {/* Asymmetrical Metric Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {/* Primary Consistency Health Card (Col-span 2) */}
            <div className="cyber-panel p-6 rounded-xl md:col-span-2 lg:col-span-2 relative overflow-hidden group">
              <div className="flex items-start justify-between">
                <div>
                  <span className="cyber-tag text-txt-muted block mb-1">SYSTEM HEALTH STATUS</span>
                  <h3 className="text-lg font-tech font-bold text-white">Authoritative Convergence Ratio</h3>
                </div>
                <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded bg-surface-elevated border border-border text-[11px] font-mono text-accent-lime">
                  <Activity className="h-3.5 w-3.5" />
                  <span>{healthRate}% NOMINAL</span>
                </div>
              </div>

              <div className="mt-6 flex items-baseline space-x-4">
                <span className="text-4xl lg:text-5xl font-mono font-extrabold text-white tracking-tight">
                  {stats?.passed_simulations || 0}
                  <span className="text-lg text-txt-muted font-normal"> / {totalSims}</span>
                </span>
                <span className="text-xs font-mono text-status-success font-medium">Clean Convergences</span>
              </div>

              <div className="mt-5 w-full bg-surface-elevated rounded-full h-2 overflow-hidden border border-border">
                <div
                  className="bg-accent-lime h-full transition-all duration-500 shadow-glow-lime"
                  style={{ width: `${healthRate}%` }}
                />
              </div>

              <div className="mt-4 flex items-center justify-between text-xs font-mono text-txt-muted">
                <span>Total Violations: <strong className="text-status-error">{stats?.confirmed_violations || 0}</strong></span>
                <span>Active Projects: <strong className="text-white">{stats?.total_projects || 0}</strong></span>
              </div>
            </div>

            {/* Discrete Sim Counter */}
            <div className="cyber-panel p-6 rounded-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-txt-muted mb-2">
                  <span className="cyber-tag">TOTAL SIMULATIONS</span>
                  <Cpu className="h-4 w-4 text-accent-violet" />
                </div>
                <div className="text-4xl font-mono font-extrabold text-white tracking-tight">
                  {stats?.total_simulations || 0}
                </div>
                <p className="text-xs text-txt-secondary mt-1">Discrete-event executions</p>
              </div>
              <div className="mt-4 pt-3 border-t border-border/80 flex items-center justify-between text-[11px] font-mono text-txt-muted">
                <span>Deterministic Seed:</span>
                <span className="text-accent-cyan font-bold">42</span>
              </div>
            </div>

            {/* Violation Flag Counter */}
            <div className="cyber-panel p-6 rounded-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-txt-muted mb-2">
                  <span className="cyber-tag">INVARIANT ANOMALIES</span>
                  <XCircle className="h-4 w-4 text-status-error" />
                </div>
                <div className="text-4xl font-mono font-extrabold text-status-error tracking-tight">
                  {stats?.confirmed_violations || 0}
                </div>
                <p className="text-xs text-txt-secondary mt-1">Confirmed broken rules</p>
              </div>
              <div className="mt-4 pt-3 border-t border-border/80 flex items-center justify-between text-[11px] font-mono text-txt-muted">
                <span>Audit Safety:</span>
                <span className="text-status-success font-bold">ACTIVE</span>
              </div>
            </div>
          </div>

          {/* Interactive Benchmark Demonstration Pipeline Banner */}
          <div className="cyber-panel p-6 rounded-xl border border-accent-lime/30 bg-cyber-gradient relative overflow-hidden">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <div className="flex items-center space-x-2">
                  <span className="cyber-tag px-2 py-0.5 rounded bg-accent-lime text-black font-bold">
                    PRIMARY DEMO PIPELINE
                  </span>
                  <span className="text-xs font-mono text-txt-muted">V3.1 Inventory Manager</span>
                </div>
                <h3 className="text-xl font-display font-bold text-white tracking-tight">
                  Concurrent Offline Sales Interleaving
                </h3>
                <p className="text-xs text-txt-secondary leading-relaxed">
                  Device A sells 7 and Device B sells 5 offline from stock 10. 
                  Demonstrate negative inventory under Unsafe Additive, then resolve deterministically via Validated Transactions.
                </p>
              </div>

              {/* Node Visual preview */}
              <div className="hidden sm:flex items-center space-x-3 p-3 rounded-lg bg-surface-elevated border border-border font-mono text-xs">
                <div className="flex flex-col items-center px-3 py-1.5 rounded bg-surface border border-border">
                  <Smartphone className="h-4 w-4 text-accent-cyan mb-1" />
                  <span className="font-bold text-white">Dev A</span>
                  <span className="text-[10px] text-txt-muted">-7 Sale</span>
                </div>
                <span className="text-accent-lime font-bold">⚡</span>
                <div className="flex flex-col items-center px-3 py-1.5 rounded bg-surface border border-accent-lime/40 shadow-glow-lime">
                  <Server className="h-4 w-4 text-accent-lime mb-1" />
                  <span className="font-bold text-white">Stock 10</span>
                  <span className="text-[10px] text-accent-lime font-bold">P101</span>
                </div>
                <span className="text-accent-lime font-bold">⚡</span>
                <div className="flex flex-col items-center px-3 py-1.5 rounded bg-surface border border-border">
                  <Smartphone className="h-4 w-4 text-accent-violet mb-1" />
                  <span className="font-bold text-white">Dev B</span>
                  <span className="text-[10px] text-txt-muted">-5 Sale</span>
                </div>
              </div>

              <button
                onClick={() => {
                  if (projects.length === 0) {
                    handleCreateSampleProject();
                  } else {
                    setCurrentTab('simulations');
                  }
                }}
                className="px-5 py-3 rounded-lg bg-accent-lime text-black font-tech font-bold text-xs hover:bg-[#d6ff70] hover:shadow-glow-lime transition-all flex items-center space-x-2 flex-shrink-0"
              >
                <span>OPEN SIMULATOR</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Active Projects Table / Explorer */}
          <div className="cyber-panel p-6 rounded-xl">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-border">
              <div>
                <span className="cyber-tag text-txt-muted block">CODEBASES & WORKSPACES</span>
                <h3 className="text-base font-tech font-bold text-white">Configured Projects ({projects.length})</h3>
              </div>
              <button
                onClick={() => setCurrentTab('projects')}
                className="text-xs font-mono text-accent-lime hover:underline font-bold flex items-center space-x-1"
              >
                <span>PROJECT MANAGER</span>
                <span>→</span>
              </button>
            </div>

            {projects.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-border rounded-lg bg-surface-subtle">
                <FolderGit2 className="h-10 w-10 text-txt-muted mx-auto mb-3" />
                <p className="text-sm font-tech font-bold text-white">No Projects Initialized</p>
                <p className="text-xs text-txt-muted mt-1 max-w-sm mx-auto">
                  Initialize the primary demonstration benchmark or import an offline-first codebase.
                </p>
                <button
                  onClick={handleCreateSampleProject}
                  className="mt-4 px-4 py-2 rounded-lg bg-accent-lime text-black font-tech font-bold text-xs hover:shadow-glow-lime"
                >
                  Load Offline Inventory Manager
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {projects.map((p) => {
                  const isSelected = selectedProjectId === p.id;
                  return (
                    <div
                      key={p.id}
                      onClick={() => {
                        setSelectedProjectId(p.id);
                        setCurrentTab('simulations');
                      }}
                      className={`p-4 rounded-lg cursor-pointer transition-all border ${
                        isSelected
                          ? 'bg-surface-elevated border-accent-lime shadow-glow-lime/20'
                          : 'bg-surface-subtle hover:bg-surface-elevated border-border'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="font-tech font-bold text-white text-sm">{p.name}</span>
                            {p.is_sample && (
                              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-accent-cyan/10 text-accent-cyan border border-accent-cyan/30">
                                BENCHMARK
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-txt-secondary mt-1 line-clamp-1">
                            {p.description || 'No description configured.'}
                          </p>
                        </div>
                        <span className="cyber-tag text-[9px] px-2 py-0.5 rounded bg-surface border border-border text-txt-muted">
                          {p.status}
                        </span>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-border/80 flex items-center justify-between text-[11px] font-mono text-txt-muted">
                        <span>{p.rule_count} Rules</span>
                        <span>{p.scenario_count} Scenarios</span>
                        <span>{p.simulation_count} Executions</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Projects Module */}
      {currentTab === 'projects' && (
        <ProjectsPage
          onSelectProject={(id) => {
            setSelectedProjectId(id);
            setCurrentTab('analysis');
          }}
          selectedProjectId={selectedProjectId}
        />
      )}

      {/* 3. Code Analysis Module */}
      {currentTab === 'analysis' && (
        <AnalysisPage selectedProjectId={selectedProjectId} />
      )}

      {/* 4. Business Rules Module */}
      {currentTab === 'rules' && (
        <RulesPage selectedProjectId={selectedProjectId} />
      )}

      {/* 5. Scenario Generator Module */}
      {currentTab === 'scenarios' && (
        <ScenariosPage
          selectedProjectId={selectedProjectId}
          onSelectScenario={(scenId) => {
            setSelectedScenarioId(scenId);
            setCurrentTab('simulations');
          }}
        />
      )}

      {/* 6. Simulations Module */}
      {currentTab === 'simulations' && (
        <SimulationsPage
          selectedProjectId={selectedProjectId}
          selectedScenarioId={selectedScenarioId}
        />
      )}

      {/* 7. Consistency Reports Module */}
      {currentTab === 'consistency' && (
        <ConsistencyPage selectedProjectId={selectedProjectId} />
      )}

      {/* 8. Settings Module */}
      {currentTab === 'settings' && <SettingsPage />}
    </AppLayout>
  );
};
