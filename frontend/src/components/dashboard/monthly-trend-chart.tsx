'use client';

import {useLocale, useTranslations} from 'next-intl';
import {CartesianGrid, Line, LineChart, XAxis, YAxis} from 'recharts';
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
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig
} from '@/components/ui/chart';
import {Skeleton} from '@/components/ui/skeleton';
import type {Currency, MonthlyTrendPoint} from '@/types';

const config: ChartConfig = {
  expenses: {label: 'Expenses', color: 'var(--chart-5)'}
};

type Props = {
  data?: MonthlyTrendPoint[];
  isLoading?: boolean;
  currency?: Currency;
};

export function MonthlyTrendChart({
  data,
  isLoading = false,
  currency = 'RON'
}: Props) {
  const t = useTranslations('Dashboard');
  const locale = useLocale();

  const trend = data ?? [];

  return (
    <Card className="border-border/60">
      <CardHeader>
        <CardTitle className="text-base">{t('monthlyTrend')}</CardTitle>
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
            <LineChart data={trend} margin={{left: 8, right: 12, top: 8, bottom: 8}}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tickFormatter={(v) => formatMonth(v, locale).split(' ')[0]}
                fontSize={11}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                fontSize={11}
                tickFormatter={(v) =>
                  new Intl.NumberFormat(locale === 'ro' ? 'ro-RO' : 'en-US', {
                    notation: 'compact',
                    compactDisplay: 'short'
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
              <Line
                type="monotone"
                dataKey="expenses"
                stroke="var(--chart-5)"
                strokeWidth={2.5}
                dot={{r: 3.5, strokeWidth: 0, fill: 'var(--chart-5)'}}
                activeDot={{r: 5, strokeWidth: 0}}
              />
            </LineChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
