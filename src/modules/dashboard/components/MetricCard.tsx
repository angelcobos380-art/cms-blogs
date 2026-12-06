import { Link } from 'react-router-dom';
import { cn } from '@shared/lib/cn';

interface MetricCardProps {
  label: string;
  value: number | string;
  hint?: string;
  delta?: { label: string; positive: boolean } | null;
  to?: string;
  featured?: boolean;
  loading?: boolean;
}

export function MetricCard({
  label,
  value,
  hint,
  delta,
  to,
  featured = false,
  loading = false,
}: MetricCardProps) {
  const content = (
    <div
      className={cn(
        'rounded-2xl border p-4 space-y-2 transition-colors duration-150 ease-out hover:border-[var(--accent)]/60 min-h-[104px] flex flex-col justify-between',
        featured ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)]/35' : 'bg-[var(--card)]',
      )}
    >
      <div className="text-xs font-medium text-[var(--fg-muted)]">{label}</div>

      {loading ? (
        <div className="space-y-2 animate-pulse">
          <div className="h-7 w-16 rounded-md bg-[var(--bg-subtle)]" />
          <div className="h-3 w-24 rounded bg-[var(--bg-subtle)]" />
        </div>
      ) : (
        <>
          <div className="flex items-baseline justify-between gap-2">
            <p
              className={cn(
                'font-semibold tracking-tight tabular-nums',
                featured ? 'text-3xl text-[var(--fg)]' : 'text-2xl',
              )}
            >
              {value}
            </p>
            {delta && (
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums shrink-0',
                  delta.positive
                    ? 'bg-[var(--success)]/12 text-[var(--success)]'
                    : 'bg-[var(--danger)]/12 text-[var(--danger)]',
                )}
              >
                {delta.label}
              </span>
            )}
          </div>

          {hint && <p className="text-xs text-[var(--fg-muted)] truncate">{hint}</p>}
        </>
      )}
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="block">
        {content}
      </Link>
    );
  }

  return content;
}
