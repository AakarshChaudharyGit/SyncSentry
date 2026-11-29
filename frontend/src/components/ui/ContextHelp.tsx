import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';

interface ContextHelpProps {
  title: string;
  explanation: string;
  deepDive?: string;
  className?: string;
}

export const ContextHelp: React.FC<ContextHelpProps> = ({
  title,
  explanation,
  deepDive,
  className = '',
}) => {
  const [open, setOpen] = useState(false);

  return (
    <div className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-label={`Help: ${title}`}
        title={`What is ${title}?`}
        className="text-txt-muted hover:text-accent-lime transition-colors p-0.5 align-middle focus:outline-none"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
            }}
          />
          <div
            className="absolute left-0 sm:left-auto sm:right-0 mt-1 w-72 sm:w-80 p-3.5 rounded-lg bg-surface-elevated border border-border shadow-panel z-50 text-left font-sans animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border pb-1.5 mb-2">
              <span className="font-semibold text-xs text-txt-primary flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-accent-lime" />
                {title}
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-[10px] font-mono text-txt-muted hover:text-txt-primary"
              >
                Close
              </button>
            </div>
            <p className="text-xs text-txt-secondary leading-relaxed">
              {explanation}
            </p>
            {deepDive && (
              <div className="mt-2.5 pt-2 border-t border-border/80 text-[11px] font-mono text-accent-cyan leading-snug">
                {deepDive}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
