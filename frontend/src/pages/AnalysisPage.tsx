import React, { useState } from 'react';
import { api } from '../services/api';
import { FileCode2, Play, CheckCircle2, AlertTriangle, ShieldCheck, Code, Layers } from 'lucide-react';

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
      setSummary(res.summary || 'Analysis complete.');
    } catch (err: any) {
      setError(err.message || 'Analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  if (!selectedProjectId) {
    return (
      <div className="p-12 text-center border border-dashed border-[#1B2632] rounded-xl bg-card">
        <FileCode2 className="h-10 w-10 text-txt-muted mx-auto mb-3" />
        <h3 className="text-base font-semibold text-white">No Project Selected</h3>
        <p className="text-xs text-txt-muted mt-1">Please select an active project to run static code analysis.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Code Analysis & Invariant Discovery</h2>
          <p className="text-sm text-txt-secondary mt-1">
            Analyze source code for data models, state mutations, and synchronization patterns.
          </p>
        </div>
        <button
          onClick={handleRunAnalysis}
          disabled={analyzing}
          className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-accent-primary text-background text-xs font-semibold hover:bg-accent-primary/90 disabled:opacity-50"
        >
          <Play className={`h-3.5 w-3.5 ${analyzing ? 'animate-spin' : ''}`} />
          <span>{analyzing ? 'Analyzing Codebase...' : 'Run Analysis'}</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-status-error/10 border border-status-error/30 text-status-error text-xs flex items-center space-x-2">
          <AlertTriangle className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}

      {summary && (
        <div className="p-4 rounded-lg bg-card border border-accent-primary/30 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <CheckCircle2 className="h-5 w-5 text-accent-primary" />
            <div>
              <span className="text-sm font-semibold text-white">Analysis Status: Completed</span>
              <p className="text-xs text-txt-secondary mt-0.5">{summary}</p>
            </div>
          </div>
          <span className="text-xs px-2.5 py-1 rounded bg-surface text-txt-muted font-mono">AST Parser v1.0.0</span>
        </div>
      )}

      {/* Findings List */}
      <div className="space-y-4">
        <h3 className="text-base font-semibold text-white">Discovered Synchronization Findings ({findings.length})</h3>
        {findings.length === 0 ? (
          <div className="p-10 text-center border border-dashed border-[#1B2632] rounded-xl bg-card">
            <Code className="h-8 w-8 text-txt-muted mx-auto mb-2" />
            <p className="text-sm text-txt-secondary">No analysis findings yet. Click 'Run Analysis' to inspect files.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {findings.map((f, i) => (
              <div key={i} className="p-4 rounded-xl bg-card border border-[#1B2632] hover:border-[#2D3D4E] transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                      f.finding_type === 'concurrency_risk'
                        ? 'bg-status-error/10 text-status-error border border-status-error/30'
                        : f.finding_type === 'sync_handler'
                        ? 'bg-accent-primary/10 text-accent-primary border border-accent-primary/30'
                        : 'bg-accent-secondary/10 text-accent-secondary border border-accent-secondary/30'
                    }`}>
                      {f.finding_type.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-txt-muted font-mono">
                      {f.start_line ? `Lines ${f.start_line}-${f.end_line}` : 'Global'}
                    </span>
                  </div>
                  <span className="text-xs text-txt-muted">Confidence: {(f.confidence * 100).toFixed(0)}%</span>
                </div>

                <p className="text-sm text-white font-medium mt-2">{f.description}</p>
                {f.evidence && (
                  <div className="mt-2.5 p-2 rounded bg-surface/70 border border-[#2D3D4E] font-mono text-xs text-accent-primary">
                    <code>{f.evidence}</code>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
