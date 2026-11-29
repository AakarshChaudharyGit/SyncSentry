import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Project, SourceFile } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { useToast } from '../components/ui/ToastProvider';
import {
  FolderGit2,
  Plus,
  Trash2,
  Upload,
  Sparkles,
  FileCode2,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';

interface ProjectsPageProps {
  selectedProjectId: string | null;
  onSelectProject: (projectId: string, navigateToTab?: string) => void;
  onProjectsChanged?: () => void;
}

export const ProjectsPage: React.FC<ProjectsPageProps> = ({
  selectedProjectId,
  onSelectProject,
  onProjectsChanged,
}) => {
  const { notify } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectDetail, setProjectDetail] = useState<(Project & { source_files: SourceFile[] }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const res = await api.getProjects();
      setProjects(res.items);
      const activeId = selectedProjectId || res.items[0]?.id;
      if (activeId) {
        try {
          const detail = await api.getProject(activeId);
          setProjectDetail(detail);
        } catch {
          setProjectDetail(null);
        }
      } else {
        setProjectDetail(null);
      }
    } catch (err: any) {
      notify(err.message || 'Failed to load projects', 'error', 'API ERROR');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, [selectedProjectId]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    try {
      const created = await api.createProject({
        name: newProjectName.trim(),
        description: newProjectDesc.trim(),
        supported_languages: ['python', 'typescript'],
      });
      setShowCreateModal(false);
      setNewProjectName('');
      setNewProjectDesc('');
      notify(`Workspace '${created.name}' created.`, 'success', 'PROJECT CREATED');
      onSelectProject(created.id);
      onProjectsChanged?.();
      await loadProjects();
    } catch (err: any) {
      notify(err.message || 'Project creation failed', 'error');
    }
  };

  const handleLoadBenchmark = async () => {
    try {
      const sample = await api.createProject({
        name: 'Offline Inventory Manager',
        description:
          'Primary Benchmark: Initial stock 10. Device A sells 7 and Device B sells 5 offline before synchronizing.',
        is_sample: true,
        supported_languages: ['python'],
      });
      await api.createRule(sample.id, {
        name: 'Non-negative inventory',
        description: 'Authoritative stock must never drop below zero.',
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
      notify('Offline Inventory Manager benchmark initialized with default invariant.', 'success', 'BENCHMARK READY');
      onSelectProject(sample.id);
      onProjectsChanged?.();
      await loadProjects();
    } catch (err: any) {
      notify(err.message || 'Failed to load benchmark project', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteProject(deleteTarget.id);
      notify(`Deleted project '${deleteTarget.name}'.`, 'info');
      if (selectedProjectId === deleteTarget.id) {
        onSelectProject('');
      }
      setDeleteTarget(null);
      onProjectsChanged?.();
      await loadProjects();
    } catch (err: any) {
      notify(err.message || 'Failed to delete project', 'error');
    }
  };

  const handleFileUpload = async (projectId: string, file: File) => {
    setUploadingId(projectId);
    try {
      const res = await api.uploadProjectFile(projectId, file);
      notify(`Extracted ${res.files_extracted} source file(s) from ${file.name}.`, 'success', 'UPLOAD COMPLETE');
      onProjectsChanged?.();
      await loadProjects();
    } catch (err: any) {
      notify(err.message || 'Upload failed', 'error', 'UPLOAD ERROR');
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="WORKSPACE REPOSITORY"
        eyebrowColor="lime"
        title="Projects & Codebases"
        subtitle="Import offline-first repositories (.zip or source files), inspect project health, and select an active workspace context."
        actions={
          <>
            <button
              onClick={loadProjects}
              disabled={loading}
              className="p-2 rounded border border-border bg-surface hover:border-border-bright text-txt-secondary hover:text-white transition-colors"
              title="Refresh projects"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-accent-lime' : ''}`} />
            </button>
            <button
              onClick={handleLoadBenchmark}
              className="px-3.5 py-2 rounded border border-border-bright bg-surface-elevated text-xs font-tech font-bold text-white hover:border-accent-lime transition-colors flex items-center gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5 text-accent-lime" />
              <span>LOAD INVENTORY BENCHMARK</span>
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 rounded bg-accent-lime text-black text-xs font-tech font-bold hover:bg-[#d6ff70] shadow-glow-lime transition-all flex items-center gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>NEW PROJECT</span>
            </button>
          </>
        }
      />

      {projects.length === 0 && !loading ? (
        <EmptyState
          icon={<FolderGit2 className="h-5 w-5" />}
          title="No Projects Imported"
          description="Create a blank project to upload your own codebase, or initialize the Offline Inventory Manager benchmark."
          action={
            <button
              onClick={handleLoadBenchmark}
              className="px-4 py-2 rounded bg-accent-lime text-black font-tech font-bold text-xs hover:bg-[#d6ff70]"
            >
              Initialize Inventory Benchmark
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Project List */}
          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects.map((p) => {
              const isSelected = selectedProjectId === p.id;
              const isUploading = uploadingId === p.id;
              return (
                <div
                  key={p.id}
                  className={`sentry-panel rounded-lg p-5 flex flex-col justify-between ${
                    isSelected ? 'border-accent-lime bg-surface-elevated' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-tech font-bold text-white text-base truncate">
                            {p.name}
                          </h3>
                          {p.is_sample && (
                            <span className="sentry-tag text-[9px] px-1.5 py-0.5 rounded bg-accent-cyan/10 text-accent-cyan border border-accent-cyan/30">
                              BENCHMARK
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-txt-secondary mt-1.5 line-clamp-2 leading-relaxed">
                          {p.description || 'No description provided.'}
                        </p>
                      </div>
                      <button
                        onClick={() => setDeleteTarget(p)}
                        className="p-1.5 rounded text-txt-muted hover:text-status-error hover:bg-status-error/10 transition-colors"
                        title="Delete project"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-4 pt-3 border-t border-border grid grid-cols-4 gap-2 text-center font-mono text-xs">
                      <div className="p-2 rounded bg-surface-subtle border border-border">
                        <span className="block text-[9px] text-txt-muted">FILES</span>
                        <span className="font-bold text-white tabular-nums">{p.source_file_count}</span>
                      </div>
                      <div className="p-2 rounded bg-surface-subtle border border-border">
                        <span className="block text-[9px] text-txt-muted">RULES</span>
                        <span className="font-bold text-accent-lime tabular-nums">{p.rule_count}</span>
                      </div>
                      <div className="p-2 rounded bg-surface-subtle border border-border">
                        <span className="block text-[9px] text-txt-muted">SCEN</span>
                        <span className="font-bold text-accent-violet tabular-nums">{p.scenario_count}</span>
                      </div>
                      <div className="p-2 rounded bg-surface-subtle border border-border">
                        <span className="block text-[9px] text-txt-muted">SIMS</span>
                        <span className="font-bold text-accent-cyan tabular-nums">{p.simulation_count}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-border flex items-center justify-between gap-2">
                    <button
                      onClick={() => onSelectProject(p.id)}
                      className={`px-3 py-1.5 rounded text-xs font-tech font-bold transition-colors ${
                        isSelected
                          ? 'bg-accent-lime text-black'
                          : 'bg-surface-subtle hover:bg-surface-highlight text-white border border-border'
                      }`}
                    >
                      {isSelected ? 'ACTIVE CONTEXT' : 'SET ACTIVE'}
                    </button>

                    <label className="cursor-pointer text-xs font-mono text-accent-cyan hover:underline flex items-center gap-1.5">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{isUploading ? 'UPLOADING...' : 'Upload .ZIP / File'}</span>
                      <input
                        type="file"
                        className="hidden"
                        disabled={isUploading}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileUpload(p.id, file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active Project Detail Inspector */}
          <div className="sentry-panel rounded-lg p-5 space-y-4 h-fit">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <span className="sentry-tag text-txt-muted">PROJECT DETAILS</span>
                <h3 className="font-tech font-bold text-sm text-white mt-0.5">
                  {projectDetail?.name || 'Select a Project'}
                </h3>
              </div>
              {projectDetail && (
                <span className="sentry-tag px-2 py-0.5 rounded border border-border bg-surface-elevated text-accent-lime">
                  {projectDetail.status}
                </span>
              )}
            </div>

            {projectDetail ? (
              <>
                <div className="space-y-2 text-xs font-mono">
                  <div className="flex justify-between">
                    <span className="text-txt-muted">ID:</span>
                    <span className="text-txt-secondary">{projectDetail.id.slice(0, 12)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-txt-muted">Languages:</span>
                    <span className="text-white">{projectDetail.supported_languages?.join(', ') || 'python'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-txt-muted">Updated:</span>
                    <span className="text-txt-secondary">
                      {new Date(projectDetail.updated_at).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-border">
                  <div className="sentry-tag text-txt-muted mb-2">
                    IMPORTED SOURCE FILES ({projectDetail.source_files?.length || 0})
                  </div>
                  {projectDetail.source_files?.length ? (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {projectDetail.source_files.map((sf) => (
                        <div
                          key={sf.id}
                          className="p-2 rounded bg-surface-subtle border border-border flex items-center justify-between text-[11px] font-mono"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <FileCode2 className="h-3.5 w-3.5 text-accent-cyan flex-shrink-0" />
                            <span className="text-white truncate">{sf.relative_path}</span>
                          </div>
                          <span className="text-txt-muted flex-shrink-0 ml-2">
                            {(sf.file_size / 1024).toFixed(1)} KB
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs font-mono text-txt-muted">
                      No files uploaded yet. Benchmark projects can run AST analysis directly or accept custom uploads.
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-border flex flex-col gap-2">
                  <button
                    onClick={() => onSelectProject(projectDetail.id, 'analysis')}
                    className="w-full py-2 px-3 rounded bg-surface-elevated border border-border hover:border-accent-cyan text-xs font-tech font-bold text-white flex items-center justify-between"
                  >
                    <span>Proceed to Code Analysis</span>
                    <ArrowRight className="h-3.5 w-3.5 text-accent-cyan" />
                  </button>
                  <button
                    onClick={() => onSelectProject(projectDetail.id, 'simulations')}
                    className="w-full py-2 px-3 rounded bg-accent-lime text-black text-xs font-tech font-bold flex items-center justify-between hover:bg-[#d6ff70]"
                  >
                    <span>Open Simulation Workspace</span>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </>
            ) : (
              <p className="text-xs text-txt-secondary">
                Select any project card to inspect its source files, analysis status, and quick workflow actions.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Create Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="sentry-panel-elevated p-6 rounded-lg max-w-md w-full border border-border-bright shadow-panel">
            <h3 className="text-lg font-display font-bold text-white mb-4">
              Initialize Project Workspace
            </h3>
            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="block sentry-tag text-txt-muted mb-1.5">PROJECT NAME</label>
                <input
                  type="text"
                  required
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="e.g. Field POS Sync Engine"
                  className="w-full px-3 py-2 rounded bg-surface border border-border text-white text-xs font-mono focus:border-accent-lime focus:outline-none"
                />
              </div>
              <div>
                <label className="block sentry-tag text-txt-muted mb-1.5">DESCRIPTION</label>
                <textarea
                  rows={3}
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  placeholder="Describe offline sync behavior and entities..."
                  className="w-full px-3 py-2 rounded bg-surface border border-border text-white text-xs font-mono focus:border-accent-lime focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-3.5 py-2 rounded border border-border bg-surface text-txt-secondary hover:text-white text-xs font-mono"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-accent-lime text-black font-tech font-bold text-xs hover:bg-[#d6ff70]"
                >
                  CREATE WORKSPACE
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        danger
        title="Delete Project Workspace"
        message={`Permanently delete '${deleteTarget?.name}' along with its source files, rules, scenarios, and simulation history?`}
        confirmLabel="Delete Project"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
