import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { BusinessRule } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { useToast } from '../components/ui/ToastProvider';
import { Scale, Check, X, Plus, Trash2, Pencil, ShieldCheck } from 'lucide-react';

interface RulesPageProps {
  selectedProjectId: string | null;
  onNavigate?: (tab: string) => void;
}

export const RulesPage: React.FC<RulesPageProps> = ({ selectedProjectId, onNavigate }) => {
  const { notify } = useToast();
  const [rules, setRules] = useState<BusinessRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [editingRule, setEditingRule] = useState<BusinessRule | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BusinessRule | null>(null);

  // Form state
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formType, setFormType] = useState('non_negative');
  const [formSeverity, setFormSeverity] = useState<'critical' | 'major' | 'warning' | 'info'>('critical');
  const [formField, setFormField] = useState('stock');
  const [formMinimum, setFormMinimum] = useState(0);

  const loadRules = async () => {
    if (!selectedProjectId) return;
    setLoading(true);
    try {
      const res = await api.getRules(selectedProjectId, filter === 'all' ? undefined : filter);
      setRules(res.items);
    } catch (err: any) {
      notify(err.message || 'Failed to load invariants', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRules();
  }, [selectedProjectId, filter]);

  const openCreateModal = () => {
    setEditingRule(null);
    setFormName('');
    setFormDesc('');
    setFormType('non_negative');
    setFormSeverity('critical');
    setFormField('stock');
    setFormMinimum(0);
    setShowModal(true);
  };

  const openEditModal = (rule: BusinessRule) => {
    setEditingRule(rule);
    setFormName(rule.name);
    setFormDesc(rule.description);
    setFormType(rule.rule_type);
    setFormSeverity(rule.severity);
    setFormField(rule.rule_definition?.field || 'stock');
    setFormMinimum(rule.rule_definition?.minimum ?? 0);
    setShowModal(true);
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId || !formName.trim()) return;
    try {
      const payload = {
        name: formName.trim(),
        description: formDesc.trim(),
        rule_type: formType,
        severity: formSeverity,
        rule_definition: { field: formField, minimum: formMinimum, entity: 'Product' },
      };

      if (editingRule) {
        await api.updateRule(editingRule.id, payload);
        notify(`Updated invariant '${formName}'.`, 'success');
      } else {
        await api.createRule(selectedProjectId, {
          ...payload,
          evaluation_scope: 'authoritative_state',
          checkpoint: 'after_commit',
          source_type: 'user',
          approval_status: 'approved',
        });
        notify(`Created invariant '${formName}'.`, 'success');
      }
      setShowModal(false);
      await loadRules();
    } catch (err: any) {
      notify(err.message || 'Failed to save invariant', 'error');
    }
  };

  const handleUpdateStatus = async (ruleId: string, status: 'approved' | 'rejected') => {
    try {
      await api.updateRule(ruleId, { approval_status: status });
      notify(`Invariant marked ${status}.`, 'info');
      await loadRules();
    } catch (err: any) {
      notify(err.message || 'Failed to update status', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteRule(deleteTarget.id);
      notify(`Deleted invariant '${deleteTarget.name}'.`, 'info');
      setDeleteTarget(null);
      await loadRules();
    } catch (err: any) {
      notify(err.message || 'Failed to delete invariant', 'error');
    }
  };

  if (!selectedProjectId) {
    return (
      <EmptyState
        icon={<Scale className="h-5 w-5" />}
        title="No Project Context Selected"
        description="Select a project to manage business invariants enforced during deterministic simulation."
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
        eyebrow="BUSINESS SPECIFICATION & CONSTRAINTS"
        eyebrowColor="lime"
        title="Business Invariants"
        subtitle="Define, review, and edit authoritative consistency rules evaluated at commit and quiescence checkpoints."
        actions={
          <>
            <div className="flex rounded bg-surface-elevated p-1 border border-border">
              {['all', 'approved', 'suggested', 'rejected'].map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1 rounded text-[10px] font-mono uppercase transition-colors ${
                    filter === f
                      ? 'bg-accent-lime text-black font-bold'
                      : 'text-txt-muted hover:text-white'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <button
              onClick={openCreateModal}
              className="px-4 py-2 rounded bg-accent-lime text-black text-xs font-tech font-bold hover:bg-[#d6ff70] shadow-glow-lime transition-all flex items-center gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>ADD INVARIANT</span>
            </button>
          </>
        }
      />

      {rules.length === 0 && !loading ? (
        <EmptyState
          icon={<ShieldCheck className="h-5 w-5" />}
          title="No Business Invariants"
          description="No invariants match the current filter. Add a rule or run Code Analysis to discover candidates."
          action={
            <button
              onClick={openCreateModal}
              className="px-4 py-2 rounded bg-accent-lime text-black font-tech font-bold text-xs"
            >
              Define Invariant
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {rules.map((rule) => {
            const isApproved = rule.approval_status === 'approved';
            const isRejected = rule.approval_status === 'rejected';
            return (
              <div
                key={rule.id}
                className={`sentry-panel rounded-lg p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4 ${
                  isApproved
                    ? 'border-border-bright'
                    : isRejected
                    ? 'border-status-error/30 opacity-80'
                    : 'border-accent-lime/35'
                }`}
              >
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-tech font-bold text-white text-base">{rule.name}</h4>
                    <span
                      className={`sentry-tag text-[9px] px-2 py-0.5 rounded border ${
                        isApproved
                          ? 'bg-status-success/10 text-status-success border-status-success/30'
                          : isRejected
                          ? 'bg-status-error/10 text-status-error border-status-error/30'
                          : 'bg-accent-lime/10 text-accent-lime border-accent-lime/30'
                      }`}
                    >
                      {rule.approval_status}
                    </span>
                    <span className="sentry-tag text-[9px] px-2 py-0.5 rounded bg-surface-subtle border border-border text-accent-cyan">
                      {rule.rule_type}
                    </span>
                    <span
                      className={`sentry-tag text-[9px] px-2 py-0.5 rounded border ${
                        rule.severity === 'critical'
                          ? 'bg-status-error/10 text-status-error border-status-error/30'
                          : 'bg-status-warning/10 text-status-warning border-status-warning/30'
                      }`}
                    >
                      {rule.severity}
                    </span>
                  </div>

                  <p className="text-xs text-txt-secondary leading-relaxed">{rule.description}</p>

                  {rule.evidence && (
                    <div className="p-2.5 rounded bg-background border border-border font-mono text-[11px] text-accent-cyan">
                      Evidence: {rule.evidence}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono text-txt-muted pt-2 border-t border-border">
                    <span>
                      CONDITION:{' '}
                      <strong className="text-white">
                        {rule.rule_definition?.field || 'stock'} &gt;= {rule.rule_definition?.minimum ?? 0}
                      </strong>
                    </span>
                    <span>
                      SCOPE: <strong className="text-white">{rule.evaluation_scope}</strong>
                    </span>
                    <span>
                      CHECKPOINT: <strong className="text-white">{rule.checkpoint}</strong>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => openEditModal(rule)}
                    className="px-3 py-1.5 rounded border border-border bg-surface-elevated text-xs font-mono text-txt-secondary hover:text-white flex items-center gap-1"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>EDIT</span>
                  </button>
                  {!isApproved && (
                    <button
                      onClick={() => handleUpdateStatus(rule.id, 'approved')}
                      className="px-3 py-1.5 rounded bg-status-success/10 hover:bg-status-success/20 text-status-success border border-status-success/30 text-xs font-tech font-bold flex items-center gap-1"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>APPROVE</span>
                    </button>
                  )}
                  {!isRejected && (
                    <button
                      onClick={() => handleUpdateStatus(rule.id, 'rejected')}
                      className="px-3 py-1.5 rounded bg-status-error/10 hover:bg-status-error/20 text-status-error border border-status-error/30 text-xs font-tech font-bold flex items-center gap-1"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>REJECT</span>
                    </button>
                  )}
                  <button
                    onClick={() => setDeleteTarget(rule)}
                    className="p-1.5 rounded text-txt-muted hover:text-status-error hover:bg-status-error/10"
                    title="Delete invariant"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="sentry-panel-elevated p-6 rounded-lg max-w-md w-full border border-border-bright shadow-panel">
            <h3 className="text-lg font-display font-bold text-white mb-4">
              {editingRule ? 'Edit Business Invariant' : 'Define Business Invariant'}
            </h3>
            <form onSubmit={handleSaveRule} className="space-y-4">
              <div>
                <label className="block sentry-tag text-txt-muted mb-1.5">INVARIANT NAME</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Non-negative inventory"
                  className="w-full px-3 py-2 rounded bg-surface border border-border text-white text-xs font-mono focus:border-accent-lime focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block sentry-tag text-txt-muted mb-1.5">RULE TYPE</label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value)}
                    className="w-full px-3 py-2 rounded bg-surface border border-border text-white text-xs font-mono focus:border-accent-lime focus:outline-none"
                  >
                    <option value="non_negative">non_negative</option>
                    <option value="numeric_minimum">numeric_minimum</option>
                    <option value="numeric_maximum">numeric_maximum</option>
                    <option value="exactly_once">exactly_once</option>
                  </select>
                </div>
                <div>
                  <label className="block sentry-tag text-txt-muted mb-1.5">SEVERITY</label>
                  <select
                    value={formSeverity}
                    onChange={(e) => setFormSeverity(e.target.value as any)}
                    className="w-full px-3 py-2 rounded bg-surface border border-border text-white text-xs font-mono focus:border-accent-lime focus:outline-none"
                  >
                    <option value="critical">critical</option>
                    <option value="major">major</option>
                    <option value="warning">warning</option>
                    <option value="info">info</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block sentry-tag text-txt-muted mb-1.5">TARGET FIELD</label>
                  <input
                    type="text"
                    value={formField}
                    onChange={(e) => setFormField(e.target.value)}
                    className="w-full px-3 py-2 rounded bg-surface border border-border text-white text-xs font-mono focus:border-accent-lime focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block sentry-tag text-txt-muted mb-1.5">MINIMUM VALUE</label>
                  <input
                    type="number"
                    value={formMinimum}
                    onChange={(e) => setFormMinimum(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3 py-2 rounded bg-surface border border-border text-white text-xs font-mono focus:border-accent-lime focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block sentry-tag text-txt-muted mb-1.5">DESCRIPTION</label>
                <textarea
                  rows={2}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-surface border border-border text-white text-xs font-mono focus:border-accent-lime focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3.5 py-2 rounded border border-border bg-surface text-txt-secondary hover:text-white text-xs font-mono"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-accent-lime text-black font-tech font-bold text-xs hover:bg-[#d6ff70]"
                >
                  {editingRule ? 'UPDATE INVARIANT' : 'SAVE INVARIANT'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        danger
        title="Delete Business Invariant"
        message={`Permanently delete '${deleteTarget?.name}'? Future simulations will no longer evaluate this rule.`}
        confirmLabel="Delete Invariant"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
