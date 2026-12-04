import { Link } from 'react-router-dom';
import { ROUTES } from '@app/router/routes';

interface TopTagsListProps {
  tags: Array<{ tag: string; count: number; views?: number }>;
}

export function TopTagsList({ tags }: TopTagsListProps) {
  return (
    <div className="rounded-2xl border bg-[var(--card)] p-5 space-y-4">
      <div>
        <h2 className="text-sm font-semibold">Tags por rendimiento</h2>
      </div>

      {tags.length === 0 ? (
        <p className="text-xs text-[var(--fg-muted)]">Aún no hay tags asignados.</p>
      ) : (
        <div className="space-y-2">
          {tags.map(({ tag, count, views }) => (
            <Link
              key={tag}
              to={`${ROUTES.BLOGS}?tag=${encodeURIComponent(tag)}`}
              className="flex items-center justify-between gap-2 rounded-lg border bg-[var(--bg-subtle)] px-3 py-2 text-xs hover:border-[var(--accent)] transition-colors duration-150 ease-out"
            >
              <span className="font-medium">#{tag}</span>
              <span className="text-[var(--fg-muted)] font-mono tabular-nums">
                {views !== undefined ? `${views} vistas · ${count} posts` : `${count} posts`}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
