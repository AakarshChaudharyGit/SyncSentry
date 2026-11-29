import React from 'react';

interface PageHeaderProps {
  eyebrow: string;
  eyebrowColor?: 'lime' | 'cyan' | 'violet' | 'error' | 'muted';
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  eyebrow,
  eyebrowColor = 'lime',
  title,
  subtitle,
  actions,
}) => {
  const colorMap = {
    lime: 'text-accent-lime',
    cyan: 'text-accent-cyan',
    violet: 'text-accent-cyan',
    error: 'text-status-error',
    muted: 'text-txt-muted',
  };

  return (
    <div className="border-b border-border pb-5 mb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
      <div className="space-y-1.5 min-w-0">
        <div className={`sentry-tag ${colorMap[eyebrowColor]} flex items-center gap-2`}>
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-current" />
          <span>{eyebrow}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-txt-primary tracking-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs sm:text-sm text-txt-secondary max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">{actions}</div>}
    </div>
  );
};
