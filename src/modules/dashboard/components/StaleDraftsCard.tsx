import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ROUTES } from '@app/router/routes';
import { httpClient } from '@core/api/httpClient';
import type { Paginated } from '@core/api/pagination';
import { formatRelativeTime } from '@shared/lib/date';
import type { PostListItem } from '@blogs';

const STALE_DAYS = 7;

export function StaleDraftsCard() {
  const { data } = useQuery({
    queryKey: ['posts', 'stale-drafts'],
    queryFn: async () => {
      const res = await httpClient.get<Paginated<PostListItem>>('/posts', {
        params: { status: 'BORRADOR', sort: 'updated_at', page: 1, page_size: 10 },
      });
      return res.data;
    },
  });

  const cutoffMs = Date.now() - STALE_DAYS * 24 * 60 * 60 * 1000;
  const stale = (data?.items ?? []).filter((post) => {
    const updated = new Date(post.updated_at).getTime();
    return Number.isFinite(updated) && updated < cutoffMs;
  });

  if (stale.length === 0) return null;

  return (
    <div className="rounded-2xl border border-[var(--warning)]/40 bg-[var(--warning)]/8 p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">
          Borradores sin editar hace más de {STALE_DAYS} días ({stale.length})
        </h2>
        <Link
          to={`${ROUTES.BLOGS}?status=BORRADOR`}
          className="text-xs font-medium text-[var(--accent)] hover:underline"
        >
          Ver borradores
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {stale.slice(0, 3).map((post) => (
          <Link
            key={post.post_id}
            to={ROUTES.blogEditor(post.post_id)}
            className="rounded-xl border bg-[var(--card)] px-3 py-2 hover:border-[var(--accent)] transition-colors duration-150 ease-out"
          >
            <p className="text-xs font-medium truncate">{post.title}</p>
            <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">
              Editado {formatRelativeTime(post.updated_at)}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
