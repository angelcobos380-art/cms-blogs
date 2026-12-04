import { useEffect, useState, type FormEvent } from 'react';
import { normalizeApiError } from '@core/api/errors';
import { toast } from '@shared/components/Toaster';
import { Button } from '@shared/components/ui/button';
import { Dialog } from '@shared/components/ui/dialog';
import { Input } from '@shared/components/ui/input';
import { useCreateSite, useUpdateSite } from '../hooks/useSites';
import type { Site } from '../types/site.types';

interface SiteFormDialogProps {
  open: boolean;
  site: Site | null;
  onClose: () => void;
}

export function SiteFormDialog({ open, site, onClose }: SiteFormDialogProps) {
  const createSite = useCreateSite();
  const updateSite = useUpdateSite();

  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isEditing = site !== null;

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (site) {
      setName(site.name);
      setDomain(site.domain ?? '');
      setWebhookUrl(site.webhook_url ?? '');
      setIsActive(site.is_active);
    } else {
      setName('');
      setDomain('');
      setWebhookUrl('');
      setIsActive(true);
    }
  }, [open, site]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('El nombre del sitio debe tener al menos 2 caracteres.');
      return;
    }

    const payload = {
      name: name.trim(),
      domain: domain.trim() || null,
      webhook_url: webhookUrl.trim() || null,
      is_active: isActive,
    };

    try {
      if (isEditing) {
        await updateSite.mutateAsync({ siteId: site.site_id, payload });
        toast.success('Sitio actualizado');
      } else {
        await createSite.mutateAsync(payload);
        toast.success('Sitio conectado');
      }
      onClose();
    } catch (err) {
      setError(normalizeApiError(err).message);
    }
  };

  const isSaving = createSite.isPending || updateSite.isPending;

  return (
    <Dialog open={open} onClose={onClose} title={isEditing ? 'Editar sitio' : 'Conectar sitio'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="site-name" className="text-xs font-medium text-[var(--fg-muted)]">
            Nombre
          </label>
          <Input
            id="site-name"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Blog Principal"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="site-domain" className="text-xs font-medium text-[var(--fg-muted)]">
            Dominio (opcional)
          </label>
          <Input
            id="site-domain"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            placeholder="https://blog.ejemplo.com"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="site-webhook" className="text-xs font-medium text-[var(--fg-muted)]">
            Webhook de rebuild (opcional)
          </label>
          <Input
            id="site-webhook"
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
            placeholder="https://api.vercel.com/v1/integrations/deploy/..."
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-[var(--fg)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border accent-[var(--accent)]"
          />
          <span>Sitio activo</span>
        </label>

        {error && (
          <p className="text-xs text-[var(--danger)]" role="alert">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" size="sm" disabled={isSaving}>
            {isSaving ? 'Guardando…' : isEditing ? 'Guardar cambios' : 'Conectar sitio'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
