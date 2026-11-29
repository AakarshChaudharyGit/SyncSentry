import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { AnalysisFinding, AISuggestedRule, SourceFile } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/EmptyState';
import { useToast } from '../components/ui/ToastProvider';
import {
  FileCode2,
  Play,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Plus,
  Code2,
  Info,
} from 'lucide-react';

interface AnalysisPageProps {
  selectedProjectId: string | null;
  onNavigate?: (tab: string) => void;
}

export const AnalysisPage: React.FC<AnalysisPageProps> = ({ selectedProjectId, onNavigate }) => {
  const { notify } = useToast();
  const [analyzing, setAnalyzing] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [analysisScope, setAnalysisScope] = useState<string>('all');
  const [sourceFiles, setSourceFiles] = useState<SourceFile[]>([]);
  const [findings, setFindings] = useState<AnalysisFinding[]>([]);
  const [aiSuggestions, setAiSuggestions] = useState<AISuggestedRule[]>([]);
  const [aiMeta, setAiMeta] = useState<{ provider: string; fallback_used: boolean } | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedProjectId) return;
    setFindings([]);
    setAiSuggestions([]);
    setSummary(null);
    setError(null);
    api
      .getProject(selectedProjectId)
      .then((proj) => setSourceFiles(proj.source_files || []))
      .catch(() => setSourceFiles([]));
  }, [selectedProjectId]);

  const handleRunAnalysis = async () => {
    if (!selectedProjectId) return;
    setAnalyzing(true);
    setError(null);
    try {
      const res = await api.runAnalysis(selectedProjectId, analysisScope);
      setFindings(res.findings || []);
      setSummary(res.summary || 'Static AST analysis completed.');
      notify(`Codebase analysis completed (Scope: ${analysisScope}).`, 'success', 'AST PARSER');
    } catch (err: any) {
      setError(err.message || 'Analysis failed.');
      notify(err.message || 'Analysis failed', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAiSuggest = async () => {
    if (!selectedProjectId) return;
    setSuggesting(true);
    try {
      const res = await api.aiSuggestRules(selectedProjectId);
      setAiSuggestions(res.suggestions || []);
      setAiMeta({ provider: res.provider, fallback_used: res.fallback_used });
      notify(`Discovered ${res.suggestions?.length || 0} invariant candidate(s).`, 'info', 'RULE DISCOVERY');
    } catch (err: any) {
      notify(err.message || 'AI rule suggestion failed', 'error');
    } finally {
      setSuggesting(false);
    }
  };

  const handleApproveSuggestion = async (s: AISuggestedRule) => {
    if (!selectedProjectId) return;
    try {
      await api.createRule(selectedProjectId, {
        name: s.name,
        description: s.description,
        rule_type: s.rule_type,
        rule_definition: s.rule_definition,
        evaluation_scope: s.evaluation_scope || 'authoritative_state',
        checkpoint: s.checkpoint || 'after_commit',
        severity: s.severity || 'critical',
        source_type: aiMeta?.fallback_used ? 'heuristic' : 'llm',
        evidence: s.evidence,
        confidence: s.confidence,
        approval_status: 'approved',
      });
      notify(`Added '${s.name}' to approved invariants.`, 'success');
      setAiSuggestions((prev) => prev.filter((item) => item.name !== s.name));
    } catch (err: any) {
      notify(err.message || 'Could not save invariant', 'error');
    }
  };

  if (!selectedProjectId) {
    return (
      <EmptyState
        icon={<FileCode2 className="h-5 w-5" />}
        title="No Project Context Selected"
        description="Select or import a project in the Projects workspace to inspect source files and run static code analysis."
        action={
          onNavigate && (
            <button
              onClick={() => onNavigate('projects')}
              className="px-4 py-2 rounded bg-accent-lime text-black font-tech font-bold text-xs"
            >
              Go to Projects
            </button>
          )
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="STATIC PARSER & AST ENGINE"
        eyebrowColor="cyan"
        title="Code Analysis & Risk Discovery"
        subtitle="Inspect uploaded source files, detect state mutations and synchronization handlers, and discover candidate invariants with verifiable AST evidence."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-surface-subtle px-2.5 py-1 rounded border border-border">
              <span className="text-[10px] font-mono text-txt-muted uppercase font-bold">Scope:</span>
              <select
                value={analysisScope}
                onChange={(e) => setAnalysisScope(e.target.value)}
                className="bg-transparent text-xs font-mono text-txt-primary border-none focus:outline-none cursor-pointer"
              >
                <option value="all">Full Project (All Code)</option>
                <option value="src">Application Source (src/)</option>
                <option value="fixtures">All Fixtures (fixtures/)</option>
                <option value="faulty">Faulty Fixtures (B01–B05)</option>
                <option value="clean">Clean Controls (C01–C05)</option>
                <option value="fixture:B01_inventory_conflict">B01: Inventory Conflict</option>
                <option value="fixture:B02_duplicate_delivery">B02: Duplicate Delivery</option>
                <option value="fixture:B03_out_of_order_dependency">B03: Out-of-Order Dep</option>
                <option value="fixture:B04_booking_capacity">B04: Booking Capacity</option>
                <option value="fixture:B05_task_version_conflict">B05: Task Version Conflict</option>
                <option value="fixture:C01_valid_inventory">C01: Valid Inventory</option>
                <option value="fixture:C02_unique_event">C02: Unique Event</option>
                <option value="fixture:C03_dependency_satisfied">C03: Dependency Satisfied</option>
                <option value="fixture:C04_valid_booking">C04: Valid Booking</option>
                <option value="fixture:C05_valid_task_update">C05: Valid Task Update</option>
              </select>
            </div>
            <button
              onClick={handleAiSuggest}
              disabled={suggesting}
              className="px-4 py-2 rounded border border-accent-violet/40 bg-accent-violet/10 text-accent-violet font-tech font-bold text-xs hover:bg-accent-violet/20 transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              <Sparkles className={`h-3.5 w-3.5 ${suggesting ? 'animate-spin' : ''}`} />
              <span>{suggesting ? 'ANALYZING...' : 'AI SUGGEST INVARIANTS'}</span>
            </button>
            <button
              onClick={handleRunAnalysis}
              disabled={analyzing}
              className="px-4 py-2 rounded bg-accent-lime text-black font-tech font-bold text-xs hover:bg-[#d6ff70] shadow-glow-lime transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <Play className={`h-3.5 w-3.5 ${analyzing ? 'animate-spin' : ''}`} />
              <span>{analyzing ? 'PARSING AST...' : 'RUN CODE ANALYSIS'}</span>
            </button>
          </div>
        }
      />

      {error && (
        <div className="p-4 rounded border border-status-error/40 bg-status-error/10 text-status-error text-xs font-mono flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {summary && (
        <div className="sentry-panel rounded-lg p-4 border-accent-lime/40 bg-accent-lime/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-accent-lime flex-shrink-0" />
            <div>
              <div className="font-tech font-bold text-sm text-white">Analysis Complete</div>
              <p className="text-xs text-txt-secondary mt-0.5">{summary}</p>
            </div>
          </div>
          <span className="sentry-tag px-2.5 py-1 rounded border border-border bg-surface text-accent-cyan self-start sm:self-auto">
            {sourceFiles.length} SOURCE FILE(S)
          </span>
        </div>
      )}

      {/* Source Files Strip */}
      <div className="sentry-panel rounded-lg p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="sentry-tag text-txt-muted">INDEXED SOURCE FILES ({sourceFiles.length})</span>
          <span className="text-[11px] font-mono text-txt-muted">PYTHON · TYPESCRIPT · JAVASCRIPT</span>
        </div>
        {sourceFiles.length === 0 ? (
          <div className="text-xs font-mono text-txt-muted flex items-center gap-2">
            <Info className="h-3.5 w-3.5 text-accent-cyan" />
            <span>No external source files uploaded. Benchmark projects use built-in inventory sample AST targets.</span>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {sourceFiles.map((sf) => (
              <div
                key={sf.id}
                className="px-3 py-1.5 rounded border border-border bg-surface-subtle font-mono text-xs flex items-center gap-2"
              >
                <Code2 className="h-3.5 w-3.5 text-accent-cyan" />
                <span className="text-white">{sf.relative_path}</span>
                <span className="text-[10px] text-accent-lime uppercase">{sf.analysis_status}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* AI Suggested Candidates */}
      {aiSuggestions.length > 0 && (
        <div className="sentry-panel rounded-lg p-5 border-accent-violet/40 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-accent-violet" />
              <h3 className="font-tech font-bold text-sm text-white">
                Discovered Invariant Candidates ({aiSuggestions.length})
              </h3>
            </div>
            <span className="sentry-tag text-accent-violet">
              PROVIDER: {aiMeta?.provider?.toUpperCase()} {aiMeta?.fallback_used ? '(HEURISTIC FALLBACK)' : ''}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {aiSuggestions.map((s, idx) => (
              <div
                key={idx}
                className="p-4 rounded border border-border bg-surface-subtle flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-tech font-bold text-sm text-white">{s.name}</span>
                    <span className="font-mono text-[10px] text-accent-violet">
                      {(s.confidence * 100).toFixed(0)}% CONF
                    </span>
                  </div>
                  <p className="text-xs text-txt-secondary mt-1">{s.description}</p>
                  {s.evidence && (
                    <div className="mt-2 p-2 rounded bg-background border border-border font-mono text-[11px] text-accent-cyan truncate">
                      {s.evidence}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => handleApproveSuggestion(s)}
                  className="px-3 py-1.5 rounded bg-accent-lime text-black font-tech font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-[#d6ff70]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>APPROVE AS INVARIANT</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Findings List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-tech font-bold text-base text-white">
            Discovered Findings ({findings.length})
          </h3>
          <span className="text-xs font-mono text-txt-muted">EVIDENCE-GROUNDED AST OUTPUT</span>
        </div>

        {findings.length === 0 ? (
          <EmptyState
            icon={<Code2 className="h-5 w-5" />}
            title="No Findings Loaded"
            description="Run static code analysis to inspect models, state mutations, and synchronization handlers."
          />
        ) : (
          <div className="space-y-3">
            {findings.map((f, i) => {
              const isRisk = f.finding_type === 'concurrency_risk';
              const isHandler = f.finding_type === 'sync_handler';
              return (
                <div
                  key={f.id || i}
                  className={`sentry-panel rounded-lg p-5 ${
                    isRisk ? 'border-status-error/40' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`sentry-tag text-[9px] px-2 py-0.5 rounded border ${
                          isRisk
                            ? 'bg-status-error/10 text-status-error border-status-error/30'
                            : isHandler
                            ? 'bg-accent-lime/10 text-accent-lime border-accent-lime/30'
                            : 'bg-accent-violet/10 text-accent-violet border-accent-violet/30'
                        }`}
                      >
                        {f.finding_type.replace(/_/g, ' ')}
                      </span>
                      <span className="font-mono text-xs text-txt-muted">
                        {f.start_line ? `Lines ${f.start_line}–${f.end_line}` : 'Module scope'}
                      </span>
                      <span className="font-mono text-[10px] text-txt-muted uppercase">
                        · {f.detection_method}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-accent-cyan tabular-nums">
                      Confidence: {(f.confidence * 100).toFixed(0)}%
                    </span>
                  </div>

                  <p className="text-sm text-white mt-2.5 leading-relaxed">{f.description}</p>

                  {f.evidence && (
                    <div className="mt-3 p-3 rounded bg-background border border-border font-mono text-xs text-accent-lime overflow-x-auto">
                      <code>{f.evidence}</code>
                    </div>
                  )}

                  {f.limitations && f.limitations.length > 0 && (
                    <div className="mt-2.5 text-[11px] font-mono text-status-warning">
                      Note: {f.limitations.join(' ')}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
