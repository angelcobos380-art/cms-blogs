import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { siteKeys, sitesApi } from '../api/sitesApi';
import type { SitePayload, SiteUpdatePayload } from '../types/site.types';

export function useSites() {
  return useQuery({
    queryKey: siteKeys.list(),
    queryFn: sitesApi.list,
  });
}

export function useCreateSite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: SitePayload) => sitesApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: siteKeys.all });
    },
  });
}

export function useUpdateSite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ siteId, payload }: { siteId: string; payload: SiteUpdatePayload }) =>
      sitesApi.update(siteId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: siteKeys.all });
    },
  });
}

export function useDeleteSite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (siteId: string) => sitesApi.remove(siteId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: siteKeys.all });
    },
  });
}
