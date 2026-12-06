import { Link } from 'react-router-dom';
import { ROUTES } from '@app/router/routes';
import { formatRelativeTime, formatShortDate } from '@shared/lib/date';
import type { PostListItem } from '../types/post.types';
import { PostActionsMenu } from './PostActionsMenu';
import { StatusPill } from './StatusPill';

export function PostsTable({
  items,
  onTagSelect,
}: {
  items: PostListItem[];
  onTagSelect?: (tag: string) => void;
}) {
  return (
    <div className="rounded-xl border bg-[var(--card)] overflow-visible">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b text-xs text-[var(--fg-muted)] bg-[var(--bg-subtle)]/35">
              <th className="py-2.5 px-4 font-medium">Artículo</th>
              <th className="py-2.5 px-3 font-medium whitespace-nowrap">Estado</th>
              <th className="py-2.5 px-3 font-medium hidden md:table-cell">Tags</th>
              <th className="py-2.5 px-3 font-medium whitespace-nowrap">Actividad</th>
              <th className="py-2.5 px-4 font-medium text-right whitespace-nowrap">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {items.map((post) => {
              const extraTags = Math.max(0, post.tags.length - 3);
              return (
                <tr key={post.post_id} className="hover:bg-[var(--bg-subtle)]/50 transition-colors">
                  <td className="py-2.5 px-4 max-w-[260px] sm:max-w-md min-w-0">
                    <Link
                      to={ROUTES.blogEditor(post.post_id)}
                      className="font-medium text-[var(--fg)] hover:text-[var(--accent)] transition-colors line-clamp-1 break-words"
                    >
                      {post.title}
                    </Link>
                    <p className="text-[11px] font-mono text-[var(--fg-muted)] truncate">
                      /{post.slug}
                    </p>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <StatusPill status={post.status} />
                  </td>
                  <td className="py-2.5 px-3 hidden md:table-cell">
                    <div className="flex flex-wrap items-center gap-1">
                      {post.tags.length > 0 ? (
                        <>
                          {post.tags.slice(0, 3).map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => onTagSelect?.(tag)}
                              title={`Filtrar por #${tag}`}
                              className="rounded-md border bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--accent)]/50 transition-colors cursor-pointer max-w-[120px] truncate"
                            >
                              #{tag}
                            </button>
                          ))}
                          {extraTags > 0 && (
                            <span className="text-[11px] text-[var(--fg-muted)] tabular-nums px-1">
                              +{extraTags}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-xs text-[var(--fg-muted)]">—</span>
                      )}
                    </div>
                  </td>
                  <td
                    className="py-2.5 px-3 text-xs text-[var(--fg-muted)] whitespace-nowrap tabular-nums"
                    title={`Actualizado: ${formatShortDate(post.updated_at)}${
                      post.published_at ? ` · Publicado: ${formatShortDate(post.published_at)}` : ''
                    }`}
                  >
                    <div>{formatRelativeTime(post.updated_at)}</div>
                    {post.published_at && (
                      <div className="text-[11px] opacity-75">
                        Pub. {formatShortDate(post.published_at)}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <PostActionsMenu post={post} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
