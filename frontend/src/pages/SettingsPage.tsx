import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { HealthStatus } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { useToast } from '../components/ui/ToastProvider';
import { Server, Cpu, Zap, Save, BookOpen, RotateCcw } from 'lucide-react';
import { tutorialStore } from '../utils/tutorialData';

interface SettingsPageProps {
  defaultSeed: number;
  onChangeDefaultSeed: (seed: number) => void;
  onOpenTutorial?: () => void;
  onRestartTour?: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  defaultSeed,
  onChangeDefaultSeed,
  onOpenTutorial,
  onRestartTour,
}) => {
  const { notify } = useToast();
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [seedInput, setSeedInput] = useState<number>(defaultSeed);
  const [tutorialEnabled, setTutorialEnabled] = useState<boolean>(() => tutorialStore.isTutorialEnabled());

  useEffect(() => {
    api.getHealth().then(setHealth).catch(() => setHealth(null));
  }, []);

  const handleSaveSeed = (e: React.FormEvent) => {
    e.preventDefault();
    onChangeDefaultSeed(seedInput);
    notify(`Default deterministic PRNG seed updated to ${seedInput}.`, 'success', 'SETTINGS SAVED');
  };

  const handleToggleTutorial = (enabled: boolean) => {
    setTutorialEnabled(enabled);
    tutorialStore.setTutorialEnabled(enabled);
    notify(
      enabled
        ? 'Automatic tutorial guidance enabled.'
        : 'Automatic tutorial guidance disabled (Help is still accessible manually).',
      'info',
      'TUTORIAL PREFERENCE'
    );
  };

  const handleRestartTutorial = () => {
    tutorialStore.resetTour();
    tutorialStore.resetModuleProgress();
    notify('Tutorial progress reset. Starting interactive tour...', 'success', 'TUTORIAL RESTARTED');
    if (onRestartTour) {
      onRestartTour();
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <PageHeader
        eyebrow="SYSTEM CONFIGURATION & TELEMETRY"
        eyebrowColor="cyan"
        title="Engine Settings"
        subtitle="Inspect backend runtime status, configure default deterministic simulation seed, and review AI rule synthesis providers."
      />

      {/* Runtime Telemetry */}
      <div className="sentry-panel rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-accent-lime" />
            <h3 className="font-tech font-bold text-sm text-white">Backend Runtime & Storage</h3>
          </div>
          <span className="sentry-tag text-txt-muted">FASTAPI · SQLALCHEMY</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono text-xs">
          <div className="p-4 rounded border border-border bg-surface-subtle">
            <span className="sentry-tag text-[9px] text-txt-muted block">API STATUS</span>
            <span
              className={`font-bold text-sm mt-1 block ${
                health?.status === 'healthy' ? 'text-accent-lime' : 'text-status-error'
              }`}
            >
              {health?.status?.toUpperCase() || 'UNREACHABLE'}
            </span>
          </div>
          <div className="p-4 rounded border border-border bg-surface-subtle">
            <span className="sentry-tag text-[9px] text-txt-muted block">DATABASE</span>
            <span className="text-white font-bold text-sm mt-1 block">
              {health?.database?.toUpperCase() || 'SQLITE'}
            </span>
          </div>
          <div className="p-4 rounded border border-border bg-surface-subtle">
            <span className="sentry-tag text-[9px] text-txt-muted block">PLATFORM VERSION</span>
            <span className="text-accent-cyan font-bold text-sm mt-1 block">
              v{health?.version || '3.1.0'}
            </span>
          </div>
          <div className="p-4 rounded border border-border bg-surface-subtle">
            <span className="sentry-tag text-[9px] text-txt-muted block">SIMULATION CORE</span>
            <span className="text-accent-violet font-bold text-sm mt-1 block">
              Deterministic v1.0.0
            </span>
          </div>
        </div>
      </div>

      {/* Deterministic Seed Configuration */}
      <form onSubmit={handleSaveSeed} className="sentry-panel rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-accent-violet" />
            <h3 className="font-tech font-bold text-sm text-white">Deterministic PRNG Seed</h3>
          </div>
          <span className="sentry-tag text-accent-lime">REPLAY GUARANTEE</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex-1 max-w-md">
            <label className="block sentry-tag text-txt-muted mb-1.5">DEFAULT SIMULATION SEED</label>
            <input
              type="number"
              value={seedInput}
              onChange={(e) => setSeedInput(parseInt(e.target.value, 10) || 42)}
              className="w-full px-3 py-2 rounded bg-surface-subtle border border-border text-accent-lime font-mono text-sm focus:border-accent-lime focus:outline-none"
            />
            <p className="text-xs text-txt-secondary mt-1.5">
              Used as the default random_seed for new simulations and exact replay verification.
            </p>
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded bg-accent-lime text-black font-tech font-bold text-xs hover:bg-[#d6ff70] flex items-center gap-1.5 self-start sm:self-end"
          >
            <Save className="h-3.5 w-3.5" />
            <span>SAVE DEFAULT SEED</span>
          </button>
        </div>
      </form>

      {/* Tutorial & Onboarding Preferences */}
      <div className="sentry-panel rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-accent-lime" />
            <h3 className="font-tech font-bold text-sm text-white">Tutorial & Guided Onboarding</h3>
          </div>
          <span className="sentry-tag text-accent-cyan">PREFERENCES</span>
        </div>

        <div className="space-y-4 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded border border-border bg-surface-subtle">
            <div>
              <div className="font-mono font-bold text-white">Automatic Guidance & Hints</div>
              <div className="text-txt-secondary text-[11px] mt-0.5">
                Enable contextual onboarding tips across pages. When turned off, manual Help is still available anytime.
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleToggleTutorial(true)}
                className={`px-3 py-1.5 rounded font-mono text-xs font-bold transition-colors ${
                  tutorialEnabled
                    ? 'bg-accent-lime text-black'
                    : 'bg-surface-elevated text-txt-muted hover:text-white border border-border'
                }`}
              >
                ON
              </button>
              <button
                type="button"
                onClick={() => handleToggleTutorial(false)}
                className={`px-3 py-1.5 rounded font-mono text-xs font-bold transition-colors ${
                  !tutorialEnabled
                    ? 'bg-status-error/20 text-status-error border border-status-error/40'
                    : 'bg-surface-elevated text-txt-muted hover:text-white border border-border'
                }`}
              >
                OFF
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleRestartTutorial}
              className="px-3.5 py-2 rounded border border-border bg-surface-elevated text-white hover:text-accent-lime hover:border-accent-lime/40 text-xs font-mono font-semibold flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5 text-accent-lime" />
              <span>Restart Interactive Tour</span>
            </button>

            {onOpenTutorial && (
              <button
                type="button"
                onClick={onOpenTutorial}
                className="px-3.5 py-2 rounded border border-border bg-surface-elevated text-txt-secondary hover:text-white text-xs font-mono flex items-center gap-2 transition-colors"
              >
                <BookOpen className="h-3.5 w-3.5 text-accent-cyan" />
                <span>Open Tutorial Centre (14 Modules)</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* AI Provider Architecture */}
      <div className="sentry-panel rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-accent-lime" />
            <h3 className="font-tech font-bold text-sm text-white">Rule Discovery & AI Provider</h3>
          </div>
          <span className="sentry-tag text-txt-muted">HYBRID AST + LLM</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded border border-accent-lime/30 bg-surface-subtle space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-white">Heuristic AST Analyzer</span>
              <span className="sentry-tag text-accent-lime">ACTIVE</span>
            </div>
            <p className="text-txt-secondary leading-relaxed">
              Local deterministic parser inspects Python, TypeScript, and JavaScript ASTs without requiring external API keys.
            </p>
          </div>
          <div className="p-4 rounded border border-border bg-surface-subtle space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-white">External LLM Gateway</span>
              <span className="sentry-tag text-txt-muted">ENV CONFIGURED</span>
            </div>
            <p className="text-txt-secondary leading-relaxed">
              Configured via backend environment variables (`AI_PROVIDER`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`) with automatic heuristic fallback.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
