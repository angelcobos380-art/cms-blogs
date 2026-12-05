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
import { useTemplateMutations, useTemplates } from '@templates';
import { SiteFormDialog } from '../components/SiteFormDialog';
import { useDeleteSite, useSites } from '../hooks/useSites';
import { useSettingsStore } from '../store/settings.store';
import type { Site } from '../types/site.types';

const AUTOSAVE_OPTIONS = [
  { value: 1000, label: '1 segundo' },
  { value: 2000, label: '2 segundos' },
  { value: 5000, label: '5 segundos' },
  { value: 0, label: 'Solo manual' },
];

export function SettingsPage() {
  const { user, logout } = useAuth();
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);

  const projectsEnabled = useSettingsStore((s) => s.projectsEnabled);
  const setProjectsEnabled = useSettingsStore((s) => s.setProjectsEnabled);
  const autosaveDelayMs = useSettingsStore((s) => s.autosaveDelayMs);
  const setAutosaveDelayMs = useSettingsStore((s) => s.setAutosaveDelayMs);

  const { data: sites = [], isLoading, isError, error, refetch } = useSites();
  const deleteSite = useDeleteSite();

  const { data: templatesData } = useTemplates('ACTIVA');
  const { setDefault: setDefaultTemplate } = useTemplateMutations();
  const templates = templatesData?.items ?? [];
  const defaultTemplate = templates.find((t) => t.is_default) ?? templates[0] ?? null;

  const [formOpen, setFormOpen] = useState(false);
  const [editingSite, setEditingSite] = useState<Site | null>(null);
  const [deletingSite, setDeletingSite] = useState<Site | null>(null);

  const handleDefaultTemplateChange = async (templateId: string) => {
    if (!templateId || templateId === defaultTemplate?.template_id) return;
    try {
      await setDefaultTemplate.mutateAsync(templateId);
      toast.success('Plantilla predeterminada actualizada');
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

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
    <div className="max-w-5xl mx-auto space-y-6">
      <PageHeader title="Configuración" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Columna izquierda: Preferencias y Editorial */}
        <div className="space-y-5">
          <section className="rounded-2xl border bg-[var(--card)] p-5 space-y-4">
            <h2 className="text-sm font-semibold">Preferencias</h2>

            <div className="space-y-3 divide-y">
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div>
                  <p className="text-sm font-medium">Tema</p>
                  <p className="text-xs text-[var(--fg-muted)]">Apariencia del panel</p>
                </div>
                <div className="inline-flex rounded-lg border bg-[var(--bg)] p-0.5 gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setTheme('light')}
                    aria-pressed={theme === 'light'}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors',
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
                      'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors',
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

              <div className="flex items-center justify-between gap-4 pt-3">
                <div>
                  <p className="text-sm font-medium">Módulo de Proyectos</p>
                  <p className="text-xs text-[var(--fg-muted)]">Visible en la barra lateral</p>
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

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
                <div>
                  <label htmlFor="settings-autosave" className="text-sm font-medium block">
                    Autoguardado
                  </label>
                  <p className="text-xs text-[var(--fg-muted)]">Espera al editar borradores</p>
                </div>
                <select
                  id="settings-autosave"
                  value={autosaveDelayMs}
                  onChange={(e) => setAutosaveDelayMs(Number(e.target.value))}
                  className="h-8 w-full sm:w-auto rounded-lg border bg-[var(--bg)] px-2.5 text-xs text-[var(--fg)] tabular-nums"
                >
                  {AUTOSAVE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border bg-[var(--card)] p-5 space-y-3">
            <h2 className="text-sm font-semibold">Editorial</h2>

            <div className="space-y-2">
              <label
                htmlFor="settings-default-template"
                className="text-xs font-medium text-[var(--fg-muted)] block"
              >
                Plantilla predeterminada para nuevos artículos
              </label>
              <select
                id="settings-default-template"
                value={defaultTemplate?.template_id ?? ''}
                disabled={templates.length === 0 || setDefaultTemplate.isPending}
                onChange={(e) => void handleDefaultTemplateChange(e.target.value)}
                className="h-9 w-full rounded-lg border bg-[var(--bg)] px-3 text-xs text-[var(--fg)]"
              >
                {templates.length === 0 && <option value="">Sin plantillas activas</option>}
                {templates.map((tpl) => (
                  <option key={tpl.template_id} value={tpl.template_id}>
                    {tpl.name}
                  </option>
                ))}
              </select>

              {defaultTemplate && (
                <div className="flex items-center justify-between rounded-lg border bg-[var(--bg)] px-3 py-2 text-xs">
                  <span className="text-[var(--fg-muted)] truncate">
                    {defaultTemplate.description || defaultTemplate.name}
                  </span>
                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    {[
                      defaultTemplate.tokens.colors.background,
                      defaultTemplate.tokens.colors.surface,
                      defaultTemplate.tokens.colors.accent,
                      defaultTemplate.tokens.colors.text,
                    ].map((color, idx) => (
                      <span
                        key={`${color}-${idx}`}
                        className="h-3.5 w-3.5 rounded-full border"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Columna derecha: Sitios conectados y Cuenta */}
        <div className="space-y-5">
          <section className="rounded-2xl border bg-[var(--card)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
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

            {isLoading && <p className="text-xs text-[var(--fg-muted)] py-3">Cargando sitios…</p>}

            {isError && (
              <ErrorState message={normalizeApiError(error).message} onRetry={() => refetch()} />
            )}

            {!isLoading && !isError && sites.length === 0 && (
              <p className="text-xs text-[var(--fg-muted)] py-3">
                No hay sitios conectados todavía.
              </p>
            )}

            {!isLoading && !isError && sites.length > 0 && (
              <div className="divide-y">
                {sites.map((site) => (
                  <div key={site.site_id} className="py-2.5 flex flex-wrap items-center justify-between gap-3">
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
                        {site.webhook_url ? ' · webhook' : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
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

          <section className="rounded-2xl border bg-[var(--card)] p-5 space-y-4">
            <h2 className="text-sm font-semibold">Cuenta y sesión</h2>

            <div className="rounded-xl border bg-[var(--bg)] p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 min-w-0 flex-1">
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
        </div>
      </div>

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
