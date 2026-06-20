'use client';

import {useMemo, useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {
  analyticsOverviewQuery,
  type AnalyticsParams
} from '@/lib/api/queries/analytics';
import {
  PeriodSelector,
  type PeriodValue
} from '@/components/dashboard/period-selector';
import {IncomeVsExpenseChart} from '@/components/dashboard/income-vs-expense-chart';
import {SpendingByCategoryChart} from '@/components/dashboard/spending-by-category-chart';
import {StatisticsStatCards} from '@/components/statistics/statistics-stat-cards';
import {SubcategoryBreakdown} from '@/components/statistics/subcategory-breakdown';
import {TopMerchantsList} from '@/components/statistics/top-merchants-list';
import {RecategorizeButton} from '@/components/statistics/recategorize-button';

function toParams(value: PeriodValue): AnalyticsParams {
  if (value.start || value.end) {
    return {start: value.start, end: value.end, top: 10};
  }
  return {period: value.period ?? '6m', top: 10};
}

export function StatisticsContent() {
  const [period, setPeriod] = useState<PeriodValue>({period: '6m'});
  const params = useMemo(() => toParams(period), [period]);
  const {data, isLoading} = useQuery(analyticsOverviewQuery(params));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PeriodSelector value={period} onChange={setPeriod} />
        <RecategorizeButton />
      </div>

      <StatisticsStatCards data={data} isLoading={isLoading} />

      <div className="grid gap-6 lg:grid-cols-2">
        <IncomeVsExpenseChart data={data?.monthlyTrend} isLoading={isLoading} />
        <SpendingByCategoryChart
          data={data?.expenseByCategory}
          isLoading={isLoading}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SubcategoryBreakdown
          data={data?.expenseBySubcategory}
          isLoading={isLoading}
        />
        <TopMerchantsList data={data?.topMerchants} isLoading={isLoading} />
      </div>
    </div>
  );
}
