import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { StatusBadge } from '@shared/components/StatusBadge';
import { Button } from '@shared/components/ui/button';
import { cn } from '@shared/lib/cn';
import type { Project } from '../types/project.types';

interface ProjectCardProps {
  project: Project;
  displayOrder?: number;
  dragDisabled?: boolean;
  isTransitioning?: boolean;
  onEdit: (project: Project) => void;
  onTogglePublish: (project: Project) => void;
  onDelete: (project: Project) => void;
}

function DragHandleIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <line x1="3" y1="4.5" x2="13" y2="4.5" />
      <line x1="3" y1="8" x2="13" y2="8" />
      <line x1="3" y1="11.5" x2="13" y2="11.5" />
    </svg>
  );
}

export function ProjectCard({
  project,
  displayOrder,
  dragDisabled = false,
  isTransitioning = false,
  onEdit,
  onTogglePublish,
  onDelete,
}: ProjectCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: project.project_id,
    disabled: dragDisabled,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isPublished = project.status === 'PUBLICADO';

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={cn(
        'flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border bg-[var(--card)] p-4 transition-shadow',
        isDragging && 'z-10 shadow-lg ring-2 ring-[var(--accent)]/40 opacity-95',
      )}
    >
      <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
        <button
          type="button"
          {...attributes}
          {...listeners}
          disabled={dragDisabled}
          aria-label={`Reordenar ${project.title}`}
          title={dragDisabled ? 'Limpia los filtros para reordenar' : 'Arrastrar para reordenar'}
          className={cn(
            'touch-none shrink-0 rounded-lg p-1.5 text-[var(--fg-muted)] transition-colors',
            dragDisabled
              ? 'opacity-35 cursor-not-allowed'
              : 'hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)] cursor-grab active:cursor-grabbing',
          )}
        >
          <DragHandleIcon />
        </button>

        {project.cover_image_url && (
          <img
            src={project.cover_image_url}
            alt={project.title}
            className="h-14 w-20 shrink-0 rounded-lg border object-cover bg-[var(--bg-subtle)]"
          />
        )}

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-[var(--fg)] truncate">{project.title}</h2>
            <StatusBadge
              label={isPublished ? 'Publicado' : 'Borrador'}
              tone={isPublished ? 'success' : 'warning'}
            />
            {project.is_featured && <StatusBadge label="Destacado" tone="info" />}
            <span className="text-[11px] font-mono text-[var(--fg-muted)] tabular-nums">
              #{displayOrder ?? project.sort_order + 1}
            </span>
          </div>

          <p className="text-xs text-[var(--fg-muted)] line-clamp-2 break-words">
            {project.description}
          </p>

          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {project.stack.slice(0, 6).map((tech) => (
              <span
                key={tech}
                className="inline-flex items-center rounded-md border bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--fg-muted)] max-w-[140px] truncate"
              >
                {tech}
              </span>
            ))}
            {project.stack.length > 6 && (
              <span
                title={project.stack.slice(6).join(', ')}
                className="text-[11px] text-[var(--fg-muted)] tabular-nums px-1"
              >
                +{project.stack.length - 6}
              </span>
            )}
            {project.demo_url && (
              <a
                href={project.demo_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline ml-1"
              >
                <span>Demo</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 sm:pl-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onTogglePublish(project)}
          disabled={isTransitioning}
        >
          {isPublished ? 'Despublicar' : 'Publicar'}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onEdit(project)}
          aria-label={`Editar ${project.title}`}
          title="Editar"
        >
          <Pencil className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onDelete(project)}
          aria-label={`Eliminar ${project.title}`}
          title="Eliminar"
          className="text-[var(--danger)] hover:text-[var(--danger)]"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </article>
  );
}
