import React, { useState } from 'react';
import { SimulationViolation } from '../types';
import {
  AlertTriangle,
  ShieldAlert,
  Code2,
  FileCode,
  RotateCcw,
  CheckCircle2,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Layers,
  ArrowRight,
  Info,
} from 'lucide-react';

interface ErrorEvidenceCardProps {
  violation: SimulationViolation;
  strategyId?: string;
  simulationId?: string;
  onReplay?: () => void;
  onNavigate?: (tab: string) => void;
  expandedDefault?: boolean;
}

export const ErrorEvidenceCard: React.FC<ErrorEvidenceCardProps> = ({
  violation,
  strategyId,
  simulationId,
  onReplay,
  onNavigate,
  expandedDefault = false,
}) => {
  const [technicalExpanded, setTechnicalExpanded] = useState(expandedDefault);
  const [showEventTrace, setShowEventTrace] = useState(false);

  const severityColor =
    violation.severity === 'critical'
      ? 'text-status-error border-status-error/40 bg-status-error/10'
      : violation.severity === 'warning'
      ? 'text-status-warning border-status-warning/40 bg-status-warning/10'
      : 'text-accent-cyan border-accent-cyan/40 bg-accent-cyan/10';

  return (
    <div className="sentry-panel rounded-2xl p-5 border border-border bg-surface space-y-4 transition-all">
      {/* Top Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3.5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded-full border ${severityColor}`}>
              {violation.severity || 'CRITICAL'}
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-surface-elevated text-txt-secondary border border-border">
              {violation.category || 'INVARIANT VIOLATION'}
            </span>
            {violation.verified_invariant_violation ? (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-status-error/20 text-status-error border border-status-error/30 flex items-center gap-1 font-bold">
                <ShieldAlert className="h-3 w-3" />
                VERIFIED INVARIANT VIOLATION
              </span>
            ) : (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-status-warning/20 text-status-warning border border-status-warning/30">
                STATIC / HEURISTIC WARNING
              </span>
            )}
          </div>
          <h3 className="font-tech font-bold text-base text-white pt-1">
            {violation.title || `Finding: ${violation.violation_type.replace(/_/g, ' ').toUpperCase()}`}
          </h3>
          <p className="text-xs text-txt-secondary leading-relaxed max-w-2xl">
            {violation.explanation}
          </p>
        </div>

        {onReplay && (
          <button
            onClick={onReplay}
            className="px-3 py-1.5 rounded-lg border border-accent-cyan/40 bg-accent-cyan/10 text-accent-cyan text-xs font-mono font-bold hover:bg-accent-cyan/20 flex items-center gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>REPLAY BUG</span>
          </button>
        )}
      </div>

      {/* 4 Core Evidence Quadrants */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        {/* Expected Condition */}
        <div className="p-3.5 rounded-xl border border-accent-lime/30 bg-accent-lime/5 space-y-1">
          <span className="text-[10px] font-mono text-accent-lime uppercase font-bold tracking-wider">
            EXPECTED BEHAVIOUR
          </span>
          <p className="text-accent-lime font-mono text-xs font-semibold">
            {violation.expected_condition || 'Invariant maintained: stock >= 0, updates preserved lossless.'}
          </p>
        </div>

        {/* Actual Observed Behaviour */}
        <div className="p-3.5 rounded-xl border border-status-error/30 bg-status-error/5 space-y-1">
          <span className="text-[10px] font-mono text-status-error uppercase font-bold tracking-wider">
            ACTUAL OBSERVED BEHAVIOUR
          </span>
          <p className="text-status-error font-mono text-xs font-semibold">
            {violation.actual_result || 'Invariant violated under merge strategy.'}
          </p>
        </div>

        {/* Related Invariant Rule */}
        <div className="p-3.5 rounded-xl border border-border bg-surface-elevated space-y-1">
          <span className="text-[10px] font-mono text-accent-cyan uppercase font-bold tracking-wider">
            RELATED BUSINESS INVARIANT
          </span>
          <p className="text-white font-mono text-xs">
            {violation.rule_name || violation.rule_id}
          </p>
          {violation.affected_entity && (
            <div className="text-[11px] text-txt-muted">
              Entity: {violation.affected_entity} ({violation.affected_record || 'All records'})
            </div>
          )}
        </div>

        {/* Source File Location */}
        <div className="p-3.5 rounded-xl border border-border bg-surface-elevated space-y-1">
          <span className="text-[10px] font-mono text-accent-violet uppercase font-bold tracking-wider">
            SOURCE FILE & CODE LOCATION
          </span>
          <div className="flex items-center gap-1.5 text-txt-primary font-mono text-xs">
            <FileCode className="h-3.5 w-3.5 text-accent-violet" />
            {violation.source_file ? (
              <span>
                {violation.source_file}
                {violation.line_number ? ` : Line ${violation.line_number}` : ''}
              </span>
            ) : (
              <span className="text-txt-muted italic">Evidence location unavailable in static AST</span>
            )}
          </div>
        </div>
      </div>

      {/* Suggested Investigation Steps */}
      {violation.suggested_steps && violation.suggested_steps.length > 0 && (
        <div className="p-3.5 rounded-xl border border-accent-lime/20 bg-surface-elevated space-y-2">
          <div className="text-[10px] font-mono text-accent-lime uppercase font-bold">
            SUGGESTED INVESTIGATION STEPS
          </div>
          <ul className="space-y-1 text-xs text-txt-secondary">
            {violation.suggested_steps.map((step, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-accent-lime font-mono">→</span>
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Expandable Advanced Technical Evidence */}
      <div className="pt-2 border-t border-border">
        <button
          type="button"
          onClick={() => setTechnicalExpanded((v) => !v)}
          className="text-xs font-mono text-txt-muted hover:text-white flex items-center gap-1.5 transition-colors"
        >
          {technicalExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          <span>{technicalExpanded ? 'Hide Advanced Technical Evidence' : 'Show Advanced Technical Evidence'}</span>
        </button>

        {technicalExpanded && (
          <div className="mt-3 space-y-3 pt-2">
            {/* Code Evidence snippet */}
            {violation.code_evidence && (
              <div className="space-y-1">
                <div className="text-[10px] font-mono text-txt-muted uppercase">Relevant Code Evidence:</div>
                <pre className="p-3 rounded-lg bg-surface-subtle border border-border text-[11px] font-mono text-accent-cyan overflow-x-auto whitespace-pre-wrap">
                  {violation.code_evidence}
                </pre>
              </div>
            )}

            {/* Event Sequence */}
            {violation.event_sequence && violation.event_sequence.length > 0 && (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setShowEventTrace((v) => !v)}
                  className="text-[11px] font-mono text-accent-cyan hover:underline flex items-center gap-1"
                >
                  <Layers className="h-3 w-3" />
                  <span>
                    {showEventTrace ? 'Collapse Event Sequence' : `View Full Event Sequence (${violation.event_sequence.length} Steps)`}
                  </span>
                </button>

                {showEventTrace && (
                  <div className="space-y-1.5 mt-2 max-h-60 overflow-y-auto pr-1">
                    {violation.event_sequence.map((step, idx) => (
                      <div
                        key={idx}
                        className="p-2 rounded bg-surface-subtle border border-border text-[11px] font-mono flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-txt-muted">#{step.step}</span>
                          <span className="text-accent-cyan">{step.device_id}</span>
                          <span className="text-white font-semibold">{step.action}</span>
                        </div>
                        <span className="text-txt-secondary truncate">{step.explanation}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Quick Navigation Links */}
            <div className="flex items-center gap-3 pt-2 text-[11px] font-mono text-txt-muted">
              {onNavigate && (
                <>
                  <button onClick={() => onNavigate('rules')} className="hover:text-accent-lime hover:underline">
                    View Business Rules →
                  </button>
                  <button onClick={() => onNavigate('scenarios')} className="hover:text-accent-lime hover:underline">
                    View Scenarios →
                  </button>
                  <button onClick={() => onNavigate('simulations')} className="hover:text-accent-lime hover:underline">
                    View Simulations →
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
