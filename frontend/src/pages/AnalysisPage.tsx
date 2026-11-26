import React, { useState } from 'react';
import { api } from '../services/api';
import { FileCode2, Play, CheckCircle2, AlertTriangle, ShieldCheck, Code, Layers, Terminal } from 'lucide-react';

interface AnalysisPageProps {
  selectedProjectId: string | null;
}

export const AnalysisPage: React.FC<AnalysisPageProps> = ({ selectedProjectId }) => {
  const [analyzing, setAnalyzing] = useState(false);
  const [findings, setFindings] = useState<any[]>([]);
  const [summary, setSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRunAnalysis = async () => {
    if (!selectedProjectId) return;
    setAnalyzing(true);
    setError(null);
    try {
      const res = await api.runAnalysis(selectedProjectId);
      setFindings(res.findings || []);
      setSummary(res.summary || 'AST inspection complete.');
    } catch (err: any) {
      setError(err.message || 'Analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  if (!selectedProjectId) {
    return (
      <div className="py-16 text-center border border-dashed border-border rounded-xl cyber-panel">
        <FileCode2 className="h-10 w-10 text-txt-muted mx-auto mb-3" />
        <h3 className="text-base font-tech font-bold text-white">NO PROJECT CONTEXT SELECTED</h3>
        <p className="text-xs font-mono text-txt-muted mt-1">Please select an active project to run static code analysis.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <span className="cyber-tag text-accent-cyan">STATIC PARSER & AST ENGINE</span>
          <h2 className="text-2xl font-display font-bold text-white tracking-tight mt-1">
            Codebase Analysis & Invariant Extraction
          </h2>
        </div>

        <button
          onClick={handleRunAnalysis}
          disabled={analyzing}
          className="px-5 py-2 rounded-lg bg-accent-lime text-black font-tech font-bold text-xs hover:bg-[#d6ff70] hover:shadow-glow-lime transition-all flex items-center space-x-2 disabled:opacity-50"
        >
          <Play className={`h-3.5 w-3.5 ${analyzing ? 'animate-spin' : ''}`} />
          <span>{analyzing ? 'PARSING AST...' : 'TRIGGER STATIC ANALYSIS'}</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-status-error/10 border border-status-error/30 text-status-error text-xs font-mono flex items-center space-x-2">
          <AlertTriangle className="h-4 w-4 flex-shrink-0" />
          <span>ERROR: {error}</span>
        </div>
      )}

      {summary && (
        <div className="cyber-panel p-4 rounded-xl border border-accent-lime/40 bg-accent-lime/5 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <CheckCircle2 className="h-5 w-5 text-accent-lime flex-shrink-0" />
            <div>
              <span className="font-tech font-bold text-sm text-white">AST PARSER EXECUTION COMPLETED</span>
              <p className="text-xs text-txt-secondary mt-0.5 font-sans">{summary}</p>
            </div>
          </div>
          <span className="cyber-tag px-2.5 py-1 rounded bg-surface font-mono text-accent-cyan border border-border">
            PYTHON / JS / TS
          </span>
        </div>
      )}

      {/* Findings Inventory */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-tech font-bold text-base text-white tracking-wide">
            DISCOVERED CONCURRENCY FINDINGS ({findings.length})
          </h3>
          <span className="text-xs font-mono text-txt-muted">TARGET: MODELS · MUTATIONS · HANDLERS</span>
        </div>

        {findings.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-border rounded-xl cyber-panel">
            <Code className="h-8 w-8 text-txt-muted mx-auto mb-2" />
            <p className="text-xs font-mono text-txt-muted">No findings registered. Run analysis to inspect models and synchronization operations.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {findings.map((f, i) => {
              const isRisk = f.finding_type === 'concurrency_risk';
              const isHandler = f.finding_type === 'sync_handler';
              return (
                <div
                  key={i}
                  className={`cyber-panel p-5 rounded-xl border transition-all ${
                    isRisk ? 'border-status-error/40 bg-surface' : 'border-border bg-surface hover:border-border-bright'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className={`cyber-tag text-[9px] px-2 py-0.5 rounded ${
                        isRisk
                          ? 'bg-status-error/10 text-status-error border border-status-error/30'
                          : isHandler
                          ? 'bg-accent-lime/10 text-accent-lime border border-accent-lime/30'
                          : 'bg-accent-violet/10 text-accent-violet border border-accent-violet/30'
                      }`}>
                        {f.finding_type.toUpperCase().replace('_', ' ')}
                      </span>
                      <span className="font-mono text-xs text-txt-muted">
                        {f.start_line ? `Lines ${f.start_line}–${f.end_line}` : 'Global Context'}
                      </span>
                    </div>

                    <span className="font-mono text-xs text-accent-cyan">
                      Confidence: {(f.confidence * 100).toFixed(0)}%
                    </span>
                  </div>

                  <p className="text-sm font-sans font-medium text-white mt-2 leading-relaxed">
                    {f.description}
                  </p>

                  {f.evidence && (
                    <div className="mt-3 p-3 rounded-lg bg-background border border-border font-mono text-xs text-accent-lime flex items-center justify-between">
                      <code>{f.evidence}</code>
                      <span className="cyber-tag text-[9px] text-txt-muted">AST EVIDENCE</span>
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
