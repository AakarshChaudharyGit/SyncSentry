import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { BusinessRule } from '../types';
import { Scale, Check, X, Plus, Trash2, ShieldCheck, AlertCircle } from 'lucide-react';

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
      alert('Failed to load rules: ' + err.message);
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
      alert('Failed to update rule status: ' + err.message);
    }
  };

  const handleDelete = async (ruleId: string) => {
    if (!confirm('Are you sure you want to delete this business rule?')) return;
    try {
      await api.deleteRule(ruleId);
      await loadRules();
    } catch (err: any) {
      alert('Failed to delete rule: ' + err.message);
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
      alert('Failed to create rule: ' + err.message);
    }
  };

  if (!selectedProjectId) {
    return (
      <div className="p-12 text-center border border-dashed border-[#1B2632] rounded-xl bg-card">
        <Scale className="h-10 w-10 text-txt-muted mx-auto mb-3" />
        <h3 className="text-base font-semibold text-white">No Project Selected</h3>
        <p className="text-xs text-txt-muted mt-1">Please select an active project to view and manage business invariants.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Business Rules & Invariants</h2>
          <p className="text-sm text-txt-secondary mt-1">
            Review discovered invariant suggestions, approve authoritative constraints, or add custom rules.
          </p>
        </div>
        <div className="flex space-x-3">
          <div className="flex rounded-lg bg-card p-1 border border-[#1B2632]">
            {['all', 'approved', 'suggested', 'rejected'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded text-xs capitalize font-medium transition-colors ${
                  filter === f ? 'bg-surface text-accent-primary font-bold' : 'text-txt-muted hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-accent-primary text-background text-xs font-semibold hover:bg-accent-primary/90"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Invariant</span>
          </button>
        </div>
      </div>

      {/* Rules List */}
      <div className="space-y-3">
        {rules.length === 0 ? (
          <div className="p-10 text-center border border-dashed border-[#1B2632] rounded-xl bg-card">
            <ShieldCheck className="h-8 w-8 text-txt-muted mx-auto mb-2" />
            <p className="text-sm text-txt-secondary">No business rules found for this filter.</p>
          </div>
        ) : (
          rules.map((rule) => {
            const isApproved = rule.approval_status === 'approved';
            const isRejected = rule.approval_status === 'rejected';
            return (
              <div
                key={rule.id}
                className="p-5 rounded-xl bg-card border border-[#1B2632] flex items-start justify-between hover:border-[#2D3D4E] transition-all"
              >
                <div className="space-y-1.5 flex-1 pr-6">
                  <div className="flex items-center space-x-2">
                    <h4 className="text-base font-semibold text-white">{rule.name}</h4>
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                      isApproved
                        ? 'bg-status-success/10 text-status-success border border-status-success/30'
                        : isRejected
                        ? 'bg-status-error/10 text-status-error border border-status-error/30'
                        : 'bg-status-warning/10 text-status-warning border border-status-warning/30'
                    }`}>
                      {rule.approval_status}
                    </span>
                    <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-surface text-txt-muted">
                      {rule.rule_type}
                    </span>
                  </div>

                  <p className="text-xs text-txt-secondary">{rule.description}</p>
                  {rule.evidence && (
                    <div className="text-[11px] font-mono text-accent-secondary pt-1">
                      Evidence: {rule.evidence}
                    </div>
                  )}
                  <div className="flex items-center space-x-4 text-[10px] text-txt-muted pt-2">
                    <span>Scope: {rule.evaluation_scope}</span>
                    <span>Checkpoint: {rule.checkpoint}</span>
                    <span>Severity: {rule.severity}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  {!isApproved && (
                    <button
                      onClick={() => handleUpdateStatus(rule.id, 'approved')}
                      className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-status-success/10 hover:bg-status-success/20 text-status-success text-xs font-semibold border border-status-success/30"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Approve</span>
                    </button>
                  )}
                  {!isRejected && (
                    <button
                      onClick={() => handleUpdateStatus(rule.id, 'rejected')}
                      className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-status-error/10 hover:bg-status-error/20 text-status-error text-xs font-semibold border border-status-error/30"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Reject</span>
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(rule.id)}
                    className="p-1.5 rounded hover:bg-surface text-txt-muted hover:text-white"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-[#1B2632] rounded-xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4">Add Custom Business Invariant</h3>
            <form onSubmit={handleCreateRule} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-txt-secondary mb-1">Rule Name</label>
                <input
                  type="text"
                  required
                  value={newRuleName}
                  onChange={(e) => setNewRuleName(e.target.value)}
                  placeholder="e.g. Non-negative stock"
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-[#2D3D4E] text-white text-sm focus:outline-none focus:border-accent-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-txt-secondary mb-1">Rule Type</label>
                <select
                  value={newRuleType}
                  onChange={(e) => setNewRuleType(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-[#2D3D4E] text-white text-sm focus:outline-none focus:border-accent-primary"
                >
                  <option value="non_negative">Non-negative stock (value &gt;= 0)</option>
                  <option value="numeric_minimum">Numeric Minimum</option>
                  <option value="numeric_maximum">Numeric Maximum</option>
                  <option value="exactly_once">Exactly-Once Operation Accounting</option>
                  <option value="required_field">Required Field</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-txt-secondary mb-1">Description</label>
                <textarea
                  rows={2}
                  value={newRuleDesc}
                  onChange={(e) => setNewRuleDesc(e.target.value)}
                  placeholder="Business invariant description..."
                  className="w-full px-3 py-2 rounded-lg bg-surface border border-[#2D3D4E] text-white text-sm focus:outline-none focus:border-accent-primary"
                />
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg bg-surface text-txt-secondary hover:text-white text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-accent-primary text-background font-semibold text-xs hover:bg-accent-primary/90"
                >
                  Save Invariant
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
