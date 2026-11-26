import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { 
  ShieldAlert, Download, GitCompare, RefreshCw, AlertTriangle, 
  CheckCircle2, FileText, ArrowRight, ShieldCheck, Zap, Activity, Bug
} from 'lucide-react';

interface ConsistencyPageProps {
  selectedProjectId: string | null;
}

export const ConsistencyPage: React.FC<ConsistencyPageProps> = ({ selectedProjectId }) => {
  const [reports, setReports] = useState<any[]>([]);
  const [selectedReport, setSelectedReport] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeStrategyTab, setActiveStrategyTab] = useState<'current' | 'comparator'>('current');

  const loadReports = async () => {
    if (!selectedProjectId) return;
    setLoading(true);
    try {
      const res = await api.getReports(selectedProjectId);
      setReports(res.items);
      if (res.items.length > 0 && !selectedReport) {
        setSelectedReport(res.items[0]);
      }
    } catch (err: any) {
      alert('Failed to load reports: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [selectedProjectId]);

  const handleExport = (reportId: string) => {
    window.open(`/api/reports/${reportId}/export`, '_blank');
  };

  if (!selectedProjectId) {
    return (
      <div className="p-16 text-center border border-dashed border-white/10 rounded-2xl bg-midnight-surface/50 backdrop-blur-md max-w-xl mx-auto my-12">
        <div className="w-14 h-14 rounded-xl bg-status-error/10 border border-status-error/20 flex items-center justify-center mx-auto mb-4 text-status-error">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-display font-semibold text-white tracking-wide">No Active Workspace Selected</h3>
        <p className="text-xs text-text-secondary mt-2 leading-relaxed">
          Select a project workspace to inspect consistency audits, invariant violation forensics, and reproducible failure telemetry.
        </p>
      </div>
    );
  }

  const reportData = selectedReport?.report_data;
  const violations = reportData?.violations || [];
  const hasViolations = violations.length > 0;

  return (
    <div className="space-y-8 pb-12">
      {/* Editorial Header */}
      <div className="border-b border-white/5 pb-6">
        <div className="flex items-center space-x-2 text-[10px] font-mono uppercase tracking-widest text-accent-violet mb-2">
          <ShieldCheck className="h-3 w-3" />
          <span>// INVARIANT AUDIT & CONVERGENCE FORENSICS</span>
        </div>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight">
              Consistency & Failure Analysis
            </h1>
            <p className="text-xs text-text-secondary mt-1 max-w-2xl leading-relaxed">
              Verify state convergence across distributed nodes, inspect broken business invariants, and compare synchronization strategies.
            </p>
          </div>
          {selectedReport && (
            <button
              onClick={() => handleExport(selectedReport.id)}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-accent-lime text-background font-mono font-bold text-xs hover:bg-accent-lime/90 transition-all shadow-lg shadow-accent-lime/20"
            >
              <Download className="h-4 w-4" />
              <span>EXPORT REPRODUCIBLE REPORT (.JSON)</span>
            </button>
          )}
        </div>
      </div>

      {/* Strategy Mode Switcher */}
      <div className="flex items-center space-x-2 border-b border-white/10 pb-1">
        <button
          onClick={() => setActiveStrategyTab('current')}
          className={`px-4 py-2 text-xs font-mono font-bold transition-all border-b-2 flex items-center space-x-2 ${
            activeStrategyTab === 'current'
              ? 'border-accent-lime text-white'
              : 'border-transparent text-text-muted hover:text-text-secondary'
          }`}
        >
          <Activity className="h-3.5 w-3.5 text-accent-lime" />
          <span>AUDIT FORENSICS & VIOLATIONS</span>
        </button>
        <button
          onClick={() => setActiveStrategyTab('comparator')}
          className={`px-4 py-2 text-xs font-mono font-bold transition-all border-b-2 flex items-center space-x-2 ${
            activeStrategyTab === 'comparator'
              ? 'border-accent-cyan text-white'
              : 'border-transparent text-text-muted hover:text-text-secondary'
          }`}
        >
          <GitCompare className="h-3.5 w-3.5 text-accent-cyan" />
          <span>STRATEGY COMPARISON MATRIX</span>
        </button>
      </div>

      {activeStrategyTab === 'comparator' ? (
        /* Signature Component D: Strategy Comparator */
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-midnight-surface/80 border border-white/10 shadow-xl space-y-4">
            <div className="flex items-center space-x-2 text-xs font-mono text-accent-cyan uppercase tracking-wider">
              <GitCompare className="h-4 w-4" />
              <span>SYNCHRONIZATION STRATEGY COMPARISON ENGINE</span>
            </div>
            <p className="text-xs text-text-secondary max-w-3xl leading-relaxed">
              Compare how different conflict resolution algorithms handle the identical multi-device concurrent sale vector (Initial Stock: 10, Device A: 7, Device B: 5).
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
              {/* Strategy 1: Last-Write-Wins */}
              <div className="p-5 rounded-xl bg-midnight-card border border-status-error/30 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-status-error animate-pulse" />
                    <span className="font-mono font-bold text-sm text-white">Last-Write-Wins (LWW)</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-status-error/20 text-status-error font-bold">
                    UNSAFE FOR INVARIANTS
                  </span>
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Blindly applies events in timestamp order. Disregards business invariants like non-negative inventory.
                </p>

                <div className="p-3.5 rounded-lg bg-midnight-surface/80 font-mono text-xs space-y-2 border border-white/5">
                  <div className="flex justify-between">
                    <span className="text-text-muted">Final Central Stock:</span>
                    <span className="text-status-error font-bold">-2 units (OVER-ALLOCATION)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Device A Acceptance:</span>
                    <span className="text-accent-lime">Accepted (Sale 7)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Device B Acceptance:</span>
                    <span className="text-accent-lime">Accepted (Sale 5)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Invariant Status:</span>
                    <span className="text-status-error font-bold">VIOLATED (NON_NEGATIVE_INVENTORY)</span>
                  </div>
                </div>

                <div className="text-[11px] font-mono text-text-muted bg-white/5 p-2.5 rounded">
                  ⚠️ Root Cause: Naive LWW overwrites without verifying precondition (stock &gt;= quantity).
                </div>
              </div>

              {/* Strategy 2: Reject on Conflict */}
              <div className="p-5 rounded-xl bg-midnight-card border border-accent-lime/30 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-accent-lime" />
                    <span className="font-mono font-bold text-sm text-white">Reject on Conflict</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-accent-lime/20 text-accent-lime font-bold">
                    INVARIANT PRESERVING
                  </span>
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Verifies preconditions against authoritative state before applying. Rejects operations that violate business invariants.
                </p>

                <div className="p-3.5 rounded-lg bg-midnight-surface/80 font-mono text-xs space-y-2 border border-white/5">
                  <div className="flex justify-between">
                    <span className="text-text-muted">Final Central Stock:</span>
                    <span className="text-accent-lime font-bold">3 units (PRESERVED)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Device A Acceptance:</span>
                    <span className="text-accent-lime">Accepted (Sale 7 applied)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Device B Acceptance:</span>
                    <span className="text-accent-violet">Rejected (Insufficient Stock)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Invariant Status:</span>
                    <span className="text-accent-lime font-bold">CLEAN (stock &gt;= 0 preserved)</span>
                  </div>
                </div>

                <div className="text-[11px] font-mono text-text-muted bg-white/5 p-2.5 rounded">
                  ✓ Result: Safe distributed convergence with explicit compensatory notification to Device B.
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Audit Forensics View */
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Reports Sidebar */}
          <div className="p-5 rounded-2xl bg-midnight-surface/80 border border-white/10 space-y-3 lg:col-span-1">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono font-bold text-text-muted uppercase tracking-wider">
                EXECUTION LOGS ({reports.length})
              </span>
              <span className="text-[10px] font-mono text-accent-lime">JSON/DB</span>
            </div>

            {reports.length === 0 ? (
              <p className="text-xs text-text-muted font-mono py-8 text-center">
                No simulation reports recorded yet. Run a simulation to populate.
              </p>
            ) : (
              <div className="space-y-2">
                {reports.map((r) => {
                  const isSelected = selectedReport?.id === r.id;
                  const repViolations = r.report_data?.violations || [];
                  const repHasViolations = repViolations.length > 0;
                  return (
                    <div
                      key={r.id}
                      onClick={() => setSelectedReport(r)}
                      className={`p-3.5 rounded-xl cursor-pointer text-xs transition-all border ${
                        isSelected 
                          ? 'bg-midnight-card border-accent-lime shadow-lg shadow-accent-lime/5' 
                          : 'bg-midnight-card/40 border-white/5 hover:border-white/15'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-white truncate max-w-[120px]">
                          {r.report_data?.strategy_id || 'UNKNOWN'}
                        </span>
                        <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                          repHasViolations 
                            ? 'bg-status-error/20 text-status-error border border-status-error/30' 
                            : 'bg-accent-lime/20 text-accent-lime border border-accent-lime/30'
                        }`}>
                          {repHasViolations ? 'VIOLATIONS' : 'CLEAN'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-mono text-text-muted mt-2">
                        <span>{new Date(r.created_at).toLocaleTimeString()}</span>
                        <span className="text-text-secondary">{r.report_data?.scenario_name?.slice(0, 16) || 'Scenario'}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Report Inspection Body */}
          <div className="lg:col-span-3 space-y-6">
            {!reportData ? (
              <div className="p-16 text-center border border-dashed border-white/10 rounded-2xl bg-midnight-surface/50">
                <FileText className="h-10 w-10 text-text-muted mx-auto mb-3" />
                <p className="text-xs font-mono text-text-secondary">Select an execution report from the sidebar to inspect forensic telemetry.</p>
              </div>
            ) : (
              <>
                {/* Telemetry Summary Banner */}
                <div className="p-6 rounded-2xl bg-midnight-surface/80 border border-white/10 shadow-xl space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-3">
                    <div className="flex items-center space-x-3">
                      <span className="font-display font-bold text-white text-base">
                        {reportData.scenario_name || 'Simulation Trace'}
                      </span>
                      <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-accent-cyan">
                        STRATEGY: {reportData.strategy_id}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-text-muted">
                      ENGINE VERIFIED // PROTOCOL V3.1
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 font-mono">
                    <div className="p-3.5 rounded-xl bg-midnight-card border border-white/5">
                      <span className="text-text-muted block text-[10px] uppercase tracking-wider">CONVERGENCE OUTCOME</span>
                      <span className={`text-base font-bold uppercase mt-1 block ${
                        reportData.convergence === 'converged' ? 'text-accent-lime' : 'text-status-warning'
                      }`}>
                        {reportData.convergence || 'UNKNOWN'}
                      </span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-midnight-card border border-white/5">
                      <span className="text-text-muted block text-[10px] uppercase tracking-wider">AUTHORITATIVE STOCK</span>
                      <span className="text-base font-bold text-white mt-1 block">
                        {reportData.final_state?.products?.P101?.stock ?? 'N/A'}{' '}
                        <span className="text-xs text-text-muted font-normal">UNITS</span>
                      </span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-midnight-card border border-white/5">
                      <span className="text-text-muted block text-[10px] uppercase tracking-wider">VIOLATIONS DETECTED</span>
                      <span className={`text-base font-bold mt-1 block ${
                        hasViolations ? 'text-status-error' : 'text-accent-lime'
                      }`}>
                        {violations.length} ANOMALIES
                      </span>
                    </div>
                  </div>
                </div>

                {/* Root-Cause Failure Investigation Card */}
                <div className="p-6 rounded-2xl bg-midnight-surface/80 border border-white/10 shadow-xl space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-display font-bold text-white flex items-center space-x-2">
                      <Bug className={`h-4 w-4 ${hasViolations ? 'text-status-error' : 'text-accent-lime'}`} />
                      <span>Root-Cause Breakdown & Invariant Violations</span>
                    </h4>
                    <span className="text-[10px] font-mono text-text-muted">
                      AUTOMATED DIAGNOSTIC ENGINE
                    </span>
                  </div>

                  {!hasViolations ? (
                    <div className="p-5 rounded-xl bg-accent-lime/10 border border-accent-lime/30 text-accent-lime font-mono text-xs flex items-center space-x-3">
                      <CheckCircle2 className="h-5 w-5 flex-shrink-0" />
                      <div>
                        <span className="font-bold block">Zero Invariant Violations Detected</span>
                        <span className="text-text-secondary text-[11px] block mt-0.5">
                          Strategy processed all concurrent offline mutations without compromising business consistency.
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {violations.map((v: any, i: number) => (
                        <div key={i} className="p-5 rounded-xl bg-status-error/10 border border-status-error/30 text-xs font-mono space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <span className="w-2 h-2 rounded-full bg-status-error animate-ping" />
                              <span className="font-bold text-status-error text-sm">
                                {v.violation_type?.toUpperCase() || 'INVARIANT_VIOLATION'}
                              </span>
                            </div>
                            <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-status-error/20 text-status-error font-bold border border-status-error/30">
                              SEVERITY: {v.severity || 'HIGH'}
                            </span>
                          </div>

                          <p className="text-white text-xs font-sans leading-relaxed">
                            {v.explanation}
                          </p>

                          {/* Monospace Expected vs Actual State Comparison */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                            <div className="p-3 rounded-lg bg-midnight-surface border border-white/5 space-y-1">
                              <span className="text-[10px] text-text-muted uppercase tracking-wider block">
                                EXPECTED BUSINESS INVARIANT
                              </span>
                              <span className="text-accent-lime font-bold block">
                                {v.expected_condition || 'Invariant condition holding'}
                              </span>
                            </div>
                            <div className="p-3 rounded-lg bg-midnight-surface border border-status-error/20 space-y-1">
                              <span className="text-[10px] text-text-muted uppercase tracking-wider block">
                                ACTUAL MUTATED STATE
                              </span>
                              <span className="text-status-error font-bold block">
                                {v.actual_result || 'Violated state recorded'}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
