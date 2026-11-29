import React from 'react';
import {
  Check,
  AlertTriangle,
  ArrowRight,
  FolderGit2,
  FileCode2,
  Scale,
  GitFork,
  PlaySquare,
  Bug,
  FileText,
} from 'lucide-react';
import { WorkflowStage } from '../utils/workflow';

interface WorkflowStepperProps {
  stages: WorkflowStage[];
  currentTab: string;
  onSelectTab: (tab: string) => void;
  variant?: 'compact' | 'full' | 'cards';
  progressPercent?: number;
}

const STEP_ICONS: Record<number, React.ElementType> = {
  1: FolderGit2,
  2: FileCode2,
  3: Scale,
  4: GitFork,
  5: PlaySquare,
  6: Bug,
  7: FileText,
};

export const WorkflowStepper: React.FC<WorkflowStepperProps> = ({
  stages,
  currentTab,
  onSelectTab,
  variant = 'compact',
  progressPercent = 0,
}) => {
  if (variant === 'cards') {
    return (
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold tracking-wider uppercase text-accent-lime">
              Recommended Workflow
            </span>
            <span className="text-xs text-txt-muted">
              Follow these 7 simple steps to test and verify your synchronization logic:
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-txt-secondary">
            <span>{progressPercent}% Complete</span>
            <div className="w-24 h-2 rounded-full bg-surface-elevated border border-border overflow-hidden">
              <div
                className="h-full bg-accent-lime transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {stages.map((stage) => {
            const isViewing = currentTab === stage.tab;
            const isDone = stage.status === 'completed';
            const isAttention = stage.status === 'attention';
            const isCurrent = stage.status === 'current';
            const Icon = STEP_ICONS[stage.number] || FolderGit2;

            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => onSelectTab(stage.tab)}
                className={`text-left p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-3 text-left group relative ${
                  isViewing
                    ? 'border-accent-lime bg-accent-lime/10 shadow-sm'
                    : isAttention
                    ? 'border-status-warning/50 bg-status-warning/5 hover:border-status-warning'
                    : isDone
                    ? 'border-border bg-surface-subtle hover:border-txt-muted'
                    : isCurrent
                    ? 'border-accent-cyan/50 bg-accent-cyan/5 hover:border-accent-cyan'
                    : 'border-border/60 bg-surface/40 hover:border-border text-txt-muted'
                }`}
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold ${
                        isDone
                          ? 'bg-status-success/20 text-status-success'
                          : isAttention
                          ? 'bg-status-warning/20 text-status-warning'
                          : isViewing
                          ? 'bg-accent-lime text-black font-extrabold'
                          : 'bg-surface-elevated text-txt-secondary border border-border'
                      }`}
                    >
                      {isDone ? (
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      ) : isAttention ? (
                        <AlertTriangle className="h-3.5 w-3.5 stroke-[2.5]" />
                      ) : (
                        stage.number
                      )}
                    </span>
                    <Icon className="h-3.5 w-3.5 text-txt-muted group-hover:text-txt-primary transition-colors" />
                  </div>
                  <span className="text-[10px] font-mono text-txt-muted uppercase">
                    Step {stage.number}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="text-xs font-semibold text-txt-primary group-hover:text-accent-lime transition-colors">
                    {stage.title}
                  </div>
                  <p className="text-[11px] text-txt-secondary line-clamp-2 leading-relaxed">
                    {stage.shortExplanation}
                  </p>
                </div>

                <div className="pt-2 border-t border-border/40 flex items-center justify-between text-[10px] font-semibold">
                  <span
                    className={
                      isDone
                        ? 'text-status-success'
                        : isAttention
                        ? 'text-status-warning'
                        : isCurrent
                        ? 'text-accent-lime'
                        : 'text-txt-muted'
                    }
                  >
                    {isDone ? 'Completed' : isAttention ? 'Needs Action' : isCurrent ? 'Next Step' : 'Pending'}
                  </span>
                  <span className="text-accent-lime group-hover:translate-x-0.5 transition-transform flex items-center">
                    Go →
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Compact horizontal strip for header / page tops
  return (
    <nav
      aria-label="Workflow Steps"
      className="bg-surface/80 backdrop-blur-sm border-b border-border px-4 sm:px-6 py-2 overflow-x-auto select-none"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 min-w-max">
        <div className="flex items-center gap-1.5 sm:gap-2">
          {stages.map((stage, idx) => {
            const isViewing = currentTab === stage.tab;
            const isDone = stage.status === 'completed';
            const isAttention = stage.status === 'attention';
            const Icon = STEP_ICONS[stage.number] || FolderGit2;

            return (
              <React.Fragment key={stage.id}>
                <button
                  type="button"
                  onClick={() => onSelectTab(stage.tab)}
                  title={`${stage.number}. ${stage.title} — ${stage.shortExplanation}`}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-all border ${
                    isViewing
                      ? 'border-accent-lime bg-accent-lime/10 text-txt-primary font-semibold shadow-sm'
                      : isAttention
                      ? 'border-status-warning/40 bg-status-warning/10 text-status-warning hover:border-status-warning'
                      : isDone
                      ? 'border-border/60 bg-surface-subtle text-txt-secondary hover:text-txt-primary hover:border-border'
                      : 'border-transparent text-txt-muted hover:text-txt-secondary hover:bg-surface-elevated/40'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 ${
                      isDone
                        ? 'bg-status-success text-black'
                        : isAttention
                        ? 'bg-status-warning text-black'
                        : isViewing
                        ? 'bg-accent-lime text-black font-extrabold'
                        : 'bg-surface-elevated text-txt-muted border border-border/80'
                    }`}
                  >
                    {isDone ? (
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    ) : isAttention ? (
                      <AlertTriangle className="h-2.5 w-2.5 stroke-[3]" />
                    ) : (
                      stage.number
                    )}
                  </span>
                  <span className="whitespace-nowrap tracking-tight">{stage.title}</span>
                </button>
                {idx < stages.length - 1 && (
                  <ArrowRight className="h-3 w-3 text-txt-muted/30 flex-shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
