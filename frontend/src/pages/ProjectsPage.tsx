import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Project } from '../types';
import { FolderGit2, Plus, Trash2, Upload, Sparkles, FileCode, CheckCircle2, ArrowRight } from 'lucide-react';

interface ProjectsPageProps {
  onSelectProject: (projectId: string) => void;
  selectedProjectId: string | null;
}

export const ProjectsPage: React.FC<ProjectsPageProps> = ({ onSelectProject, selectedProjectId }) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const res = await api.getProjects();
      setProjects(res.items);
    } catch (err: any) {
      alert('Failed to load projects: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    try {
      const created = await api.createProject({
        name: newProjectName,
        description: newProjectDesc,
        supported_languages: ['python', 'typescript']
      });
      setShowCreateModal(false);
      setNewProjectName('');
      setNewProjectDesc('');
      await loadProjects();
      onSelectProject(created.id);
      setSuccessMsg(`Project '${created.name}' initialized.`);
    } catch (err: any) {
      alert('Project creation failed: ' + err.message);
    }
  };

  const handleLoadSample = async () => {
    try {
      const sample = await api.createProject({
        name: 'Offline Inventory Manager',
        description: 'V3.1 Authoritative Demonstration: 2 offline devices selling laptops concurrently with stock 10.',
        is_sample: true,
        supported_languages: ['python']
      });
      await loadProjects();
      onSelectProject(sample.id);
      setSuccessMsg("Loaded primary demonstration benchmark 'Offline Inventory Manager'.");
    } catch (err: any) {
      alert('Failed to load sample project: ' + err.message);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to permanently delete project '${name}' and its simulation logs?`)) return;
    try {
      await api.deleteProject(id);
      await loadProjects();
      if (selectedProjectId === id) onSelectProject('');
    } catch (err: any) {
      alert('Delete failed: ' + err.message);
    }
  };

  const handleFileUpload = async (projectId: string) => {
    if (!uploadFile) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('file', uploadFile);

    try {
      const res = await fetch(`/api/projects/${projectId}/upload`, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail?.message || 'Upload failed');
      }
      setSuccessMsg(`Extracted and processed ${uploadFile.name}`);
      setUploadFile(null);
      await loadProjects();
    } catch (err: any) {
      alert('Upload error: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <span className="cyber-tag text-accent-lime">WORKSPACE REPOSITORY</span>
          <h2 className="text-2xl font-display font-bold text-white tracking-tight mt-1">
            Projects & Codebase Management
          </h2>
        </div>

        <div className="flex space-x-3">
          <button
            onClick={handleLoadSample}
            className="cyber-panel px-3.5 py-2 rounded-lg bg-surface-elevated text-xs font-tech font-bold text-white hover:border-accent-lime transition-all flex items-center space-x-1.5"
          >
            <Sparkles className="h-3.5 w-3.5 text-accent-lime" />
            <span>LOAD BENCHMARK</span>
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 rounded-lg bg-accent-lime text-black text-xs font-tech font-bold hover:bg-[#d6ff70] hover:shadow-glow-lime transition-all flex items-center space-x-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>NEW PROJECT</span>
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-lg bg-status-success/10 border border-status-success/30 text-status-success text-xs font-mono flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="font-bold text-sm">×</button>
        </div>
      )}

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((p) => {
          const isSelected = selectedProjectId === p.id;
          return (
            <div
              key={p.id}
              className={`cyber-panel p-5 rounded-xl transition-all relative flex flex-col justify-between ${
                isSelected
                  ? 'border-accent-lime bg-surface-elevated shadow-glow-lime/10'
                  : 'bg-surface hover:border-border-bright'
              }`}
            >
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center space-x-2">
                      <h3 className="font-tech font-bold text-white text-base">{p.name}</h3>
                      {p.is_sample && (
                        <span className="cyber-tag text-[9px] px-1.5 py-0.5 rounded bg-accent-cyan/10 text-accent-cyan border border-accent-cyan/30">
                          BENCHMARK
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-txt-secondary mt-1.5 line-clamp-2 leading-relaxed">
                      {p.description || 'No description provided.'}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDelete(p.id, p.name)}
                    className="p-1.5 rounded text-txt-muted hover:text-status-error hover:bg-status-error/10 transition-colors"
                    title="Delete project"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-5 pt-3 border-t border-border/80 grid grid-cols-3 gap-2 text-center font-mono text-xs">
                  <div className="bg-surface-subtle p-2 rounded border border-border/60">
                    <span className="block text-txt-muted text-[10px]">FILES</span>
                    <span className="font-bold text-white">{p.source_file_count}</span>
                  </div>
                  <div className="bg-surface-subtle p-2 rounded border border-border/60">
                    <span className="block text-txt-muted text-[10px]">RULES</span>
                    <span className="font-bold text-accent-lime">{p.rule_count}</span>
                  </div>
                  <div className="bg-surface-subtle p-2 rounded border border-border/60">
                    <span className="block text-txt-muted text-[10px]">SIMS</span>
                    <span className="font-bold text-accent-cyan">{p.simulation_count}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-border/80 flex items-center justify-between">
                <button
                  onClick={() => onSelectProject(p.id)}
                  className={`px-3 py-1.5 rounded text-xs font-tech font-bold transition-all ${
                    isSelected
                      ? 'bg-accent-lime text-black shadow-glow-lime'
                      : 'bg-surface-elevated hover:bg-surface-highlight text-white border border-border'
                  }`}
                >
                  {isSelected ? 'ACTIVE CONTEXT' : 'SET ACTIVE'}
                </button>

                <label className="cursor-pointer text-xs font-mono text-accent-cyan hover:underline flex items-center space-x-1">
                  <Upload className="h-3 w-3" />
                  <span>Upload .ZIP</span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        setUploadFile(e.target.files[0]);
                        handleFileUpload(p.id);
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>

      {/* Creation Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="cyber-panel p-6 rounded-xl max-w-md w-full bg-surface-elevated border border-accent-lime/40 shadow-glow-lime">
            <h3 className="text-lg font-display font-bold text-white mb-4">Initialize Project Workspace</h3>
            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="block cyber-tag text-txt-muted mb-1.5">PROJECT NAME</label>
                <input
                  type="text"
                  required
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="e.g. Field Sync Engine"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border text-white text-xs font-mono focus:border-accent-lime focus:outline-none"
                />
              </div>
              <div>
                <label className="block cyber-tag text-txt-muted mb-1.5">DESCRIPTION</label>
                <textarea
                  rows={3}
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  placeholder="Offline synchronization characteristics..."
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border text-white text-xs font-mono focus:border-accent-lime focus:outline-none"
                />
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg bg-surface text-txt-secondary hover:text-white text-xs font-mono"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-accent-lime text-black font-tech font-bold text-xs hover:shadow-glow-lime"
                >
                  CREATE WORKSPACE
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
