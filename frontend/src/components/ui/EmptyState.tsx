import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, action }) => {
  return (
    <div className="sentry-panel rounded-lg border-dashed border-border py-12 px-6 text-center max-w-xl mx-auto my-6">
      <div className="w-10 h-10 rounded-md bg-surface-elevated border border-border flex items-center justify-center mx-auto mb-3.5 text-txt-muted">
        {icon}
      </div>
      <h3 className="font-semibold text-sm text-txt-primary tracking-normal">{title}</h3>
      <p className="text-xs text-txt-secondary mt-1.5 max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
};
