import React from 'react';
import { INTERACTIVE_TOUR_STEPS, TourStep, tutorialStore } from '../../utils/tutorialData';
import { Sparkles, ArrowRight, ArrowLeft, X, Check } from 'lucide-react';

interface InteractiveTourOverlayProps {
  currentStepIndex: number;
  onNext: () => void;
  onPrev: () => void;
  onSkip: () => void;
  onFinish: () => void;
}

export const InteractiveTourOverlay: React.FC<InteractiveTourOverlayProps> = ({
  currentStepIndex,
  onNext,
  onPrev,
  onSkip,
  onFinish,
}) => {
  const step = INTERACTIVE_TOUR_STEPS[currentStepIndex];
  if (!step) return null;

  const isLast = currentStepIndex === INTERACTIVE_TOUR_STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-[90] pointer-events-none flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="pointer-events-auto sentry-panel-elevated rounded-xl max-w-md w-full p-5 border border-accent-lime shadow-2xl animate-fade-in space-y-4">
        {/* Step Header */}
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded bg-accent-lime/10 text-accent-lime">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="sentry-tag text-[10px] text-accent-lime font-bold">
              STEP {currentStepIndex + 1} OF {INTERACTIVE_TOUR_STEPS.length}
            </span>
          </div>

          <button
            onClick={onSkip}
            className="text-txt-muted hover:text-txt-primary text-xs font-mono p-1"
            title="Skip Tour"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-1.5">
          <h3 className="text-base font-bold text-txt-primary">
            {step.title}
          </h3>
          <p className="text-xs text-txt-secondary leading-relaxed">
            {step.content}
          </p>
        </div>

        {/* Progress Dots & Nav Controls */}
        <div className="flex items-center justify-between pt-2 border-t border-border">
          <div className="flex items-center gap-1.5">
            {INTERACTIVE_TOUR_STEPS.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === currentStepIndex
                    ? 'w-5 bg-accent-lime'
                    : i < currentStepIndex
                    ? 'w-1.5 bg-status-success'
                    : 'w-1.5 bg-border'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {currentStepIndex > 0 && (
              <button
                onClick={onPrev}
                className="px-3 py-1.5 rounded border border-border bg-surface text-txt-secondary hover:text-txt-primary text-xs font-mono transition-colors flex items-center gap-1"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Prev</span>
              </button>
            )}

            {isLast ? (
              <button
                onClick={onFinish}
                className="px-4 py-1.5 rounded bg-accent-lime text-black font-semibold text-xs hover:bg-[#c6e68d] transition-all flex items-center gap-1.5 shadow-sm"
              >
                <Check className="h-3.5 w-3.5 stroke-[3]" />
                <span>Complete Tour</span>
              </button>
            ) : (
              <button
                onClick={onNext}
                className="px-4 py-1.5 rounded bg-accent-lime text-black font-semibold text-xs hover:bg-[#c6e68d] transition-all flex items-center gap-1.5 shadow-sm"
              >
                <span>Next</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
