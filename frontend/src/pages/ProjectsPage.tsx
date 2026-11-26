import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Project } from '../types';
import { FolderGit2, Plus, Trash2, Upload, Sparkles, FileCode, CheckCircle2 } from 'lucide-react';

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
      setSuccessMsg(`Project '${created.name}' created successfully.`);
    } catch (err: any) {
      alert('Failed to create project: ' + err.message);
    }
  };

  const handleLoadSample = async () => {
    try {
      const sample = await api.createProject({
        name: 'Offline Inventory Manager',
        description: 'V3.1 Demo: Laptop stock 10, Device A sells 7, Device B sells 5 offline.',
        is_sample: true,
        supported_languages: ['python']
      });
      await loadProjects();
      onSelectProject(sample.id);
      setSuccessMsg("Loaded primary demonstration project 'Offline Inventory Manager'.");
    } catch (err: any) {
      alert('Failed to load sample project: ' + err.message);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete project '${name}' and all associated simulation data?`)) return;
    try {
      await api.deleteProject(id);
      await loadProjects();
      if (selectedProjectId === id) onSelectProject('');
    } catch (err: any) {
      alert('Failed to delete project: ' + err.message);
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
      setSuccessMsg(`Uploaded and processed ${uploadFile.name}`);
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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Project Management</h2>
          <p className="text-sm text-txt-secondary mt-1">
            Manage your offline-first codebases, upload archives, or load demonstration projects.
          </p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={handleLoadSample}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-card hover:bg-surface border border-[#1B2632] text-xs font-medium text-txt-secondary hover:text-white"
          >
            <Sparkles className="h-3.5 w-3.5 text-accent-primary" />
            <span>Load Sample Project</span>
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-accent-primary text-background text-xs font-semibold hover:bg-accent-primary/90"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-lg bg-status-success/10 border border-status-success/30 text-status-success text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="h-4 w-4" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="font-bold">×</button>
        </div>
      )}

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((p) => {
          const isSelected = selectedProjectId === p.id;
          return (
            <div
              key={p.id}
              className={`p-5 rounded-xl bg-card border transition-all ${
                isSelected ? 'border-accent-primary shadow-lg shadow-accent-primary/5' : 'border-[#1B2632] hover:border-[#2D3D4E]'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="font-semibold text-white text-base">{p.name}</h3>
                    {p.is_sample && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-accent-secondary/10 text-accent-secondary border border-accent-secondary/30">
                        Sample
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-txt-secondary mt-1.5 line-clamp-2">{p.description || 'No description'}</p>
                </div>
                <button
                  onClick={() => handleDelete(p.id, p.name)}
                  className="p-1 rounded text-txt-muted hover:text-status-error hover:bg-status-error/10"
                  title="Delete project"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 pt-3 border-t border-[#1B2632] grid grid-cols-3 gap-2 text-center text-xs">
                <div className="bg-surface/50 p-2 rounded">
                  <span className="block text-txt-muted text-[10px]">Files</span>
                  <span className="font-semibold text-white">{p.source_file_count}</span>
                </div>
                <div className="bg-surface/50 p-2 rounded">
                  <span className="block text-txt-muted text-[10px]">Rules</span>
                  <span className="font-semibold text-white">{p.rule_count}</span>
                </div>
                <div className="bg-surface/50 p-2 rounded">
                  <span className="block text-txt-muted text-[10px]">Simulations</span>
                  <span className="font-semibold text-white">{p.simulation_count}</span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <button
                  onClick={() => onSelectProject(p.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    isSelected
                      ? 'bg-accent-primary text-background'
                      : 'bg-surface hover:bg-[#2D3D4E] text-txt-primary'
                  }`}
                >
                  {isSelected ? 'Active Workspace' : 'Select Project'}
                </button>

                <label className="cursor-pointer text-xs text-accent-secondary hover:underline flex items-center space-x-1">
                  <Upload className="h-3 w-3" />
                  <span>Upload Code</span>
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

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-[#1B2632] rounded-xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4">Create New Project</h3>
            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-txt-secondary mb-1">Project Name</label>
                <input
                  type="text"
                  required
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="e.g. Field Sync Service"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-[#2D3D4E] text-white text-sm focus:outline-none focus:border-accent-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-txt-secondary mb-1">Description</label>
                <textarea
                  rows={3}
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  placeholder="Purpose of this offline synchronization project..."
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-[#2D3D4E] text-white text-sm focus:outline-none focus:border-accent-primary"
                />
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg bg-surface text-txt-secondary hover:text-white text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-accent-primary text-background font-semibold text-xs hover:bg-accent-primary/90"
                >
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
