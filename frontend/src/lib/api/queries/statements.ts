import {queryOptions} from '@tanstack/react-query';
import {apiFetch} from '@/lib/api/fetcher';
import type {Statement, StatementListResponse} from '@/types';

export const statementKeys = {
  all: ['statements'] as const,
  lists: () => [...statementKeys.all, 'list'] as const,
  list: () => [...statementKeys.lists()] as const,
  detail: (id: string) => [...statementKeys.all, 'detail', id] as const
};

export const statementsQuery = () =>
  queryOptions({
    queryKey: statementKeys.list(),
    queryFn: async () => {
      const res = await apiFetch<StatementListResponse>('/statements');
      return res.items;
    },
    staleTime: 15_000,
    refetchInterval: (query) => {
      const data = query.state.data as Statement[] | undefined;
      const anyProcessing = data?.some(
        (s) => s.status === 'processing' || s.status === 'uploaded'
      );
      return anyProcessing ? 3000 : false;
    }
  });

export const statementQuery = (id: string) =>
  queryOptions({
    queryKey: statementKeys.detail(id),
    queryFn: () => apiFetch<Statement>(`/statements/${id}`),
    refetchInterval: (query) => {
      const data = query.state.data as Statement | undefined;
      if (!data) return 2000;
      return data.status === 'processing' || data.status === 'uploaded'
        ? 2000
        : false;
    }
  });
