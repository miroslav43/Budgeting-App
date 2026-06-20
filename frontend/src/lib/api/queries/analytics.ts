import {queryOptions} from '@tanstack/react-query';
import {apiFetch} from '@/lib/api/fetcher';
import type {AnalyticsOverview} from '@/types';

export type AnalyticsParams = {
  period?: string; // "3m" | "6m" | "12m"
  start?: string; // ISO date (custom range)
  end?: string; // ISO date (custom range)
  top?: number;
};

export const analyticsKeys = {
  all: ['analytics'] as const,
  overview: (params: AnalyticsParams) =>
    [...analyticsKeys.all, 'overview', params] as const
};

function buildQueryString(params: AnalyticsParams): string {
  const qs = new URLSearchParams();
  if (params.start || params.end) {
    if (params.start) qs.set('start', params.start);
    if (params.end) qs.set('end', params.end);
  } else if (params.period) {
    qs.set('period', params.period);
  }
  if (params.top) qs.set('top', String(params.top));
  const tail = qs.toString();
  return tail ? `?${tail}` : '';
}

export const analyticsOverviewQuery = (params: AnalyticsParams = {}) =>
  queryOptions({
    queryKey: analyticsKeys.overview(params),
    queryFn: () =>
      apiFetch<AnalyticsOverview>(`/analytics/overview${buildQueryString(params)}`),
    staleTime: 60_000
  });
