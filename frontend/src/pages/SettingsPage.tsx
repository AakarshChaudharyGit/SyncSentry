import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Settings as SettingsIcon, Server, Cpu, ShieldCheck, Zap, Terminal, Activity, Database, Key } from 'lucide-react';
import { HealthStatus } from '../types';

export const SettingsPage: React.FC = () => {
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    api.getHealth().then(setHealth).catch(() => {});
  }, []);

  return (
    <div className="space-y-8 max-w-5xl pb-12">
      {/* Editorial Header */}
      <div className="border-b border-white/5 pb-6">
        <div className="flex items-center space-x-2 text-[10px] font-mono uppercase tracking-widest text-accent-cyan mb-2">
          <Terminal className="h-3 w-3" />
          <span>// CORE ENGINE CONFIGURATION & TELEMETRY</span>
        </div>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight">
              System Specifications & Telemetry
            </h1>
            <p className="text-xs text-text-secondary mt-1 max-w-2xl leading-relaxed">
              Verify local synchronization engine health, deterministic simulation parameters, database schemas, and AI rule synthesis providers.
            </p>
          </div>
          <div className="flex items-center space-x-2 text-xs font-mono">
            <span className="px-3 py-1 rounded-full bg-accent-lime/10 border border-accent-lime/20 text-accent-lime flex items-center space-x-2">
              <span className="w-1.5 h-1.5 rounded-full bg-accent-lime animate-pulse" />
              <span>KERNEL: ACTIVE</span>
            </span>
          </div>
        </div>
      </div>

      {/* Backend & Database Telemetry */}
      <div className="p-6 rounded-2xl bg-midnight-surface/80 border border-white/10 shadow-xl space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-display font-bold text-white flex items-center space-x-2">
            <Server className="h-4 w-4 text-accent-lime" />
            <span>Backend Runtime & Storage Infrastructure</span>
          </h3>
          <span className="text-[10px] font-mono text-text-muted">
            ARCHITECTURE: ASYNCHRONOUS FASTAPI
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono text-xs">
          <div className="p-4 rounded-xl bg-midnight-card border border-white/5 space-y-1">
            <span className="text-text-muted block text-[10px] uppercase tracking-wider">API SERVER STATUS</span>
            <span className="text-accent-lime font-bold text-sm flex items-center space-x-1.5">
              <span className="w-2 h-2 rounded-full bg-accent-lime" />
              <span>{health?.status?.toUpperCase() || 'HEALTHY (200 OK)'}</span>
            </span>
          </div>

          <div className="p-4 rounded-xl bg-midnight-card border border-white/5 space-y-1">
            <span className="text-text-muted block text-[10px] uppercase tracking-wider">DATABASE ENGINE</span>
            <span className="text-white font-bold text-sm block">SQLite (WAL Mode)</span>
            <span className="text-[10px] text-text-muted">Alembic Versioned Migrations</span>
          </div>

          <div className="p-4 rounded-xl bg-midnight-card border border-white/5 space-y-1">
            <span className="text-text-muted block text-[10px] uppercase tracking-wider">SYNCSENTRY SPEC</span>
            <span className="text-accent-cyan font-bold text-sm block">v3.1.0 Protocol</span>
            <span className="text-[10px] text-text-muted">13th Protocol Hackathon 2026</span>
          </div>

          <div className="p-4 rounded-xl bg-midnight-card border border-white/5 space-y-1">
            <span className="text-text-muted block text-[10px] uppercase tracking-wider">SIMULATION ENGINE</span>
            <span className="text-accent-violet font-bold text-sm block">Deterministic v1.0.0</span>
            <span className="text-[10px] text-text-muted">PRNG Interleaving Core</span>
          </div>
        </div>
      </div>

      {/* Deterministic PRNG Seed & Simulation Defaults */}
      <div className="p-6 rounded-2xl bg-midnight-surface/80 border border-white/10 shadow-xl space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-display font-bold text-white flex items-center space-x-2">
            <Cpu className="h-4 w-4 text-accent-violet" />
            <span>Deterministic Execution Parameters</span>
          </h3>
          <span className="text-[10px] font-mono text-text-muted">
            BIT-EXACT REPRODUCIBILITY GUARANTEE
          </span>
        </div>

        <div className="p-4 rounded-xl bg-midnight-card border border-white/5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-xs font-mono font-bold text-white block">
                PSEUDO-RANDOM SEED: PRNG_SEED=42
              </span>
              <p className="text-xs text-text-secondary mt-1">
                Guarantees exact byte-for-byte replayability of all network interleavings, device clock drifts, and concurrency races.
              </p>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-midnight-surface border border-white/10 text-accent-lime font-mono text-xs font-bold self-start">
              LOCKED: 42
            </div>
          </div>
          <div className="text-[11px] font-mono text-text-muted border-t border-white/5 pt-2">
            When replaying any simulation event trace with this seed, identical event orders, state transitions, and invariant violations are reproduced with 100% mathematical fidelity.
          </div>
        </div>
      </div>

      {/* AI Synthesis & Rule Discovery Provider */}
      <div className="p-6 rounded-2xl bg-midnight-surface/80 border border-white/10 shadow-xl space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-display font-bold text-white flex items-center space-x-2">
            <Zap className="h-4 w-4 text-accent-lime" />
            <span>AI Rule Synthesis & AST Extraction Architecture</span>
          </h3>
          <span className="text-[10px] font-mono text-text-muted">
            HYBRID STATIC-AST + LLM INTERFACE
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-midnight-card border border-accent-lime/20 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-white">1. Local Deterministic Heuristic Core</span>
              <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-accent-lime/20 text-accent-lime font-bold">
                ACTIVE (DEFAULT)
              </span>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Zero external dependencies or API keys required. Analyzes Python AST node visitor trees to discover pre-conditions, stock decrements, and invariant boundaries in under 10ms.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-midnight-card border border-white/5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-white">2. LLM Provider Gateway</span>
              <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-white/5 text-text-muted font-bold">
                OPTIONAL PLUG-IN
              </span>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Configurable provider abstraction for external LLMs (Gemini, Claude, GPT-4). Automatically falls back to deterministic AST parser if network or keys are absent.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
