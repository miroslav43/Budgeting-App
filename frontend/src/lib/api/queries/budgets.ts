import {queryOptions} from '@tanstack/react-query';
import {apiFetch} from '@/lib/api/fetcher';
import type {Budget} from '@/types';

export const budgetKeys = {
  all: ['budgets'] as const,
  list: () => [...budgetKeys.all, 'list'] as const,
  detail: (id: string) => [...budgetKeys.all, 'detail', id] as const
};

export const budgetsQuery = () =>
  queryOptions({
    queryKey: budgetKeys.list(),
    queryFn: () => apiFetch<Budget[]>('/budgets'),
    staleTime: 60_000
  });
