import {queryOptions} from '@tanstack/react-query';
import {apiFetch} from '@/lib/api/fetcher';
import type {Goal} from '@/types';

export const goalKeys = {
  all: ['goals'] as const,
  list: () => [...goalKeys.all, 'list'] as const,
  detail: (id: string) => [...goalKeys.all, 'detail', id] as const
};

export const goalsQuery = () =>
  queryOptions({
    queryKey: goalKeys.list(),
    queryFn: () => apiFetch<Goal[]>('/goals'),
    staleTime: 60_000
  });
