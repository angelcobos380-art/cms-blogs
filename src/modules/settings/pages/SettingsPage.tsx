import { useState } from 'react';
import { Copy, LogOut, Moon, Pencil, Plus, Sun, Trash2 } from 'lucide-react';
import { normalizeApiError } from '@core/api/errors';
import { useAuth } from '@core/auth/useAuth';
import { env } from '@core/config/env';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { ErrorState } from '@shared/components/ErrorState';
import { PageHeader } from '@shared/components/PageHeader';
import { StatusBadge } from '@shared/components/StatusBadge';
import { toast } from '@shared/components/Toaster';
import { Button } from '@shared/components/ui/button';
import { useThemeStore } from '@shared/hooks/useTheme';
import { cn } from '@shared/lib/cn';
import { SiteFormDialog } from '../components/SiteFormDialog';
import { useDeleteSite, useSites } from '../hooks/useSites';
import { useSettingsStore } from '../store/settings.store';
import type { Site } from '../types/site.types';

export function SettingsPage() {
  const { user, logout } = useAuth();
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const { data: sites = [], isLoading, isError, error, refetch } = useSites();
  const deleteSite = useDeleteSite();
  const projectsEnabled = useSettingsStore((s) => s.projectsEnabled);
  const setProjectsEnabled = useSettingsStore((s) => s.setProjectsEnabled);

  const [formOpen, setFormOpen] = useState(false);
  const [editingSite, setEditingSite] = useState<Site | null>(null);
  const [deletingSite, setDeletingSite] = useState<Site | null>(null);

  const handleCopyEndpoint = async (site: Site) => {
    const url = `${env.VITE_API_URL}/public/posts?site_id=${site.site_id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('URL pública copiada');
    } catch {
      toast.info(url);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingSite) return;
    try {
      await deleteSite.mutateAsync(deletingSite.site_id);
      toast.success('Sitio eliminado');
      setDeletingSite(null);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader title="Configuración" />

      {/* Apariencia */}
      <section className="rounded-2xl border bg-[var(--card)] p-5 space-y-4">
        <h2 className="text-sm font-semibold">Apariencia</h2>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-[var(--bg)] p-4">
          <div>
            <p className="text-sm font-medium">Tema de la interfaz</p>
            <p className="text-xs text-[var(--fg-muted)]">
              Elige entre modo claro u oscuro para el panel.
            </p>
          </div>
          <div className="inline-flex rounded-lg border bg-[var(--card)] p-1 gap-1">
            <button
              type="button"
              onClick={() => setTheme('light')}
              aria-pressed={theme === 'light'}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors',
                theme === 'light'
                  ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                  : 'text-[var(--fg-muted)] hover:text-[var(--fg)]',
              )}
            >
              <Sun className="h-3.5 w-3.5" />
              <span>Claro</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              aria-pressed={theme === 'dark'}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors',
                theme === 'dark'
                  ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                  : 'text-[var(--fg-muted)] hover:text-[var(--fg)]',
              )}
            >
              <Moon className="h-3.5 w-3.5" />
              <span>Oscuro</span>
            </button>
          </div>
        </div>
      </section>

      {/* Módulos */}
      <section className="rounded-2xl border bg-[var(--card)] p-5 space-y-4">
        <h2 className="text-sm font-semibold">Módulos</h2>

        <div className="flex items-center justify-between gap-4 rounded-xl border bg-[var(--bg)] p-4">
          <div>
            <p className="text-sm font-medium">Módulo de Proyectos</p>
            <p className="text-xs text-[var(--fg-muted)]">
              Muestra u oculta la sección Proyectos en la barra lateral.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={projectsEnabled}
            aria-label="Habilitar módulo de Proyectos"
            onClick={() => setProjectsEnabled(!projectsEnabled)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              projectsEnabled ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                projectsEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Sitios conectados */}
      <section className="rounded-2xl border bg-[var(--card)] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Sitios conectados</h2>
            <p className="text-xs text-[var(--fg-muted)] tabular-nums">
              {sites.length} {sites.length === 1 ? 'sitio registrado' : 'sitios registrados'}
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => {
              setEditingSite(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>Conectar sitio</span>
          </Button>
        </div>

        {isLoading && (
          <p className="text-xs text-[var(--fg-muted)] py-4">Cargando sitios…</p>
        )}

        {isError && (
          <ErrorState message={normalizeApiError(error).message} onRetry={() => refetch()} />
        )}

        {!isLoading && !isError && sites.length === 0 && (
          <p className="text-xs text-[var(--fg-muted)] py-4">
            No hay sitios conectados todavía.
          </p>
        )}

        {!isLoading && !isError && sites.length > 0 && (
          <div className="divide-y">
            {sites.map((site) => (
              <div key={site.site_id} className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium truncate">{site.name}</p>
                    <StatusBadge
                      label={site.is_active ? 'Activo' : 'Inactivo'}
                      tone={site.is_active ? 'success' : 'neutral'}
                    />
                  </div>
                  <p className="text-xs text-[var(--fg-muted)] font-mono truncate">
                    {site.domain || `slug: ${site.slug}`}
                    {site.webhook_url ? ' · webhook configurado' : ''}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Copiar endpoint de ${site.name}`}
                    title="Copiar URL pública de posts"
                    onClick={() => handleCopyEndpoint(site)}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Editar ${site.name}`}
                    onClick={() => {
                      setEditingSite(site);
                      setFormOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Eliminar ${site.name}`}
                    className="text-[var(--danger)] hover:text-[var(--danger)]"
                    onClick={() => setDeletingSite(site)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Cuenta y entorno */}
      <section className="rounded-2xl border bg-[var(--card)] p-5 space-y-4">
        <h2 className="text-sm font-semibold">Cuenta y entorno</h2>

        <div className="rounded-xl border bg-[var(--bg)] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium truncate">{user?.email ?? 'Admin'}</p>
              <StatusBadge label={user?.role ?? 'ADMIN'} tone="neutral" />
            </div>
            <p className="text-xs text-[var(--fg-muted)] font-mono truncate">
              API: {env.VITE_API_URL}
            </p>
          </div>

          <Button variant="outline" size="sm" onClick={logout}>
            <LogOut className="h-4 w-4" />
            <span>Cerrar sesión</span>
          </Button>
        </div>
      </section>

      <SiteFormDialog open={formOpen} site={editingSite} onClose={() => setFormOpen(false)} />

      <ConfirmDialog
        open={deletingSite !== null}
        onClose={() => setDeletingSite(null)}
        onConfirm={handleConfirmDelete}
        title="Eliminar sitio"
        description={
          deletingSite
            ? `¿Eliminar "${deletingSite.name}"? Los posts y proyectos asociados permanecerán disponibles sin sitio asignado.`
            : ''
        }
        confirmLabel="Eliminar"
        danger
        isLoading={deleteSite.isPending}
      />
    </div>
  );
}
