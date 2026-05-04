'use client';

import {useLocale, useTranslations} from 'next-intl';
import {Bar, BarChart, CartesianGrid, XAxis, YAxis} from 'recharts';
import {formatCurrency, formatMonth} from '@/lib/format';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig
} from '@/components/ui/chart';
import {Skeleton} from '@/components/ui/skeleton';
import type {Currency, MonthlyTrendPoint} from '@/types';

type Props = {
  data?: MonthlyTrendPoint[];
  isLoading?: boolean;
  currency?: Currency;
};

export function IncomeVsExpenseChart({
  data,
  isLoading = false,
  currency = 'RON'
}: Props) {
  const t = useTranslations('Dashboard');
  const locale = useLocale();

  const trend = data ?? [];

  const config: ChartConfig = {
    income: {label: t('totalIncome'), color: 'var(--chart-1)'},
    expenses: {label: t('totalExpenses'), color: 'var(--chart-5)'}
  };

  return (
    <Card className="border-border/60">
      <CardHeader>
        <CardTitle className="text-base">{t('incomeVsExpenses')}</CardTitle>
        <CardDescription>{t('subtitle')}</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-[280px] w-full" />
        ) : trend.length === 0 ? (
          <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
            {t('emptyState.body')}
          </div>
        ) : (
          <ChartContainer config={config} className="aspect-[16/8] max-h-[300px] w-full">
            <BarChart data={trend} margin={{left: 8, right: 12, top: 8, bottom: 8}}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                fontSize={11}
                tickFormatter={(v) => formatMonth(v, locale).split(' ')[0]}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                fontSize={11}
                tickFormatter={(v) =>
                  new Intl.NumberFormat(locale === 'ro' ? 'ro-RO' : 'en-US', {
                    notation: 'compact'
                  }).format(v)
                }
                width={48}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(label) => formatMonth(String(label), locale)}
                    formatter={(value) => (
                      <span className="font-mono tabular-nums">
                        {formatCurrency(Number(value), currency, locale)}
                      </span>
                    )}
                  />
                }
              />
              <Bar
                dataKey="income"
                fill="var(--chart-1)"
                radius={[4, 4, 0, 0]}
                maxBarSize={26}
              />
              <Bar
                dataKey="expenses"
                fill="var(--chart-5)"
                radius={[4, 4, 0, 0]}
                maxBarSize={26}
              />
              <ChartLegend content={<ChartLegendContent />} />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
