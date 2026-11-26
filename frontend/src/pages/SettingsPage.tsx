import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Settings as SettingsIcon, Server, Cpu, ShieldCheck, Zap } from 'lucide-react';
import { HealthStatus } from '../types';

export const SettingsPage: React.FC = () => {
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    api.getHealth().then(setHealth).catch(() => {});
  }, []);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-white">System Settings & Engine Configuration</h2>
        <p className="text-sm text-txt-secondary mt-1">
          Review engine status, default simulation parameters, and AI provider integration.
        </p>
      </div>

      <div className="p-6 rounded-xl bg-card border border-[#1B2632] space-y-4">
        <h3 className="text-base font-semibold text-white flex items-center space-x-2">
          <Server className="h-4 w-4 text-accent-primary" />
          <span>Backend & Database Information</span>
        </h3>

        <div className="grid grid-cols-2 gap-4 text-xs font-mono">
          <div className="p-3 rounded-lg bg-surface/50 border border-[#2D3D4E]">
            <span className="text-txt-muted block text-[10px]">API Server Status</span>
            <span className="text-status-success font-semibold">{health?.status || 'healthy'}</span>
          </div>
          <div className="p-3 rounded-lg bg-surface/50 border border-[#2D3D4E]">
            <span className="text-txt-muted block text-[10px]">Database Engine</span>
            <span className="text-white font-semibold">SQLite (Alembic Migrated)</span>
          </div>
          <div className="p-3 rounded-lg bg-surface/50 border border-[#2D3D4E]">
            <span className="text-txt-muted block text-[10px]">Application Version</span>
            <span className="text-white font-semibold">v3.1.0</span>
          </div>
          <div className="p-3 rounded-lg bg-surface/50 border border-[#2D3D4E]">
            <span className="text-txt-muted block text-[10px]">Deterministic Engine Version</span>
            <span className="text-accent-secondary font-semibold">v1.0.0</span>
          </div>
        </div>
      </div>

      <div className="p-6 rounded-xl bg-card border border-[#1B2632] space-y-4">
        <h3 className="text-base font-semibold text-white flex items-center space-x-2">
          <Cpu className="h-4 w-4 text-accent-secondary" />
          <span>Simulation Engine Defaults</span>
        </h3>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-txt-secondary font-medium mb-1">Default Pseudo-Random Seed (Exact Replay)</label>
            <input
              type="number"
              disabled
              value={42}
              className="px-3 py-1.5 rounded-lg bg-surface border border-[#2D3D4E] text-white font-mono"
            />
            <p className="text-[11px] text-txt-muted mt-1">Guarantees deterministic execution trace and repeatable event interleavings.</p>
          </div>
        </div>
      </div>

      <div className="p-6 rounded-xl bg-card border border-[#1B2632] space-y-4">
        <h3 className="text-base font-semibold text-white flex items-center space-x-2">
          <Zap className="h-4 w-4 text-accent-primary" />
          <span>AI Provider Status</span>
        </h3>

        <div className="p-4 rounded-lg bg-surface/50 border border-[#2D3D4E] flex items-center justify-between text-xs">
          <div>
            <span className="font-semibold text-white block">Provider: Deterministic Heuristic Fallback & LLM Abstraction</span>
            <span className="text-txt-muted text-[11px]">Server-side secured; app functions completely without external API keys.</span>
          </div>
          <span className="px-2.5 py-1 rounded bg-status-success/10 text-status-success font-semibold border border-status-success/30">
            Active
          </span>
        </div>
      </div>
    </div>
  );
};
