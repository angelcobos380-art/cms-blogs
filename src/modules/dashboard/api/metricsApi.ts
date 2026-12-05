import { httpClient } from '@core/api/httpClient';
import type { MetricsSummary, ViewsGranularity, ViewsSeriesResponse } from '../types/metrics.types';

export interface MetricsOverviewPost {
  post_id: string;
  slug: string;
  title: string;
  views: number;
  last_viewed_at: string | null;
}

export interface MetricsOverviewResponse {
  total_post_views: number;
  total_project_views: number;
  posts: MetricsOverviewPost[];
}

export const metricsKeys = {
  all: ['metrics'] as const,
  summary: (months = 12, top = 5, siteId?: string) =>
    [...metricsKeys.all, 'summary', months, top, siteId] as const,
  views: (params: {
    from: string;
    to: string;
    granularity: ViewsGranularity;
    postId?: string;
    siteId?: string;
  }) => [...metricsKeys.all, 'views', params] as const,
};

export const metricsApi = {
  async overview(siteId?: string): Promise<MetricsOverviewResponse> {
    const params: Record<string, string> = {};
    if (siteId) params.site_id = siteId;
    const { data } = await httpClient.get<MetricsOverviewResponse>('/metrics/overview', { params });
    return data;
  },

  async summary(months = 12, top = 5, siteId?: string): Promise<MetricsSummary> {
    const params: Record<string, string | number> = { months, top };
    if (siteId) params.site_id = siteId;
    const { data } = await httpClient.get<MetricsSummary>('/metrics/summary', { params });
    return data;
  },

  async views(params: {
    from: string;
    to: string;
    granularity: ViewsGranularity;
    post_id?: string;
    site_id?: string;
  }): Promise<ViewsSeriesResponse> {
    const query: Record<string, string> = {
      from: params.from,
      to: params.to,
      granularity: params.granularity,
    };
    if (params.post_id) query.post_id = params.post_id;
    if (params.site_id) query.site_id = params.site_id;
    const { data } = await httpClient.get<ViewsSeriesResponse>('/metrics/views', { params: query });
    return data;
  },
};
