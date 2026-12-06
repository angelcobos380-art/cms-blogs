import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { normalizeApiError } from '@core/api/errors';
import { EmptyState } from '@shared/components/EmptyState';
import { ErrorState } from '@shared/components/ErrorState';
import { PageHeader } from '@shared/components/PageHeader';
import { Button } from '@shared/components/ui/button';
import { useDebounce } from '@shared/hooks/useDebounce';
import { NewPostDialog } from '../components/NewPostDialog';
import { PostsFilters } from '../components/PostsFilters';
import { PostsTable } from '../components/PostsTable';
import { usePosts } from '../hooks/usePosts';
import type { PostStatus, PostsFilters as PostsFiltersType } from '../types/post.types';

export function PostsListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = searchParams.get('status');
  const initialTag = searchParams.get('tag') ?? '';

  const [newPostOpen, setNewPostOpen] = useState(searchParams.get('new') === '1');
  const [searchText, setSearchText] = useState('');
  const debouncedQuery = useDebounce(searchText, 300);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setNewPostOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const [filters, setFilters] = useState<PostsFiltersType>({
    status:
      initialStatus === 'BORRADOR' || initialStatus === 'PUBLICADO' || initialStatus === 'ARCHIVADO'
        ? initialStatus
        : 'ALL',
    tag: initialTag,
    sort: '-updated_at',
    page: 1,
    page_size: 20,
  });

  const activeFilters: PostsFiltersType = {
    ...filters,
    q: debouncedQuery,
  };

  const { data, isLoading, isFetching, isError, error, refetch } = usePosts(activeFilters);
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;

  const resetFilters = () => {
    setSearchText('');
    setFilters((prev) => ({ ...prev, status: 'ALL', tag: '', page: 1 }));
  };

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <PageHeader
        title="Blogs"
        actions={
          <Button size="sm" onClick={() => setNewPostOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>Nuevo post</span>
          </Button>
        }
      />

      <PostsFilters
        filters={filters}
        searchText={searchText}
        onSearchChange={(q) => {
          setSearchText(q);
          setFilters((prev) => ({ ...prev, page: 1 }));
        }}
        onStatusChange={(status: PostStatus | 'ALL') =>
          setFilters((prev) => ({ ...prev, status, page: 1 }))
        }
        onTagChange={(tag) => setFilters((prev) => ({ ...prev, tag, page: 1 }))}
        onSortChange={(sort) => setFilters((prev) => ({ ...prev, sort, page: 1 }))}
        onResetFilters={resetFilters}
      />

      {isLoading && !data && (
        <div
          className="rounded-xl border bg-[var(--card)] divide-y animate-pulse"
          aria-busy="true"
          aria-label="Cargando publicaciones"
        >
          <div className="h-9 bg-[var(--bg-subtle)]/40" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="px-4 py-3 flex items-center justify-between gap-4">
              <div className="space-y-1.5 flex-1">
                <div className="h-4 w-56 max-w-full rounded bg-[var(--bg-subtle)]" />
                <div className="h-3 w-32 rounded bg-[var(--bg-subtle)]" />
              </div>
              <div className="h-5 w-20 rounded-full bg-[var(--bg-subtle)]" />
              <div className="h-7 w-24 rounded-lg bg-[var(--bg-subtle)]" />
            </div>
          ))}
        </div>
      )}

      {isError && (
        <ErrorState message={normalizeApiError(error).message} onRetry={() => refetch()} />
      )}

      {!isLoading && !isError && data && data.items.length === 0 && (
        <EmptyState
          title="No hay publicaciones que coincidan"
          description="Crea tu primer borrador o limpia los filtros activos."
          action={
            <Button size="sm" onClick={() => setNewPostOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Nuevo post</span>
            </Button>
          }
        />
      )}

      {!isError && data && data.items.length > 0 && (
        <div className={isFetching ? 'opacity-75 transition-opacity space-y-3' : 'space-y-3'}>
          <PostsTable
            items={data.items}
            onTagSelect={(tag) => setFilters((prev) => ({ ...prev, tag, page: 1 }))}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--fg-muted)] tabular-nums">
            <span>
              Mostrando {data.items.length} de {data.total} publicaciones
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={(filters.page ?? 1) <= 1}
                onClick={() => setFilters((p) => ({ ...p, page: Math.max(1, (p.page ?? 1) - 1) }))}
              >
                Anterior
              </Button>
              <span>
                Página {data.page} de {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={(filters.page ?? 1) >= totalPages}
                onClick={() => setFilters((p) => ({ ...p, page: (p.page ?? 1) + 1 }))}
              >
                Siguiente
              </Button>
            </div>
          </div>
        </div>
      )}

      <NewPostDialog open={newPostOpen} onClose={() => setNewPostOpen(false)} />
    </div>
  );
}
