import { Search, X } from 'lucide-react';
import { Button } from '@shared/components/ui/button';
import { Input } from '@shared/components/ui/input';
import { cn } from '@shared/lib/cn';
import type { PostStatus, PostsFilters as PostsFiltersType } from '../types/post.types';

const STATUS_TABS: Array<{ value: PostStatus | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'Todos' },
  { value: 'BORRADOR', label: 'Borradores' },
  { value: 'PUBLICADO', label: 'Publicados' },
  { value: 'ARCHIVADO', label: 'Archivados' },
];

interface PostsFiltersProps {
  filters: PostsFiltersType;
  searchText: string;
  onSearchChange: (value: string) => void;
  onStatusChange: (status: PostStatus | 'ALL') => void;
  onTagChange: (tag: string) => void;
  onSortChange: (sort: string) => void;
  onResetFilters?: () => void;
}

export function PostsFilters({
  filters,
  searchText,
  onSearchChange,
  onStatusChange,
  onTagChange,
  onSortChange,
  onResetFilters,
}: PostsFiltersProps) {
  const currentStatus = filters.status ?? 'ALL';
  const hasActiveFilters =
    currentStatus !== 'ALL' ||
    searchText.trim().length > 0 ||
    (filters.tag ?? '').trim().length > 0;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          className="inline-flex flex-wrap max-w-full rounded-xl border bg-[var(--card)] p-1"
          role="group"
          aria-label="Filtrar por estado"
        >
          {STATUS_TABS.map((tab) => {
            const active = currentStatus === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={active}
                onClick={() => onStatusChange(tab.value)}
                className={cn(
                  'inline-flex items-center rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg)]',
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <div className="relative flex-1 sm:w-64 sm:flex-initial min-w-[180px]">
            <Search className="h-4 w-4 text-[var(--fg-muted)] pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2" />
            <Input
              value={searchText}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar título o slug…"
              aria-label="Buscar publicaciones"
              className="pl-8 h-8 text-xs bg-[var(--card)]"
            />
          </div>

          <Input
            aria-label="Filtrar por tag"
            value={filters.tag ?? ''}
            onChange={(e) => onTagChange(e.target.value)}
            placeholder="Tag…"
            className="w-28 sm:w-32 h-8 text-xs bg-[var(--card)]"
          />

          <select
            aria-label="Ordenar por"
            value={filters.sort ?? '-updated_at'}
            onChange={(e) => onSortChange(e.target.value)}
            className="h-8 rounded-lg border bg-[var(--card)] px-2.5 text-xs text-[var(--fg)]"
          >
            <option value="-updated_at">Más recientes</option>
            <option value="-published_at">Últimos publicados</option>
            <option value="title">Título (A–Z)</option>
            <option value="-created_at">Creación</option>
          </select>

          {hasActiveFilters && onResetFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onResetFilters}
              title="Limpiar búsqueda y filtros"
              className="h-8 px-2 text-xs"
            >
              <X className="h-3.5 w-3.5" />
              <span>Limpiar</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
