import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b">
      <div className="min-w-0">
        <h1 className="text-lg md:text-xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="text-xs text-[var(--fg-muted)] mt-0.5">{description}</p>}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">{actions}</div>
      )}
    </div>
  );
}
