import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: string;
  message: string;
  title?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  notify: (message: string, variant?: ToastVariant, title?: string) => void;
}

const ToastContext = createContext<ToastContextValue>({ notify: () => {} });

export const useToast = () => useContext(ToastContext);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, variant: ToastVariant = 'info', title?: string) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-4), { id, message, variant, title }]);
      setTimeout(() => dismiss(id), 4500);
    },
    [dismiss]
  );

  const variantStyles: Record<ToastVariant, string> = {
    success: 'border-status-success/40 bg-surface-elevated text-txt-primary',
    error: 'border-status-error/40 bg-surface-elevated text-txt-primary',
    warning: 'border-status-warning/40 bg-surface-elevated text-txt-primary',
    info: 'border-accent-cyan/40 bg-surface-elevated text-txt-primary',
  };

  const icons: Record<ToastVariant, React.ReactNode> = {
    success: <CheckCircle2 className="h-4 w-4 text-status-success flex-shrink-0" />,
    error: <XCircle className="h-4 w-4 text-status-error flex-shrink-0" />,
    warning: <AlertTriangle className="h-4 w-4 text-status-warning flex-shrink-0" />,
    info: <Info className="h-4 w-4 text-accent-cyan flex-shrink-0" />,
  };

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto border rounded-lg px-4 py-3 shadow-panel flex items-start gap-3 animate-fade-in ${variantStyles[t.variant]}`}
          >
            <div className="mt-0.5">{icons[t.variant]}</div>
            <div className="flex-1 min-w-0">
              {t.title && (
                <div className="sentry-tag text-[10px] text-txt-primary mb-0.5">{t.title}</div>
              )}
              <p className="text-xs text-txt-secondary leading-relaxed break-words">{t.message}</p>
            </div>
            <button
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="text-txt-muted hover:text-txt-primary transition-colors p-0.5"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};
