import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { ShieldAlert, Download, GitCompare, RefreshCw, AlertTriangle, CheckCircle2, FileText } from 'lucide-react';

interface ConsistencyPageProps {
  selectedProjectId: string | null;
}

export const ConsistencyPage: React.FC<ConsistencyPageProps> = ({ selectedProjectId }) => {
  const [reports, setReports] = useState<any[]>([]);
  const [selectedReport, setSelectedReport] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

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
      <div className="p-12 text-center border border-dashed border-[#1B2632] rounded-xl bg-card">
        <ShieldAlert className="h-10 w-10 text-txt-muted mx-auto mb-3" />
        <h3 className="text-base font-semibold text-white">No Project Selected</h3>
        <p className="text-xs text-txt-muted mt-1">Please select an active project to view consistency reports.</p>
      </div>
    );
  }

  const reportData = selectedReport?.report_data;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Consistency Analysis & Failure Reports</h2>
          <p className="text-sm text-txt-secondary mt-1">
            Investigate invariant violations, compare synchronization strategies, and export reproducible JSON reports.
          </p>
        </div>
        {selectedReport && (
          <button
            onClick={() => handleExport(selectedReport.id)}
            className="flex items-center space-x-2 px-3.5 py-2 rounded-lg bg-accent-primary text-background text-xs font-bold hover:bg-accent-primary/90"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Report (JSON)</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Reports Sidebar */}
        <div className="p-4 rounded-xl bg-card border border-[#1B2632] space-y-2 lg:col-span-1">
          <span className="text-xs font-semibold text-txt-muted uppercase tracking-wider block mb-2">
            Generated Reports ({reports.length})
          </span>
          {reports.length === 0 ? (
            <p className="text-xs text-txt-muted py-4">No simulation reports yet.</p>
          ) : (
            reports.map((r) => {
              const isSelected = selectedReport?.id === r.id;
              const hasViolations = (r.report_data?.violations?.length || 0) > 0;
              return (
                <div
                  key={r.id}
                  onClick={() => setSelectedReport(r)}
                  className={`p-3 rounded-lg cursor-pointer text-xs transition-colors ${
                    isSelected ? 'bg-surface border border-accent-primary' : 'hover:bg-surface/50 border border-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white truncate max-w-[140px]">
                      {r.report_data?.strategy_id}
                    </span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                      hasViolations ? 'bg-status-error/10 text-status-error' : 'bg-status-success/10 text-status-success'
                    }`}>
                      {hasViolations ? 'VIOLATIONS' : 'CLEAN'}
                    </span>
                  </div>
                  <span className="text-[10px] text-txt-muted mt-1 block">
                    {new Date(r.created_at).toLocaleTimeString()}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Report Inspection Body */}
        <div className="lg:col-span-3 space-y-4">
          {!reportData ? (
            <div className="p-10 text-center border border-dashed border-[#1B2632] rounded-xl bg-card">
              <FileText className="h-8 w-8 text-txt-muted mx-auto mb-2" />
              <p className="text-sm text-txt-secondary">Select a report to inspect root-cause analysis.</p>
            </div>
          ) : (
            <>
              {/* Report Header Card */}
              <div className="p-5 rounded-xl bg-card border border-[#1B2632] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-white text-base">Scenario: {reportData.scenario_name}</span>
                    <span className="text-xs px-2 py-0.5 rounded bg-surface font-mono text-accent-secondary">
                      Strategy: {reportData.strategy_id}
                    </span>
                  </div>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-surface text-txt-muted">
                    Engine v1.0.0
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-2 text-xs">
                  <div className="p-2.5 rounded bg-surface/50 border border-[#2D3D4E]">
                    <span className="text-txt-muted block text-[10px]">Convergence Result</span>
                    <span className="font-semibold text-white uppercase">{reportData.convergence}</span>
                  </div>
                  <div className="p-2.5 rounded bg-surface/50 border border-[#2D3D4E]">
                    <span className="text-txt-muted block text-[10px]">Authoritative Stock</span>
                    <span className="font-semibold text-accent-primary">{reportData.final_state?.products?.P101?.stock}</span>
                  </div>
                  <div className="p-2.5 rounded bg-surface/50 border border-[#2D3D4E]">
                    <span className="text-txt-muted block text-[10px]">Total Violations</span>
                    <span className="font-semibold text-status-error">{reportData.violations?.length || 0}</span>
                  </div>
                </div>
              </div>

              {/* Violations Detail */}
              <div className="p-5 rounded-xl bg-card border border-[#1B2632] space-y-3">
                <h4 className="text-sm font-semibold text-white flex items-center space-x-2">
                  <AlertTriangle className="h-4 w-4 text-status-error" />
                  <span>Consistency Violations & Root-Cause Evidence</span>
                </h4>

                {(!reportData.violations || reportData.violations.length === 0) ? (
                  <div className="p-4 rounded-lg bg-status-success/10 border border-status-success/30 text-status-success text-xs flex items-center space-x-2">
                    <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
                    <span>No invariant violations detected. Strategy processed all transactions cleanly.</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {reportData.violations.map((v: any, i: number) => (
                      <div key={i} className="p-4 rounded-lg bg-status-error/10 border border-status-error/30 text-xs space-y-1">
                        <div className="flex items-center justify-between font-semibold text-status-error">
                          <span>{v.violation_type.toUpperCase()}</span>
                          <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-status-error/20 font-mono">
                            Severity: {v.severity}
                          </span>
                        </div>
                        <p className="text-white mt-1">{v.explanation}</p>
                        <div className="flex space-x-4 text-txt-muted text-[11px] font-mono pt-1">
                          <span>Expected: {v.expected_condition}</span>
                          <span>Actual: {v.actual_result}</span>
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
    </div>
  );
};
