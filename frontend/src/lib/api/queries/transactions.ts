import {queryOptions} from '@tanstack/react-query';
import {apiFetch} from '@/lib/api/fetcher';
import type {Transaction, PaginatedResponse} from '@/types';

export type TransactionFilters = {
  month?: string;
  category?: string;
  type?: 'income' | 'expense';
  q?: string;
  page?: number;
  pageSize?: number;
  sort?: string;
};

export const transactionKeys = {
  all: ['transactions'] as const,
  lists: () => [...transactionKeys.all, 'list'] as const,
  list: (filters: TransactionFilters) =>
    [...transactionKeys.lists(), filters] as const,
  detail: (id: string) => [...transactionKeys.all, 'detail', id] as const
};

function buildQueryString(filters: TransactionFilters): string {
  const params = new URLSearchParams();
  if (filters.month) params.set('month', filters.month);
  if (filters.category) params.set('category', filters.category);
  if (filters.type) params.set('type', filters.type);
  if (filters.q) params.set('q', filters.q);
  if (filters.page) params.set('page', String(filters.page));
  if (filters.pageSize) params.set('page_size', String(filters.pageSize));
  if (filters.sort) params.set('sort', filters.sort);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export const transactionsQuery = (filters: TransactionFilters = {}) =>
  queryOptions({
    queryKey: transactionKeys.list(filters),
    queryFn: () =>
      apiFetch<PaginatedResponse<Transaction>>(
        `/transactions${buildQueryString(filters)}`
      ),
    staleTime: 30_000
  });
