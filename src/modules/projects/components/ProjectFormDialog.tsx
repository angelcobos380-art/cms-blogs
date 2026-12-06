import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Upload, X } from 'lucide-react';
import { normalizeApiError } from '@core/api/errors';
import { useSites } from '@settings';
import { toast } from '@shared/components/Toaster';
import { Button } from '@shared/components/ui/button';
import { Dialog } from '@shared/components/ui/dialog';
import { Input } from '@shared/components/ui/input';
import { projectsApi } from '../api/projectsApi';
import { useCreateProject, useUpdateProject } from '../hooks/useProjects';
import { projectSchema } from '../schemas/project.schema';
import type { Project } from '../types/project.types';

interface ProjectFormDialogProps {
  open: boolean;
  project: Project | null;
  nextSortOrder: number;
  onClose: () => void;
}

export function ProjectFormDialog({
  open,
  project,
  nextSortOrder,
  onClose,
}: ProjectFormDialogProps) {
  const createProject = useCreateProject();
  const updateProject = useUpdateProject();
  const { data: sites = [] } = useSites();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [stack, setStack] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [siteId, setSiteId] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEditing = project !== null;

  useEffect(() => {
    if (!open) return;
    setError(null);
    setTagInput('');
    if (project) {
      setTitle(project.title);
      setDescription(project.description);
      setDemoUrl(project.demo_url ?? '');
      setCoverImageUrl(project.cover_image_url ?? '');
      setStack(project.stack ?? []);
      setIsFeatured(project.is_featured);
      setSiteId(project.site_id ?? '');
    } else {
      setTitle('');
      setDescription('');
      setDemoUrl('');
      setCoverImageUrl('');
      setStack([]);
      setIsFeatured(false);
      setSiteId('');
    }
  }, [open, project]);

  const addTag = () => {
    const clean = tagInput.trim();
    if (!clean) return;
    if (!stack.includes(clean)) {
      setStack((prev) => [...prev, clean]);
    }
    setTagInput('');
  };

  const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag();
    }
  };

  const removeTag = (tag: string) => {
    setStack((prev) => prev.filter((item) => item !== tag));
  };

  const handleCoverUpload = async (file: File) => {
    setError(null);
    setUploadingCover(true);
    try {
      const url = await projectsApi.uploadCover(file, title || file.name);
      setCoverImageUrl(url);
      toast.success('Portada subida');
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const pendingTag = tagInput.trim();
    const mergedStack =
      pendingTag && !stack.includes(pendingTag) ? [...stack, pendingTag] : stack;
    if (pendingTag) {
      setStack(mergedStack);
      setTagInput('');
    }

    const parsed = projectSchema.safeParse({
      title,
      description,
      demo_url: demoUrl,
      cover_image_url: coverImageUrl,
      stack: mergedStack,
      is_featured: isFeatured,
      sort_order: project ? project.sort_order : nextSortOrder,
      site_id: siteId || null,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Revisa los campos del proyecto');
      return;
    }

    const payload = {
      title: parsed.data.title,
      description: parsed.data.description,
      demo_url: parsed.data.demo_url || null,
      cover_image_url: parsed.data.cover_image_url || null,
      stack: parsed.data.stack,
      is_featured: parsed.data.is_featured,
      sort_order: parsed.data.sort_order,
      site_id: parsed.data.site_id ?? null,
    };

    try {
      if (isEditing) {
        await updateProject.mutateAsync({ projectId: project.project_id, payload });
        toast.success('Proyecto actualizado');
      } else {
        await createProject.mutateAsync(payload);
        toast.success('Proyecto creado');
      }
      onClose();
    } catch (err) {
      setError(normalizeApiError(err).message);
    }
  };

  const isSaving = createProject.isPending || updateProject.isPending;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEditing ? 'Editar proyecto' : 'Nuevo proyecto'}
      className="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="project-title" className="text-xs font-medium text-[var(--fg-muted)]">
            Título
          </label>
          <Input
            id="project-title"
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej. Portfolio Headless"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="project-description" className="text-xs font-medium text-[var(--fg-muted)]">
            Descripción
          </label>
          <textarea
            id="project-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe el problema, arquitectura y resultado del proyecto"
            className="w-full rounded-lg border bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="project-demo-url" className="text-xs font-medium text-[var(--fg-muted)]">
            URL de demo (opcional)
          </label>
          <Input
            id="project-demo-url"
            value={demoUrl}
            onChange={(e) => setDemoUrl(e.target.value)}
            placeholder="https://demo.ejemplo.com"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="project-cover-url" className="text-xs font-medium text-[var(--fg-muted)]">
            Portada (opcional)
          </label>
          <div className="flex gap-2">
            <Input
              id="project-cover-url"
              value={coverImageUrl}
              onChange={(e) => setCoverImageUrl(e.target.value)}
              placeholder="https://... o sube una imagen"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleCoverUpload(file);
                e.target.value = '';
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploadingCover}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{uploadingCover ? 'Subiendo…' : 'Subir'}</span>
            </Button>
          </div>
          {coverImageUrl && (
            <div className="relative mt-2 inline-block">
              <img
                src={coverImageUrl}
                alt="Vista previa de portada"
                className="h-20 w-36 rounded-lg border object-cover bg-[var(--bg-subtle)]"
              />
              <button
                type="button"
                onClick={() => setCoverImageUrl('')}
                aria-label="Quitar portada"
                className="absolute -top-1.5 -right-1.5 rounded-full border bg-[var(--card)] p-0.5 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="project-stack-input" className="text-xs font-medium text-[var(--fg-muted)]">
            Stack tecnológico
          </label>
          <div className="flex gap-2">
            <Input
              id="project-stack-input"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleTagKeyDown}
              placeholder="Ej. React, FastAPI, PostgreSQL"
            />
            <Button type="button" variant="outline" size="sm" onClick={addTag}>
              Agregar
            </Button>
          </div>
          {stack.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {stack.map((tech) => (
                <span
                  key={tech}
                  className="inline-flex items-center gap-1 rounded-md border bg-[var(--bg-subtle)] px-2 py-0.5 text-xs text-[var(--fg)]"
                >
                  <span>{tech}</span>
                  <button
                    type="button"
                    onClick={() => removeTag(tech)}
                    aria-label={`Quitar ${tech}`}
                    className="text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <label className="flex items-center gap-2 text-sm text-[var(--fg)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isFeatured}
            onChange={(e) => setIsFeatured(e.target.checked)}
            className="h-4 w-4 rounded border accent-[var(--accent)]"
          />
          <span>Destacar proyecto</span>
        </label>

        {sites.length > 0 && (
          <div className="space-y-1.5">
            <label htmlFor="project-site" className="text-xs font-medium text-[var(--fg-muted)]">
              Sitio destino (opcional)
            </label>
            <select
              id="project-site"
              value={siteId}
              onChange={(e) => setSiteId(e.target.value)}
              className="h-9 w-full rounded-lg border bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
            >
              <option value="">Global (todos los sitios)</option>
              {sites.map((s) => (
                <option key={s.site_id} value={s.site_id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {error && (
          <p className="text-xs text-[var(--danger)]" role="alert">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" size="sm" disabled={isSaving || uploadingCover}>
            {isSaving ? 'Guardando…' : isEditing ? 'Guardar cambios' : 'Crear proyecto'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
