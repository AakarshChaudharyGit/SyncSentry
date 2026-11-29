import React, { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="sentry-panel-elevated rounded-lg max-w-md w-full p-6 border border-border shadow-panel animate-fade-in">
        <div className="flex items-start gap-3">
          <div
            className={`p-2 rounded border ${
              danger
                ? 'bg-status-error/10 border-status-error/30 text-status-error'
                : 'bg-accent-lime/10 border-accent-lime/30 text-accent-lime'
            }`}
          >
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-base text-txt-primary">{title}</h3>
            <p className="text-xs text-txt-secondary mt-1.5 leading-relaxed">{message}</p>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 rounded border border-border bg-surface text-xs font-mono text-txt-secondary hover:text-txt-primary hover:border-txt-muted transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded text-xs font-semibold transition-all ${
              danger
                ? 'bg-status-error text-white hover:bg-status-error/90'
                : 'bg-accent-lime text-black hover:bg-[#c6e68d]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
