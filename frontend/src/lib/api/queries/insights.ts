import {queryOptions} from '@tanstack/react-query';
import {apiFetch} from '@/lib/api/fetcher';
import type {InsightListResponse} from '@/types';

export const insightKeys = {
  all: ['insights'] as const,
  list: (filter?: {type?: string}) =>
    [...insightKeys.all, 'list', filter ?? {}] as const,
  detail: (id: string) => [...insightKeys.all, 'detail', id] as const
};

export const insightsQuery = (filter: {type?: string} = {}) =>
  queryOptions({
    queryKey: insightKeys.list(filter),
    queryFn: async () => {
      const res = await apiFetch<InsightListResponse>(
        `/insights${filter.type ? `?type=${filter.type}` : ''}`
      );
      return res.items;
    },
    staleTime: 30_000
  });
