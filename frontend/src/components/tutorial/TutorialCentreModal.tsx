import React, { useState } from 'react';
import {
  TUTORIAL_MODULES,
  TutorialModule,
  tutorialStore,
} from '../../utils/tutorialData';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Sparkles,
  ExternalLink,
  Search,
} from 'lucide-react';

interface TutorialCentreModalProps {
  open: boolean;
  onClose: () => void;
  onNavigateTab: (tab: string) => void;
  onStartInteractiveTour: () => void;
}

export const TutorialCentreModal: React.FC<TutorialCentreModalProps> = ({
  open,
  onClose,
  onNavigateTab,
  onStartInteractiveTour,
}) => {
  const [selectedModule, setSelectedModule] = useState<TutorialModule>(TUTORIAL_MODULES[0]);
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [completedIds, setCompletedIds] = useState<string[]>(() =>
    tutorialStore.getCompletedModuleIds()
  );

  if (!open) return null;

  const categories = ['ALL', 'FOUNDATION', 'WORKSPACE', 'SIMULATION', 'INVESTIGATION', 'SYSTEM'];

  const filteredModules = TUTORIAL_MODULES.filter((m) => {
    const matchCat = filterCategory === 'ALL' || m.category === filterCategory;
    const matchSearch =
      !searchQuery ||
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.whatItDoes.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const toggleComplete = (id: string) => {
    if (completedIds.includes(id)) {
      const next = completedIds.filter((x) => x !== id);
      setCompletedIds(next);
      localStorage.setItem('syncsentry_tutorials_completed', JSON.stringify(next));
    } else {
      tutorialStore.markModuleCompleted(id);
      setCompletedIds(tutorialStore.getCompletedModuleIds());
    }
  };

  const isCurrentCompleted = completedIds.includes(selectedModule.id);
  const progressPercent = Math.round((completedIds.length / TUTORIAL_MODULES.length) * 100);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="sentry-panel-elevated rounded-xl max-w-5xl w-full h-[90vh] max-h-[820px] flex flex-col border border-border shadow-2xl overflow-hidden animate-fade-in">
        {/* Header */}
        <div className="h-16 px-6 border-b border-border bg-surface flex items-center justify-between gap-4 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded bg-accent-lime/10 border border-accent-lime/30 text-accent-lime">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-txt-primary flex items-center gap-2">
                <span>Tutorial Centre & Knowledge Base</span>
                <span className="sentry-tag text-[10px] px-2 py-0.5 rounded bg-surface-subtle text-accent-cyan border border-border">
                  14 MODULES
                </span>
              </h2>
              <p className="text-xs text-txt-secondary">
                Learn how to simulate, inspect, and prevent distributed offline synchronization bugs.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                onClose();
                onStartInteractiveTour();
              }}
              className="px-3 py-1.5 rounded border border-accent-lime/40 bg-accent-lime/10 text-accent-lime font-semibold text-xs hover:bg-accent-lime/20 transition-colors flex items-center gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Interactive Tour</span>
            </button>
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded border border-border bg-surface text-txt-secondary hover:text-txt-primary text-xs font-mono transition-colors"
            >
              Close
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="bg-surface-subtle border-b border-border px-6 py-2 flex items-center justify-between text-xs font-mono">
          <div className="flex items-center gap-2 text-txt-muted">
            <span>Overall Learning Progress:</span>
            <span className="text-txt-primary font-bold">{completedIds.length} of 14 Completed ({progressPercent}%)</span>
          </div>
          <div className="w-36 h-1.5 rounded-full bg-surface border border-border overflow-hidden">
            <div
              className="h-full bg-accent-lime transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Body Split */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
          {/* Module Nav List */}
          <div className="w-full md:w-80 border-r border-border flex flex-col bg-surface/50 min-h-0">
            {/* Search & Category Filter */}
            <div className="p-3 border-b border-border space-y-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-txt-muted absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search modules..."
                  className="w-full pl-8 pr-3 py-1.5 rounded bg-surface border border-border text-xs text-txt-primary focus:border-accent-lime focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-1">
                {categories.map((c) => (
                  <button
                    key={c}
                    onClick={() => setFilterCategory(c)}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors ${
                      filterCategory === c
                        ? 'bg-accent-lime text-black font-bold'
                        : 'bg-surface text-txt-muted hover:text-txt-primary border border-border/60'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredModules.map((m) => {
                const isSelected = selectedModule.id === m.id;
                const isCompleted = completedIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    onClick={() => setSelectedModule(m)}
                    className={`w-full text-left p-2.5 rounded-lg border transition-all flex items-start gap-2.5 ${
                      isSelected
                        ? 'border-accent-lime bg-surface-elevated text-txt-primary'
                        : 'border-transparent hover:border-border hover:bg-surface text-txt-secondary'
                    }`}
                  >
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleComplete(m.id);
                      }}
                      title={isCompleted ? 'Mark uncompleted' : 'Mark completed'}
                      className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] flex-shrink-0 mt-0.5 transition-colors cursor-pointer ${
                        isCompleted
                          ? 'bg-status-success text-black'
                          : 'bg-surface-elevated border border-border text-txt-muted hover:border-accent-lime'
                      }`}
                    >
                      {isCompleted ? '✓' : m.number}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold truncate leading-tight text-txt-primary">
                        {m.title}
                      </div>
                      <div className="flex items-center gap-2 text-[10px] font-mono text-txt-muted mt-1">
                        <span>{m.category}</span>
                        <span>·</span>
                        <span>{m.estimatedMinutes}m read</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Module Detail Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Module Header */}
            <div className="border-b border-border pb-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="sentry-tag px-2 py-0.5 rounded bg-accent-lime/10 text-accent-lime border border-accent-lime/30">
                  MODULE {selectedModule.number} OF 14 · {selectedModule.category}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleComplete(selectedModule.id)}
                    className={`px-3 py-1 rounded text-xs font-mono transition-colors flex items-center gap-1.5 border ${
                      isCurrentCompleted
                        ? 'border-status-success bg-status-success/10 text-status-success'
                        : 'border-border bg-surface text-txt-muted hover:text-txt-primary'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{isCurrentCompleted ? 'Completed' : 'Mark as Completed'}</span>
                  </button>
                  <button
                    onClick={() => {
                      onClose();
                      onNavigateTab(selectedModule.relatedTab);
                    }}
                    className="px-3 py-1 rounded border border-border bg-surface text-accent-cyan hover:border-accent-cyan text-xs font-mono transition-colors flex items-center gap-1"
                  >
                    <span>Open in App</span>
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <h1 className="text-2xl font-bold text-txt-primary tracking-tight">
                {selectedModule.title}
              </h1>
              <p className="text-xs text-txt-secondary leading-relaxed">
                {selectedModule.whatItDoes}
              </p>
            </div>

            {/* Why Useful */}
            <div className="p-4 rounded-lg bg-surface border border-border space-y-1">
              <h4 className="text-xs font-mono font-bold text-accent-lime uppercase tracking-wider">
                Why this is useful
              </h4>
              <p className="text-xs text-txt-secondary leading-relaxed">
                {selectedModule.whyUseful}
              </p>
            </div>

            {/* Step-by-Step Instructions */}
            <div className="space-y-3">
              <h4 className="text-xs font-mono font-bold text-txt-primary uppercase tracking-wider">
                Step-by-Step Instructions
              </h4>
              <div className="space-y-3">
                {selectedModule.stepByStep.map((step, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-lg border border-border bg-surface-subtle space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-accent-lime/20 text-accent-lime font-mono text-xs font-bold flex items-center justify-center flex-shrink-0">
                        {idx + 1}
                      </span>
                      <h5 className="text-xs font-semibold text-txt-primary">
                        {step.actionTitle}
                      </h5>
                    </div>
                    <p className="text-xs text-txt-secondary pl-7">
                      {step.instructions}
                    </p>
                    <div className="pl-7 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono pt-1">
                      <div className="p-2 rounded bg-surface border border-border text-txt-secondary">
                        <span className="text-accent-cyan font-bold block mb-0.5">What to click:</span>
                        {step.whatToClick}
                      </div>
                      <div className="p-2 rounded bg-surface border border-border text-txt-secondary">
                        <span className="text-status-success font-bold block mb-0.5">Expected result:</span>
                        {step.expectedResult}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Common Mistakes & Recovery */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-lg border border-status-warning/40 bg-status-warning/5 space-y-1.5">
                <h5 className="text-xs font-mono font-bold text-status-warning uppercase tracking-wider">
                  Common Mistakes to Avoid
                </h5>
                <ul className="text-xs text-txt-secondary space-y-1 list-disc list-inside">
                  {selectedModule.commonMistakes.map((cm, i) => (
                    <li key={i}>{cm}</li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-lg border border-border bg-surface space-y-1.5">
                <h5 className="text-xs font-mono font-bold text-accent-cyan uppercase tracking-wider">
                  How to Recover if Stuck
                </h5>
                <p className="text-xs text-txt-secondary leading-relaxed">
                  {selectedModule.recoveryInstructions}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
