import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { projectKeys, projectsApi } from '../api/projectsApi';
import type { Project, ProjectPayload, ProjectUpdatePayload } from '../types/project.types';

export function useProjects() {
  return useQuery({
    queryKey: projectKeys.list(),
    queryFn: projectsApi.list,
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ProjectPayload) => projectsApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function useUpdateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ projectId, payload }: { projectId: string; payload: ProjectUpdatePayload }) =>
      projectsApi.update(projectId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function usePublishProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (projectId: string) => projectsApi.publish(projectId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function useUnpublishProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (projectId: string) => projectsApi.unpublish(projectId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (projectId: string) => projectsApi.remove(projectId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function useReorderProjects() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (updates: Array<{ projectId: string; sort_order: number }>) => {
      await Promise.all(
        updates.map(({ projectId, sort_order }) =>
          projectsApi.update(projectId, { sort_order }),
        ),
      );
    },
    onMutate: async (updates) => {
      await qc.cancelQueries({ queryKey: projectKeys.list() });
      const previous = qc.getQueryData<Project[]>(projectKeys.list());
      if (previous) {
        const orderMap = new Map(updates.map((u) => [u.projectId, u.sort_order]));
        const next = previous
          .map((item) =>
            orderMap.has(item.project_id)
              ? { ...item, sort_order: orderMap.get(item.project_id)! }
              : item,
          )
          .sort((a, b) => a.sort_order - b.sort_order);
        qc.setQueryData(projectKeys.list(), next);
      }
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        qc.setQueryData(projectKeys.list(), context.previous);
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}
