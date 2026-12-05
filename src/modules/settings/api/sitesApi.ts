import { httpClient } from '@core/api/httpClient';
import type { Site, SitePayload, SiteUpdatePayload } from '../types/site.types';

export const siteKeys = {
  all: ['sites'] as const,
  list: () => [...siteKeys.all, 'list'] as const,
};

export const sitesApi = {
  async list(): Promise<Site[]> {
    const { data } = await httpClient.get<Site[]>('/sites');
    return data;
  },

  async create(payload: SitePayload): Promise<Site> {
    const { data } = await httpClient.post<Site>('/sites', payload);
    return data;
  },

  async update(siteId: string, payload: SiteUpdatePayload): Promise<Site> {
    const { data } = await httpClient.put<Site>(`/sites/${siteId}`, payload);
    return data;
  },

  async remove(siteId: string): Promise<void> {
    await httpClient.delete(`/sites/${siteId}`);
  },
};
