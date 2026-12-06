import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { metricsApi, metricsKeys } from '../api/metricsApi';

export function useMetricsSummary(months = 12, top = 5, siteId?: string) {
  return useQuery({
    queryKey: metricsKeys.summary(months, top, siteId),
    queryFn: () => metricsApi.summary(months, top, siteId),
    placeholderData: keepPreviousData,
  });
}
