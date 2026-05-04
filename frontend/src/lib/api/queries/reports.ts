import {queryOptions} from '@tanstack/react-query';
import {apiFetch} from '@/lib/api/fetcher';
import type {MonthlyReport, YearlyReport} from '@/types';

export const reportKeys = {
  all: ['reports'] as const,
  monthly: (month: string) => [...reportKeys.all, 'monthly', month] as const,
  yearly: (year: number) => [...reportKeys.all, 'yearly', year] as const
};

export const monthlyReportQuery = (params: {month: string}) =>
  queryOptions({
    queryKey: reportKeys.monthly(params.month),
    queryFn: () =>
      apiFetch<MonthlyReport>(`/reports/monthly?month=${params.month}`),
    staleTime: 5 * 60_000
  });

export const yearlyReportQuery = (params: {year: number}) =>
  queryOptions({
    queryKey: reportKeys.yearly(params.year),
    queryFn: () =>
      apiFetch<YearlyReport>(`/reports/yearly?year=${params.year}`),
    staleTime: 5 * 60_000
  });
