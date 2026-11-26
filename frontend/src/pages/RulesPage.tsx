import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { BusinessRule } from '../types';
import { Scale, Check, X, Plus, Trash2, ShieldCheck, AlertCircle, Shield } from 'lucide-react';

interface RulesPageProps {
  selectedProjectId: string | null;
}

export const RulesPage: React.FC<RulesPageProps> = ({ selectedProjectId }) => {
  const [rules, setRules] = useState<BusinessRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleDesc, setNewRuleDesc] = useState('');
  const [newRuleType, setNewRuleType] = useState('non_negative');

  const loadRules = async () => {
    if (!selectedProjectId) return;
    setLoading(true);
    try {
      const res = await api.getRules(selectedProjectId, filter === 'all' ? undefined : filter);
      setRules(res.items);
    } catch (err: any) {
      alert('Failed to load invariants: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRules();
  }, [selectedProjectId, filter]);

  const handleUpdateStatus = async (ruleId: string, status: 'approved' | 'rejected') => {
    try {
      await api.updateRule(ruleId, { approval_status: status });
      await loadRules();
    } catch (err: any) {
      alert('Failed to update invariant status: ' + err.message);
    }
  };

  const handleDelete = async (ruleId: string) => {
    if (!confirm('Are you sure you want to permanently delete this business invariant?')) return;
    try {
      await api.deleteRule(ruleId);
      await loadRules();
    } catch (err: any) {
      alert('Failed to delete invariant: ' + err.message);
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId || !newRuleName.trim()) return;
    try {
      await api.createRule(selectedProjectId, {
        name: newRuleName,
        description: newRuleDesc,
        rule_type: newRuleType,
        rule_definition: { field: 'stock', minimum: 0, entity: 'Product' },
        evaluation_scope: 'authoritative_state',
        checkpoint: 'after_commit',
        severity: 'critical',
        source_type: 'user',
        approval_status: 'approved'
      });
      setShowAddModal(false);
      setNewRuleName('');
      setNewRuleDesc('');
      await loadRules();
    } catch (err: any) {
      alert('Failed to save invariant: ' + err.message);
    }
  };

  if (!selectedProjectId) {
    return (
      <div className="py-16 text-center border border-dashed border-border rounded-xl cyber-panel">
        <Scale className="h-10 w-10 text-txt-muted mx-auto mb-3" />
        <h3 className="text-base font-tech font-bold text-white">NO PROJECT CONTEXT SELECTED</h3>
        <p className="text-xs font-mono text-txt-muted mt-1">Please select an active project to view and approve business invariants.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <span className="cyber-tag text-accent-lime">BUSINESS SPECIFICATION & CONSTRAINTS</span>
          <h2 className="text-2xl font-display font-bold text-white tracking-tight mt-1">
            Authoritative Invariants
          </h2>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex rounded-lg bg-surface-elevated p-1 border border-border">
            {['all', 'approved', 'suggested', 'rejected'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded text-xs cyber-tag transition-colors ${
                  filter === f
                    ? 'bg-accent-lime text-black font-bold shadow-glow-lime'
                    : 'text-txt-muted hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 rounded-lg bg-accent-lime text-black text-xs font-tech font-bold hover:bg-[#d6ff70] hover:shadow-glow-lime transition-all flex items-center space-x-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>ADD INVARIANT</span>
          </button>
        </div>
      </div>

      {/* Rules Grid */}
      <div className="space-y-3">
        {rules.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-border rounded-xl cyber-panel">
            <ShieldCheck className="h-8 w-8 text-txt-muted mx-auto mb-2" />
            <p className="text-xs font-mono text-txt-muted">No business invariants registered under this filter.</p>
          </div>
        ) : (
          rules.map((rule) => {
            const isApproved = rule.approval_status === 'approved';
            const isRejected = rule.approval_status === 'rejected';

            return (
              <div
                key={rule.id}
                className={`cyber-panel p-5 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                  isApproved
                    ? 'border-border-bright bg-surface'
                    : isRejected
                    ? 'border-status-error/30 bg-surface/50'
                    : 'border-accent-lime/30 bg-surface-elevated'
                }`}
              >
                <div className="space-y-2 flex-1">
                  <div className="flex items-center space-x-2">
                    <h4 className="font-tech font-bold text-white text-base tracking-wide">{rule.name}</h4>
                    <span className={`cyber-tag text-[9px] px-2 py-0.5 rounded ${
                      isApproved
                        ? 'bg-status-success/10 text-status-success border border-status-success/30'
                        : isRejected
                        ? 'bg-status-error/10 text-status-error border border-status-error/30'
                        : 'bg-accent-lime/10 text-accent-lime border border-accent-lime/30'
                    }`}>
                      {rule.approval_status.toUpperCase()}
                    </span>
                    <span className="cyber-tag text-[9px] px-2 py-0.5 rounded bg-surface border border-border text-accent-cyan">
                      {rule.rule_type.toUpperCase()}
                    </span>
                  </div>

                  <p className="text-xs text-txt-secondary leading-relaxed font-sans">{rule.description}</p>

                  {rule.evidence && (
                    <div className="text-[11px] font-mono text-accent-lime pt-1">
                      Evidence: {rule.evidence}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-4 text-[10px] font-mono text-txt-muted pt-2 border-t border-border/60">
                    <span>SCOPE: <strong className="text-white">{rule.evaluation_scope}</strong></span>
                    <span>CHECKPOINT: <strong className="text-white">{rule.checkpoint}</strong></span>
                    <span>SEVERITY: <strong className="text-status-error">{rule.severity.toUpperCase()}</strong></span>
                  </div>
                </div>

                <div className="flex items-center space-x-2 flex-shrink-0 pt-2 sm:pt-0">
                  {!isApproved && (
                    <button
                      onClick={() => handleUpdateStatus(rule.id, 'approved')}
                      className="px-3 py-1.5 rounded-lg bg-status-success/10 hover:bg-status-success/20 text-status-success border border-status-success/30 text-xs font-tech font-bold flex items-center space-x-1"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>APPROVE</span>
                    </button>
                  )}
                  {!isRejected && (
                    <button
                      onClick={() => handleUpdateStatus(rule.id, 'rejected')}
                      className="px-3 py-1.5 rounded-lg bg-status-error/10 hover:bg-status-error/20 text-status-error border border-status-error/30 text-xs font-tech font-bold flex items-center space-x-1"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>REJECT</span>
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(rule.id)}
                    className="p-2 rounded text-txt-muted hover:text-white hover:bg-surface-elevated"
                    title="Delete invariant"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Creation Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="cyber-panel p-6 rounded-xl max-w-md w-full bg-surface-elevated border border-accent-lime/40 shadow-glow-lime">
            <h3 className="text-lg font-display font-bold text-white mb-4">Define Authoritative Invariant</h3>
            <form onSubmit={handleCreateRule} className="space-y-4">
              <div>
                <label className="block cyber-tag text-txt-muted mb-1.5">INVARIANT NAME</label>
                <input
                  type="text"
                  required
                  value={newRuleName}
                  onChange={(e) => setNewRuleName(e.target.value)}
                  placeholder="e.g. Non-negative inventory"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border text-white text-xs font-mono focus:border-accent-lime focus:outline-none"
                />
              </div>
              <div>
                <label className="block cyber-tag text-txt-muted mb-1.5">RULE TYPE</label>
                <select
                  value={newRuleType}
                  onChange={(e) => setNewRuleType(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border text-white text-xs font-mono focus:border-accent-lime focus:outline-none"
                >
                  <option value="non_negative">Non-negative stock (value &gt;= 0)</option>
                  <option value="numeric_minimum">Numeric Minimum</option>
                  <option value="numeric_maximum">Numeric Maximum</option>
                  <option value="exactly_once">Exactly-Once Operation Accounting</option>
                  <option value="required_field">Required Field</option>
                </select>
              </div>
              <div>
                <label className="block cyber-tag text-txt-muted mb-1.5">DESCRIPTION</label>
                <textarea
                  rows={2}
                  value={newRuleDesc}
                  onChange={(e) => setNewRuleDesc(e.target.value)}
                  placeholder="Business invariant behavior..."
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-border text-white text-xs font-mono focus:border-accent-lime focus:outline-none"
                />
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg bg-surface text-txt-secondary hover:text-white text-xs font-mono"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-accent-lime text-black font-tech font-bold text-xs hover:shadow-glow-lime"
                >
                  SAVE INVARIANT
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
