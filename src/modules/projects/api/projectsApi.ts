import { httpClient } from '@core/api/httpClient';
import type { Project, ProjectPayload, ProjectUpdatePayload } from '../types/project.types';

export const projectKeys = {
  all: ['projects'] as const,
  list: () => [...projectKeys.all, 'list'] as const,
};

interface UploadedMedia {
  media_id: string;
  url: string;
}

export const projectsApi = {
  async list(): Promise<Project[]> {
    const { data } = await httpClient.get<Project[]>('/projects');
    return [...data].sort((a, b) => a.sort_order - b.sort_order);
  },

  async create(payload: ProjectPayload): Promise<Project> {
    const { data } = await httpClient.post<Project>('/projects', payload);
    return data;
  },

  async update(projectId: string, payload: ProjectUpdatePayload): Promise<Project> {
    const { data } = await httpClient.put<Project>(`/projects/${projectId}`, payload);
    return data;
  },

  async publish(projectId: string): Promise<Project> {
    const { data } = await httpClient.post<Project>(`/projects/${projectId}/publish`);
    return data;
  },

  async unpublish(projectId: string): Promise<Project> {
    const { data } = await httpClient.post<Project>(`/projects/${projectId}/unpublish`);
    return data;
  },

  async remove(projectId: string): Promise<void> {
    await httpClient.delete(`/projects/${projectId}`);
  },

  async uploadCover(file: File, alt?: string): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);
    if (alt?.trim()) {
      formData.append('alt', alt.trim());
    }
    const { data } = await httpClient.post<UploadedMedia>('/media', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.url;
  },
};
