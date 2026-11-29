import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Project, ProjectReportPreview, PdfReportOptions } from '../types';
import { useToast } from './ui/ToastProvider';
import {
  FileText,
  Download,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Layers,
  ShieldCheck,
  RotateCcw,
  BarChart2,
  X,
  Loader2,
  Calendar,
  CheckSquare,
  Square,
  AlertCircle
} from 'lucide-react';

interface GeneratePdfReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProjectId: string | null;
  onProjectChange?: (id: string) => void;
}

export const GeneratePdfReportModal: React.FC<GeneratePdfReportModalProps> = ({
  isOpen,
  onClose,
  initialProjectId,
  onProjectChange,
}) => {
  const { notify } = useToast();

  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(initialProjectId || '');
  const [dateScope, setDateScope] = useState<'all' | '7d' | '30d' | 'custom'>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  // Scope options (default all true)
  const [includeSimulations, setIncludeSimulations] = useState<boolean>(true);
  const [includeFindings, setIncludeFindings] = useState<boolean>(true);
  const [includeReplays, setIncludeReplays] = useState<boolean>(true);
  const [includeBenchmarks, setIncludeBenchmarks] = useState<boolean>(true);
  const [includeAccuracy, setIncludeAccuracy] = useState<boolean>(true);

  // Preview & Generation state
  const [preview, setPreview] = useState<ProjectReportPreview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState<boolean>(false);
  const [generating, setGenerating] = useState<boolean>(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [lastDownloadedFile, setLastDownloadedFile] = useState<string | null>(null);

  // Load available projects
  useEffect(() => {
    if (isOpen) {
      api.getProjects()
        .then((res) => {
          setProjects(res.items || []);
          if (!selectedProjectId && res.items.length > 0) {
            setSelectedProjectId(initialProjectId || res.items[0].id);
          }
        })
        .catch((err) => notify(err.message || 'Failed to load projects', 'error'));
    }
  }, [isOpen]);

  // Sync initialProjectId
  useEffect(() => {
    if (initialProjectId) {
      setSelectedProjectId(initialProjectId);
    }
  }, [initialProjectId]);

  // Calculate effective date filter strings
  const getEffectiveDates = (): { start?: string; end?: string } => {
    if (dateScope === 'all') {
      return {};
    }
    if (dateScope === '7d') {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      return { start: d.toISOString().split('T')[0] };
    }
    if (dateScope === '30d') {
      const d = new Date();
      d.setDate(d.getDate() - 30);
      return { start: d.toISOString().split('T')[0] };
    }
    if (dateScope === 'custom') {
      return {
        start: startDate || undefined,
        end: endDate || undefined,
      };
    }
    return {};
  };

  // Fetch preview whenever selections change
  useEffect(() => {
    if (!isOpen || !selectedProjectId) {
      setPreview(null);
      return;
    }

    setLoadingPreview(true);
    setGenerationError(null);

    const dates = getEffectiveDates();
    const opts: PdfReportOptions = {
      start_date: dates.start,
      end_date: dates.end,
      include_simulations: includeSimulations,
      include_findings: includeFindings,
      include_replays: includeReplays,
      include_benchmarks: includeBenchmarks,
      include_accuracy: includeAccuracy,
    };

    api.getProjectReportPreview(selectedProjectId, opts)
      .then((data) => setPreview(data))
      .catch((err) => {
        setPreview(null);
        setGenerationError(err.message || 'Failed to load report preview');
      })
      .finally(() => setLoadingPreview(false));
  }, [
    isOpen,
    selectedProjectId,
    dateScope,
    startDate,
    endDate,
    includeSimulations,
    includeFindings,
    includeReplays,
    includeBenchmarks,
    includeAccuracy,
  ]);

  if (!isOpen) return null;

  const handleGeneratePdf = async () => {
    if (!selectedProjectId) {
      notify('Please select a project first', 'error');
      return;
    }

    setGenerating(true);
    setGenerationError(null);

    const dates = getEffectiveDates();
    const opts: PdfReportOptions = {
      start_date: dates.start,
      end_date: dates.end,
      include_simulations: includeSimulations,
      include_findings: includeFindings,
      include_replays: includeReplays,
      include_benchmarks: includeBenchmarks,
      include_accuracy: includeAccuracy,
    };

    try {
      const filename = await api.downloadProjectReportPdf(selectedProjectId, opts);
      setLastDownloadedFile(filename);
      notify(`Complete PDF report generated and downloaded: ${filename}`, 'success', 'PDF GENERATED');
    } catch (err: any) {
      setGenerationError(err.message || 'Failed to generate PDF report');
      notify(err.message || 'Failed to generate PDF report', 'error');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-2xl border border-border bg-surface shadow-2xl p-6 space-y-5 my-8">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-border pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded-full bg-accent-lime/20 text-accent-lime border border-accent-lime/30">
                AUDIT-READY EXPORT
              </span>
              <span className="text-[10px] font-mono uppercase text-txt-secondary">
                COMPLETE PROJECT REPORT
              </span>
            </div>
            <h2 className="text-lg font-tech font-bold text-white flex items-center gap-2">
              <FileText className="h-5 w-5 text-accent-lime" />
              Generate Complete PDF Report
            </h2>
            <p className="text-xs text-txt-secondary leading-relaxed">
              Synthesizes all static analysis findings, invariant candidates, deterministic multi-device simulation histories,
              failure forensic investigations, deterministic replays, ground-truth evaluations, and benchmark measurements into ONE comprehensive multi-page document.
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={generating}
            className="p-1 rounded-lg text-txt-muted hover:text-white hover:bg-surface-elevated transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Configuration Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Left Column: Project & Date Range */}
          <div className="space-y-3.5">
            {/* Project Selector */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-txt-primary uppercase tracking-wide flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-accent-lime" />
                Target Project
              </label>
              <select
                value={selectedProjectId}
                onChange={(e) => {
                  setSelectedProjectId(e.target.value);
                  if (onProjectChange) onProjectChange(e.target.value);
                }}
                disabled={generating}
                className="w-full px-3 py-2 rounded-lg border border-border bg-surface-elevated text-txt-primary font-mono text-xs focus:border-accent-lime focus:outline-none"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.is_sample ? '(Sample)' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Date Range Scope */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-txt-primary uppercase tracking-wide flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-accent-cyan" />
                Report Period Scope
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { id: 'all', label: 'All History' },
                  { id: '7d', label: 'Last 7 Days' },
                  { id: '30d', label: 'Last 30 Days' },
                  { id: 'custom', label: 'Custom Range' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setDateScope(s.id as any)}
                    className={`py-1.5 px-2 rounded font-mono text-[11px] border transition-colors ${
                      dateScope === s.id
                        ? 'border-accent-lime bg-accent-lime/10 text-accent-lime font-bold'
                        : 'border-border bg-surface-elevated text-txt-secondary hover:text-white'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {dateScope === 'custom' && (
                <div className="grid grid-cols-2 gap-2 pt-1.5">
                  <div>
                    <span className="text-[10px] font-mono text-txt-muted block mb-0.5">Start Date</span>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded border border-border bg-surface-elevated text-txt-primary font-mono text-xs"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-txt-muted block mb-0.5">End Date</span>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded border border-border bg-surface-elevated text-txt-primary font-mono text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Inclusion Checkboxes */}
          <div className="space-y-2.5 p-3.5 rounded-xl border border-border bg-surface-elevated">
            <span className="text-[11px] font-semibold text-txt-primary uppercase tracking-wide block border-b border-border pb-1.5">
              Included Audit Sections
            </span>

            <div className="space-y-2 text-xs">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeSimulations}
                  onChange={(e) => setIncludeSimulations(e.target.checked)}
                  disabled={generating}
                  className="rounded border-border text-accent-lime focus:ring-accent-lime"
                />
                <span className="text-txt-primary font-medium">All Simulation Runs (Passed, Failed, Blocked)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeFindings}
                  onChange={(e) => setIncludeFindings(e.target.checked)}
                  disabled={generating}
                  className="rounded border-border text-accent-lime focus:ring-accent-lime"
                />
                <span className="text-txt-primary font-medium">Complete Finding Register (Static & Invariants)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeReplays}
                  onChange={(e) => setIncludeReplays(e.target.checked)}
                  disabled={generating}
                  className="rounded border-border text-accent-lime focus:ring-accent-lime"
                />
                <span className="text-txt-primary font-medium">Deterministic Replay Records & Trace Comparison</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeAccuracy}
                  onChange={(e) => setIncludeAccuracy(e.target.checked)}
                  disabled={generating}
                  className="rounded border-border text-accent-lime focus:ring-accent-lime"
                />
                <span className="text-txt-primary font-medium">Ground-Truth Accuracy Evaluation (Labelled suite)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeBenchmarks}
                  onChange={(e) => setIncludeBenchmarks(e.target.checked)}
                  disabled={generating}
                  className="rounded border-border text-accent-lime focus:ring-accent-lime"
                />
                <span className="text-txt-primary font-medium">Manual vs SyncSentry Benchmark Timings</span>
              </label>
            </div>
          </div>
        </div>

        {/* Live Scope Preview Card */}
        <div className="p-4 rounded-xl border border-border bg-surface-elevated space-y-2.5">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <span className="text-[11px] font-semibold text-txt-primary uppercase tracking-wide flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-accent-lime" />
              Live Report Preview & Verification Scope
            </span>
            {loadingPreview && (
              <span className="text-[10px] font-mono text-accent-cyan flex items-center gap-1">
                <Loader2 className="h-3 w-3 animate-spin" />
                Recalculating...
              </span>
            )}
          </div>

          {preview ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 text-xs">
              <div className="p-2.5 rounded-lg bg-surface border border-border space-y-0.5">
                <span className="text-[10px] font-mono text-txt-muted uppercase">Analysis Runs</span>
                <p className="font-tech font-bold text-base text-white">{preview.overview_counts.code_analysis_runs}</p>
                <span className="text-[10px] text-txt-secondary block">
                  {preview.overview_counts.total_files_analysed} files analysed
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-surface border border-border space-y-0.5">
                <span className="text-[10px] font-mono text-txt-muted uppercase">Total Findings</span>
                <p className="font-tech font-bold text-base text-white">{preview.overview_counts.total_findings}</p>
                <span className="text-[10px] text-txt-secondary block">
                  {preview.final_summary.verified_errors} verified failures
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-surface border border-border space-y-0.5">
                <span className="text-[10px] font-mono text-txt-muted uppercase">Simulation Runs</span>
                <p className="font-tech font-bold text-base text-white">{preview.overview_counts.simulation_runs}</p>
                <span className="text-[10px] text-txt-secondary block">
                  {preview.final_summary.successful_simulations} passed, {preview.final_summary.failed_simulations} failed
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-surface border border-border space-y-0.5">
                <span className="text-[10px] font-mono text-txt-muted uppercase">Replays & Accuracy</span>
                <p className="font-tech font-bold text-base text-white">
                  {preview.overview_counts.replay_runs} Replays
                </p>
                <span className="text-[10px] text-txt-secondary block">
                  Accuracy: {preview.final_summary.accuracy_evaluation_status}
                </span>
              </div>
            </div>
          ) : (
            <div className="py-4 text-center text-xs text-txt-muted">
              {loadingPreview ? 'Loading scope parameters...' : 'No project data available for preview.'}
            </div>
          )}
        </div>

        {/* Error Banner */}
        {generationError && (
          <div className="p-3 rounded-lg border border-status-error/40 bg-status-error/10 text-status-error text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <span>{generationError}</span>
          </div>
        )}

        {/* Success Banner */}
        {lastDownloadedFile && !generating && (
          <div className="p-3 rounded-lg border border-accent-lime/40 bg-accent-lime/10 text-accent-lime text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
              <span>Downloaded: <b>{lastDownloadedFile}</b></span>
            </div>
            <button
              onClick={handleGeneratePdf}
              className="text-xs font-mono underline hover:text-white"
            >
              Download Again
            </button>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-border pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={generating}
            className="px-4 py-2 rounded-lg border border-border text-txt-secondary hover:text-white font-mono text-xs transition-colors"
          >
            Close
          </button>

          <button
            type="button"
            onClick={handleGeneratePdf}
            disabled={generating || !selectedProjectId}
            className="px-5 py-2.5 rounded-lg bg-accent-lime text-black font-tech font-bold text-xs hover:bg-[#d6ff70] shadow-glow-lime flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-black" />
                <span>Generating & Downloading PDF...</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4 text-black" />
                <span>Generate & Download PDF</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
