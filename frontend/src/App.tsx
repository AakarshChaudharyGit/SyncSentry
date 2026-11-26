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
        description: 'V3.1 Authoritative Demonstration: 2 offline devices selling laptops concurrently with stock 10.',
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
        evidence: 'inventory.py: update_stock() checks delta against current inventory',
        confidence: 0.98,
        approval_status: 'approved',
      });
      await loadData();
      setSelectedProjectId(sample.id);
      setCurrentTab('analysis');
    } catch (err: any) {
      alert('Error creating sample project: ' + err.message);
    }
  };

  return (
    <AppLayout
      currentTab={currentTab}
      onTabChange={setCurrentTab}
      selectedProjectId={selectedProjectId}
    >
      {error && (
        <div className="mb-6 p-4 rounded-lg bg-status-error/10 border border-status-error/30 text-status-error flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="h-5 w-5 flex-shrink-0" />
            <span className="text-sm font-medium">{error}</span>
          </div>
          <button
            onClick={loadData}
            className="px-3 py-1 rounded bg-status-error/20 hover:bg-status-error/30 text-xs font-semibold"
          >
            Retry Connection
          </button>
        </div>
      )}

      {/* 1. Dashboard */}
      {currentTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-white">Simulation & Synchronization Dashboard</h2>
              <p className="text-sm text-txt-secondary mt-1">
                Tagline: <span className="text-accent-primary font-medium">Make Sync Bugs Reproducible Before Users Find Them.</span>
              </p>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={loadData}
                disabled={loading}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-card hover:bg-surface border border-[#1B2632] text-xs font-medium text-txt-secondary hover:text-white transition-colors"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              <button
                onClick={handleCreateSampleProject}
                className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-accent-primary hover:bg-accent-primary/90 text-background font-semibold text-xs transition-colors shadow-sm"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Load Offline Inventory Manager</span>
              </button>
            </div>
          </div>

          {/* Metric Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-card border border-[#1B2632]">
              <span className="text-xs font-medium text-txt-muted uppercase tracking-wider">Total Projects</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-white">{stats?.total_projects || 0}</span>
                <span className="text-xs px-2 py-0.5 rounded bg-accent-secondary/10 text-accent-secondary">
                  {stats?.analyzed_projects || 0} analyzed
                </span>
              </div>
            </div>

            <div className="p-5 rounded-xl bg-card border border-[#1B2632]">
              <span className="text-xs font-medium text-txt-muted uppercase tracking-wider">Simulations Executed</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-white">{stats?.total_simulations || 0}</span>
                <span className="text-xs text-txt-muted">Discrete-event</span>
              </div>
            </div>

            <div className="p-5 rounded-xl bg-card border border-[#1B2632]">
              <span className="text-xs font-medium text-txt-muted uppercase tracking-wider">Clean Convergences</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-status-success">{stats?.passed_simulations || 0}</span>
                <CheckCircle2 className="h-5 w-5 text-status-success" />
              </div>
            </div>

            <div className="p-5 rounded-xl bg-card border border-[#1B2632]">
              <span className="text-xs font-medium text-txt-muted uppercase tracking-wider">Confirmed Invariant Violations</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-status-error">{stats?.confirmed_violations || 0}</span>
                <XCircle className="h-5 w-5 text-status-error" />
              </div>
            </div>
          </div>

          {/* Quick Workflow Action Card */}
          <div className="p-6 rounded-xl bg-gradient-to-r from-card to-surface border border-accent-primary/30 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-accent-primary block mb-1">
                Primary Demo Workflow
              </span>
              <h3 className="text-lg font-bold text-white">V3.1 Offline Inventory Manager Conflict & Replay</h3>
              <p className="text-xs text-txt-secondary mt-1">
                2 devices work offline selling 7 & 5 laptops from stock 10. Expose negative inventory under Unsafe Additive, then resolve via Validated Transactions.
              </p>
            </div>
            <button
              onClick={() => {
                if (projects.length === 0) {
                  handleCreateSampleProject();
                } else {
                  setCurrentTab('scenarios');
                }
              }}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-lg bg-accent-primary text-background font-bold text-xs hover:bg-accent-primary/90 flex-shrink-0"
            >
              <span>Launch Demo Workflow</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Projects Overview List */}
          <div className="p-6 rounded-xl bg-card border border-[#1B2632]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-white">Active Projects</h3>
              <button
                onClick={() => setCurrentTab('projects')}
                className="text-xs text-accent-primary hover:underline font-medium"
              >
                Manage All Projects →
              </button>
            </div>

            {projects.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-[#1B2632] rounded-lg">
                <FolderGit2 className="h-10 w-10 text-txt-muted mx-auto mb-3" />
                <p className="text-sm font-medium text-white">No projects found</p>
                <p className="text-xs text-txt-muted mt-1">Get started by loading the primary demonstration project or uploading code.</p>
                <button
                  onClick={handleCreateSampleProject}
                  className="mt-4 px-4 py-2 rounded-lg bg-accent-primary text-background font-semibold text-xs"
                >
                  Load Offline Inventory Manager
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#1B2632]">
                {projects.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => {
                      setSelectedProjectId(p.id);
                      setCurrentTab('simulations');
                    }}
                    className={`py-3.5 flex items-center justify-between cursor-pointer rounded-lg px-3 transition-colors ${
                      selectedProjectId === p.id ? 'bg-surface/60' : 'hover:bg-surface/30'
                    }`}
                  >
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-semibold text-white">{p.name}</span>
                        {p.is_sample && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-accent-secondary/10 text-accent-secondary border border-accent-secondary/30">
                            Demo Sample
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-txt-secondary mt-0.5 line-clamp-1">{p.description || 'No description provided.'}</p>
                    </div>
                    <div className="flex items-center space-x-4 text-xs text-txt-muted">
                      <span>{p.rule_count} rules</span>
                      <span>{p.scenario_count} scenarios</span>
                      <span>{p.simulation_count} runs</span>
                    </div>
                  </div>
                ))}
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
