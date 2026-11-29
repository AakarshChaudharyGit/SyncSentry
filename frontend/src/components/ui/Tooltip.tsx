import React, { useState } from 'react';
import { HelpCircle, Info } from 'lucide-react';

interface TooltipProps {
  content: string;
  term?: string;
  title?: string;
  children?: React.ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
}

export const GLOSSARY: Record<string, { title: string; def: string; simple: string }> = {
  invariant: {
    title: 'Invariant',
    def: 'A business constraint that must always hold true across all authoritative states.',
    simple: 'A golden rule that must never be broken (e.g. product stock cannot drop below zero).',
  },
  lww: {
    title: 'Last-Write-Wins (LWW)',
    def: 'Naive conflict resolution using highest timestamp, discarding earlier concurrent updates.',
    simple: 'Whichever device syncs last overwrites previous changes, often wiping out other users\' sales.',
  },
  unsafe_additive: {
    title: 'Unsafe Additive Merge',
    def: 'Blind delta aggregation without authoritative state invariant precondition verification.',
    simple: 'Blindly adds or subtracts all numbers without checking if stock is actually available.',
  },
  validated: {
    title: 'Validated Transactional',
    def: 'Atomic state validation against authoritative preconditions before accepting commits.',
    simple: 'Safe mode: Checks rules first. If an order would cause negative stock, it is safely rejected.',
  },
  idempotent: {
    title: 'Idempotent Ledger',
    def: 'Deduplicated event accounting guaranteeing exactly-once side-effects under network retries.',
    simple: 'Prevents double-counting: If the network retries the same sale twice, it only charges once.',
  },
  replay: {
    title: 'Deterministic Replay',
    def: 'Byte-for-byte state recreation using fixed seed logical clock event schedules.',
    simple: 'Re-runs the exact same test with 100% identical results so you can study and fix bugs.',
  },
  authoritative: {
    title: 'Authoritative State',
    def: 'The canonical single source of truth validated by server invariants.',
    simple: 'The main server balance that all offline devices eventually synchronize with.',
  },
  convergence: {
    title: 'Convergence',
    def: 'Property where distributed nodes reach identical final states after synchronizing.',
    simple: 'When all phones and servers end up agreeing on the exact same final data.',
  },
};

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  term,
  title,
  children,
  side = 'top',
  className = '',
}) => {
  const [visible, setVisible] = useState(false);

  // If a known glossary term is provided, use friendly definitions
  const glossaryItem = term ? GLOSSARY[term.toLowerCase()] : null;
  const tooltipTitle = title || glossaryItem?.title;
  const tooltipText = glossaryItem ? glossaryItem.simple : content;

  return (
    <span
      className={`relative inline-flex items-center group ${className}`}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onClick={() => setVisible(!visible)}
    >
      {children ? (
        children
      ) : (
        <span className="inline-flex items-center gap-1 cursor-help text-txt-muted hover:text-accent-lime transition-colors">
          <HelpCircle className="h-3.5 w-3.5" />
        </span>
      )}

      {visible && (
        <span
          className={`absolute z-50 pointer-events-none px-3 py-2 rounded-lg bg-surface-elevated border border-border shadow-panel text-left font-sans text-xs text-txt-primary min-w-[220px] max-w-xs transition-opacity duration-150 ${
            side === 'top'
              ? 'bottom-full left-1/2 -translate-x-1/2 mb-2'
              : side === 'bottom'
              ? 'top-full left-1/2 -translate-x-1/2 mt-2'
              : side === 'left'
              ? 'right-full top-1/2 -translate-y-1/2 mr-2'
              : 'left-full top-1/2 -translate-y-1/2 ml-2'
          }`}
        >
          {tooltipTitle && (
            <span className="block font-semibold text-accent-lime text-[11px] mb-1 flex items-center gap-1.5">
              <Info className="h-3 w-3" />
              {tooltipTitle}
            </span>
          )}
          <span className="block text-[11px] text-txt-secondary leading-snug">
            {tooltipText}
          </span>
          {glossaryItem && (
            <span className="block mt-1 pt-1 border-t border-border/60 text-[10px] text-txt-muted italic">
              {glossaryItem.def}
            </span>
          )}
        </span>
      )}
    </span>
  );
};
