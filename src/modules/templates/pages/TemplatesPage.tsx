import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { ROUTES } from '@app/router/routes';
import { normalizeApiError } from '@core/api/errors';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { EmptyState } from '@shared/components/EmptyState';
import { ErrorState } from '@shared/components/ErrorState';
import { PageHeader } from '@shared/components/PageHeader';
import { toast } from '@shared/components/Toaster';
import { Button } from '@shared/components/ui/button';
import { Input } from '@shared/components/ui/input';
import { useDebounce } from '@shared/hooks/useDebounce';
import { cn } from '@shared/lib/cn';
import { TemplateGallery } from '../components/TemplateGallery';
import { useTemplateMutations } from '../hooks/useTemplateMutations';
import { useTemplates } from '../hooks/useTemplates';
import type { Template, TemplateStatus } from '../types/template.types';

const STATUS_TABS: Array<{ value: TemplateStatus | 'ALL'; label: string }> = [
  { value: 'ACTIVA', label: 'Activas' },
  { value: 'ARCHIVADA', label: 'Archivadas' },
  { value: 'ALL', label: 'Todas' },
];

export function TemplatesPage() {
  const [status, setStatus] = useState<TemplateStatus | 'ALL'>('ACTIVA');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [toDelete, setToDelete] = useState<Template | null>(null);

  const { data, isLoading, isError, error, refetch } = useTemplates(status, debouncedSearch);
  const { duplicate, setDefault, archive, restore, remove } = useTemplateMutations();

  const runAction = async (fn: () => Promise<unknown>, okMessage: string) => {
    try {
      await fn();
      toast.success(okMessage);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <PageHeader
        title="Plantillas"
        actions={
          <Link to={ROUTES.TEMPLATE_NEW}>
            <Button size="sm">
              <Plus className="h-4 w-4" />
              <span>Nueva plantilla</span>
            </Button>
          </Link>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          className="inline-flex flex-wrap max-w-full rounded-xl border bg-[var(--card)] p-1"
          role="group"
          aria-label="Filtrar estado de plantilla"
        >
          {STATUS_TABS.map((tab) => {
            const active = status === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={active}
                onClick={() => setStatus(tab.value)}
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

        <div className="relative w-full sm:w-64">
          <Search className="h-4 w-4 text-[var(--fg-muted)] pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar plantilla…"
            aria-label="Buscar plantilla"
            className="pl-8 h-8 text-xs bg-[var(--card)]"
          />
        </div>
      </div>

      {isLoading && !data && (
        <div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse"
          aria-busy="true"
          aria-label="Cargando plantillas"
        >
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-56 rounded-2xl border bg-[var(--card)] p-4 space-y-3">
              <div className="h-24 rounded-xl bg-[var(--bg-subtle)]" />
              <div className="h-4 w-1/2 rounded bg-[var(--bg-subtle)]" />
              <div className="h-3 w-3/4 rounded bg-[var(--bg-subtle)]" />
            </div>
          ))}
        </div>
      )}

      {isError && (
        <ErrorState message={normalizeApiError(error).message} onRetry={() => refetch()} />
      )}

      {!isLoading && !isError && data && data.items.length === 0 && (
        <EmptyState
          title="No hay plantillas en esta vista"
          description="Crea una nueva plantilla desde cero con tus propios colores y tipografía."
          action={
            <Link to={ROUTES.TEMPLATE_NEW}>
              <Button size="sm">
                <Plus className="h-4 w-4" />
                <span>Crear plantilla</span>
              </Button>
            </Link>
          }
        />
      )}

      {!isLoading && !isError && data && data.items.length > 0 && (
        <TemplateGallery
          items={data.items}
          onDuplicate={(id) => runAction(() => duplicate.mutateAsync(id), 'Plantilla duplicada')}
          onSetDefault={(id) =>
            runAction(() => setDefault.mutateAsync(id), 'Plantilla predeterminada actualizada')
          }
          onArchive={(id) => runAction(() => archive.mutateAsync(id), 'Plantilla archivada')}
          onRestore={(id) => runAction(() => restore.mutateAsync(id), 'Plantilla restaurada')}
          onDelete={(tpl) => setToDelete(tpl)}
        />
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          await runAction(() => remove.mutateAsync(toDelete.template_id), 'Plantilla eliminada');
          setToDelete(null);
        }}
        title="Eliminar plantilla"
        description={`¿Eliminar "${toDelete?.name ?? ''}"? Si algún post la usa, el servidor pedirá archivarla en su lugar.`}
        confirmLabel="Eliminar"
        danger
        isLoading={remove.isPending}
      />
    </div>
  );
}
