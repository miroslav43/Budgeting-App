'use client';

import {useQuery} from '@tanstack/react-query';
import {dashboardChartsQuery, dashboardSummaryQuery, topExpensesQuery} from '@/lib/api/queries/dashboard';
import {transactionsQuery} from '@/lib/api/queries/transactions';
import {budgetsQuery} from '@/lib/api/queries/budgets';
import {statementsQuery} from '@/lib/api/queries/statements';
import {StatsCards} from '@/components/dashboard/stats-cards';
import {SpendingByCategoryChart} from '@/components/dashboard/spending-by-category-chart';
import {MonthlyTrendChart} from '@/components/dashboard/monthly-trend-chart';
import {IncomeVsExpenseChart} from '@/components/dashboard/income-vs-expense-chart';
import {TopExpensesList} from '@/components/dashboard/top-expenses-list';
import {RecentTransactions} from '@/components/dashboard/recent-transactions';
import {ActiveBudgets} from '@/components/dashboard/active-budgets';
import {LatestStatements} from '@/components/dashboard/latest-statements';
import {calendarMonthKey} from '@/lib/calendar-month';

export function DashboardContent({month}: {month?: string}) {
  const monthKey = month ?? calendarMonthKey();
  const summary = useQuery(dashboardSummaryQuery({month}));
  const charts = useQuery(dashboardChartsQuery({month}));
  const top = useQuery(topExpensesQuery({month, limit: 5}));
  const recent = useQuery(
    transactionsQuery({page: 1, pageSize: 7, sort: '-date'})
  );
  const monthTransactions = useQuery(
    transactionsQuery({month: monthKey, pageSize: 500})
  );
  const budgets = useQuery(budgetsQuery());
  const statements = useQuery(statementsQuery());

  return (
    <>
      <StatsCards data={summary.data} isLoading={summary.isLoading} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <SpendingByCategoryChart
            data={charts.data?.byCategory}
            isLoading={charts.isLoading}
          />
        </div>
        <div className="space-y-6 lg:col-span-2">
          <MonthlyTrendChart
            data={charts.data?.monthlyTrend}
            isLoading={charts.isLoading}
          />
          <IncomeVsExpenseChart
            data={charts.data?.monthlyTrend}
            isLoading={charts.isLoading}
          />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <RecentTransactions
          data={recent.data?.items}
          isLoading={recent.isLoading}
        />
        <TopExpensesList
          data={top.data?.items}
          isLoading={top.isLoading}
          limit={5}
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <ActiveBudgets
          data={budgets.data}
          transactions={monthTransactions.data?.items ?? []}
          spendMonth={monthKey}
          isLoading={budgets.isLoading}
        />
        <LatestStatements
          data={statements.data}
          isLoading={statements.isLoading}
        />
      </div>
    </>
  );
}
