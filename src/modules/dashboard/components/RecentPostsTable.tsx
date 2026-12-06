import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ROUTES } from '@app/router/routes';
import { httpClient } from '@core/api/httpClient';
import type { Paginated } from '@core/api/pagination';
import { StatusBadge, type BadgeTone } from '@shared/components/StatusBadge';
import { formatRelativeTime } from '@shared/lib/date';
import type { PostListItem, PostStatus } from '@blogs';

const STATUS_DISPLAY: Record<PostStatus, { label: string; tone: BadgeTone }> = {
  BORRADOR: { label: 'Borrador', tone: 'warning' },
  PUBLICADO: { label: 'Publicado', tone: 'success' },
  ARCHIVADO: { label: 'Archivado', tone: 'neutral' },
};

export function RecentPostsTable() {
  const { data, isLoading } = useQuery({
    queryKey: ['posts', 'recent-dashboard'],
    queryFn: async () => {
      const res = await httpClient.get<Paginated<PostListItem>>('/posts', {
        params: { sort: '-updated_at', page: 1, page_size: 5 },
      });
      return res.data;
    },
  });

  const items = data?.items ?? [];

  return (
    <div className="rounded-2xl border bg-[var(--card)] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Publicaciones recientes</h2>
        <Link to={ROUTES.BLOGS} className="text-xs font-medium text-[var(--accent)] hover:underline">
          Ver todas
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-3 animate-pulse" aria-busy="true">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="flex items-center justify-between gap-3 py-1.5">
              <div className="space-y-1.5 flex-1">
                <div className="h-3.5 w-3/4 rounded bg-[var(--bg-subtle)]" />
                <div className="h-2.5 w-1/3 rounded bg-[var(--bg-subtle)]" />
              </div>
              <div className="h-5 w-16 rounded-full bg-[var(--bg-subtle)]" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="text-xs text-[var(--fg-muted)]">Aún no hay publicaciones.</p>
      ) : (
        <div className="divide-y">
          {items.map((post) => {
            const meta = STATUS_DISPLAY[post.status];
            return (
              <Link
                key={post.post_id}
                to={ROUTES.blogEditor(post.post_id)}
                className="py-2.5 flex items-center justify-between gap-3 hover:opacity-80 transition"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{post.title}</p>
                  <p className="text-xs text-[var(--fg-muted)] tabular-nums">
                    {formatRelativeTime(post.updated_at)}
                  </p>
                </div>
                <StatusBadge label={meta.label} tone={meta.tone} className="shrink-0" />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
