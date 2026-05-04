import {queryOptions} from '@tanstack/react-query';
import {apiFetch} from '@/lib/api/fetcher';
import type {
  DashboardCharts,
  DashboardSummary,
  TopExpensesResponse
} from '@/types';

export const dashboardKeys = {
  all: ['dashboard'] as const,
  summary: (month?: string) =>
    [...dashboardKeys.all, 'summary', month ?? 'current'] as const,
  charts: (month?: string) =>
    [...dashboardKeys.all, 'charts', month ?? 'current'] as const,
  topExpenses: (month?: string, limit?: number) =>
    [
      ...dashboardKeys.all,
      'top-expenses',
      month ?? 'current',
      limit ?? 5
    ] as const
};

export const dashboardSummaryQuery = (params: {month?: string} = {}) =>
  queryOptions({
    queryKey: dashboardKeys.summary(params.month),
    queryFn: () =>
      apiFetch<DashboardSummary>(
        `/dashboard/summary${params.month ? `?month=${params.month}` : ''}`
      ),
    staleTime: 60_000
  });

export const dashboardChartsQuery = (params: {month?: string} = {}) =>
  queryOptions({
    queryKey: dashboardKeys.charts(params.month),
    queryFn: () =>
      apiFetch<DashboardCharts>(
        `/dashboard/charts${params.month ? `?month=${params.month}` : ''}`
      ),
    staleTime: 60_000
  });

export const topExpensesQuery = (params: {month?: string; limit?: number} = {}) =>
  queryOptions({
    queryKey: dashboardKeys.topExpenses(params.month, params.limit),
    queryFn: () => {
      const qs = new URLSearchParams();
      if (params.month) qs.set('month', params.month);
      if (params.limit) qs.set('limit', String(params.limit));
      const tail = qs.toString();
      return apiFetch<TopExpensesResponse>(
        `/dashboard/top-expenses${tail ? `?${tail}` : ''}`
      );
    },
    staleTime: 60_000
  });
