import { useMemo, useState } from 'react';
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Plus, Search } from 'lucide-react';
import { normalizeApiError } from '@core/api/errors';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { EmptyState } from '@shared/components/EmptyState';
import { ErrorState } from '@shared/components/ErrorState';
import { PageHeader } from '@shared/components/PageHeader';
import { toast } from '@shared/components/Toaster';
import { Button } from '@shared/components/ui/button';
import { Input } from '@shared/components/ui/input';
import { cn } from '@shared/lib/cn';
import { ProjectCard } from '../components/ProjectCard';
import { ProjectFormDialog } from '../components/ProjectFormDialog';
import {
  useDeleteProject,
  useProjects,
  usePublishProject,
  useReorderProjects,
  useUnpublishProject,
} from '../hooks/useProjects';
import type { Project, ProjectStatusFilter } from '../types/project.types';

const STATUS_TABS: Array<{ value: ProjectStatusFilter; label: string }> = [
  { value: 'ALL', label: 'Todos' },
  { value: 'PUBLICADO', label: 'Publicados' },
  { value: 'BORRADOR', label: 'Borradores' },
];

export function ProjectsPage() {
  const { data: projects = [], isLoading, isError, error, refetch } = useProjects();
  const publishProject = usePublishProject();
  const unpublishProject = useUnpublishProject();
  const deleteProject = useDeleteProject();
  const reorderProjects = useReorderProjects();

  const [statusFilter, setStatusFilter] = useState<ProjectStatusFilter>('ALL');
  const [searchText, setSearchText] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);
  const [unpublishingProject, setUnpublishingProject] = useState<Project | null>(null);
  const [transitioningId, setTransitioningId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const counts = useMemo(() => {
    let published = 0;
    let draft = 0;
    for (const p of projects) {
      if (p.status === 'PUBLICADO') published += 1;
      else draft += 1;
    }
    return { ALL: projects.length, PUBLICADO: published, BORRADOR: draft };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return projects.filter((project) => {
      if (statusFilter !== 'ALL' && project.status !== statusFilter) return false;
      if (!q) return true;
      return (
        project.title.toLowerCase().includes(q) ||
        project.description.toLowerCase().includes(q) ||
        project.stack.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [projects, statusFilter, searchText]);

  const isFiltered = statusFilter !== 'ALL' || searchText.trim().length > 0;

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || isFiltered) return;

    const oldIndex = projects.findIndex((p) => p.project_id === active.id);
    const newIndex = projects.findIndex((p) => p.project_id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(projects, oldIndex, newIndex);
    const updates = reordered
      .map((item, index) => ({ item, index }))
      .filter(({ item, index }) => item.sort_order !== index)
      .map(({ item, index }) => ({ projectId: item.project_id, sort_order: index }));

    if (updates.length === 0) return;

    reorderProjects.mutate(updates, {
      onError: (err) => toast.error(normalizeApiError(err).message),
    });
  };

  const handleTogglePublish = async (project: Project) => {
    if (project.status === 'PUBLICADO') {
      setUnpublishingProject(project);
      return;
    }
    setTransitioningId(project.project_id);
    try {
      await publishProject.mutateAsync(project.project_id);
      toast.success('Proyecto publicado');
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    } finally {
      setTransitioningId(null);
    }
  };

  const handleConfirmUnpublish = async () => {
    if (!unpublishingProject) return;
    setTransitioningId(unpublishingProject.project_id);
    try {
      await unpublishProject.mutateAsync(unpublishingProject.project_id);
      toast.success('Proyecto pasado a borrador');
      setUnpublishingProject(null);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    } finally {
      setTransitioningId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingProject) return;
    try {
      await deleteProject.mutateAsync(deletingProject.project_id);
      toast.success('Proyecto eliminado');
      setDeletingProject(null);
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    }
  };

  const openCreate = () => {
    setEditingProject(null);
    setFormOpen(true);
  };

  const openEdit = (project: Project) => {
    setEditingProject(project);
    setFormOpen(true);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <PageHeader
        title="Proyectos"
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            <span>Nuevo proyecto</span>
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex flex-wrap max-w-full rounded-xl border bg-[var(--card)] p-1"
          role="group"
          aria-label="Filtrar por estado"
        >
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                aria-pressed={active}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg)]',
                )}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums opacity-75">{counts[tab.value]}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[var(--fg-muted)]" />
          <Input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Buscar por título o stack…"
            aria-label="Buscar proyectos"
            className="pl-8"
          />
        </div>
      </div>

      {isLoading && (
        <div className="space-y-3 animate-pulse" aria-busy="true" aria-label="Cargando proyectos">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 rounded-xl border bg-[var(--card)] p-4 flex items-center justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="h-4 w-48 max-w-full rounded bg-[var(--bg-subtle)]" />
                <div className="h-3 w-80 max-w-full rounded bg-[var(--bg-subtle)]" />
              </div>
              <div className="h-8 w-24 rounded-lg bg-[var(--bg-subtle)]" />
            </div>
          ))}
        </div>
      )}

      {isError && (
        <ErrorState message={normalizeApiError(error).message} onRetry={() => refetch()} />
      )}

      {!isLoading && !isError && filteredProjects.length === 0 && (
        <EmptyState
          title="No hay proyectos que coincidan"
          description="Crea tu primer proyecto o ajusta los filtros activos."
          action={
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              <span>Nuevo proyecto</span>
            </Button>
          }
        />
      )}

      {!isLoading && !isError && filteredProjects.length > 0 && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={filteredProjects.map((p) => p.project_id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-3">
              {filteredProjects.map((project, index) => (
                <ProjectCard
                  key={project.project_id}
                  project={project}
                  displayOrder={index + 1}
                  dragDisabled={isFiltered}
                  isTransitioning={transitioningId === project.project_id}
                  onEdit={openEdit}
                  onTogglePublish={handleTogglePublish}
                  onDelete={setDeletingProject}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <ProjectFormDialog
        open={formOpen}
        project={editingProject}
        nextSortOrder={projects.length}
        onClose={() => setFormOpen(false)}
      />

      <ConfirmDialog
        open={unpublishingProject !== null}
        onClose={() => setUnpublishingProject(null)}
        onConfirm={handleConfirmUnpublish}
        title="Despublicar proyecto"
        description={
          unpublishingProject
            ? `"${unpublishingProject.title}" dejará de mostrarse en el portafolio público y pasará a borrador.`
            : ''
        }
        confirmLabel="Despublicar"
        isLoading={unpublishProject.isPending}
      />

      <ConfirmDialog
        open={deletingProject !== null}
        onClose={() => setDeletingProject(null)}
        onConfirm={handleConfirmDelete}
        title="Eliminar proyecto"
        description={
          deletingProject
            ? `¿Eliminar "${deletingProject.title}"? Esta acción no se puede deshacer.`
            : ''
        }
        confirmLabel="Eliminar"
        danger
        isLoading={deleteProject.isPending}
      />
    </div>
  );
}
