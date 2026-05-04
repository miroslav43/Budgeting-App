'use client';

import {useMemo} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {Cell, Pie, PieChart} from 'recharts';
import {formatCurrency} from '@/lib/format';
import {getCategoryLabel} from '@/lib/categories';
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
import type {CategoryAggregate, Currency} from '@/types';

const PALETTE = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)'
];

type Props = {
  data?: CategoryAggregate[];
  isLoading?: boolean;
  currency?: Currency;
};

export function SpendingByCategoryChart({
  data,
  isLoading = false,
  currency = 'RON'
}: Props) {
  const t = useTranslations('Dashboard');
  const tCat = useTranslations('Categories');
  const locale = useLocale();

  const rows = data ?? [];

  const chartData = useMemo(
    () =>
      rows.map((row, idx) => ({
        category: row.category,
        label: getCategoryLabel(row.category, tCat),
        value: row.amount,
        fill: PALETTE[idx % PALETTE.length]
      })),
    [rows, tCat]
  );

  const config: ChartConfig = useMemo(() => {
    const c: ChartConfig = {value: {label: ''}};
    chartData.forEach((row, idx) => {
      c[row.category] = {
        label: row.label,
        color: PALETTE[idx % PALETTE.length]
      };
    });
    return c;
  }, [chartData]);

  return (
    <Card className="border-border/60">
      <CardHeader>
        <CardTitle className="text-base">{t('spendingByCategory')}</CardTitle>
        <CardDescription>{t('subtitle')}</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-[280px] w-full" />
        ) : chartData.length === 0 ? (
          <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
            {t('emptyState.body')}
          </div>
        ) : (
          <ChartContainer config={config} className="mx-auto aspect-square max-h-[300px]">
            <PieChart>
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    nameKey="category"
                    formatter={(value, _name, item) => (
                      <span className="flex items-center gap-2 text-foreground">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full"
                          style={{background: item.payload.fill}}
                        />
                        <span className="flex-1">{item.payload.label}</span>
                        <span className="font-mono font-medium tabular-nums">
                          {formatCurrency(Number(value), currency, locale)}
                        </span>
                      </span>
                    )}
                  />
                }
              />
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="category"
                innerRadius={62}
                outerRadius={104}
                strokeWidth={2}
                paddingAngle={2}
              >
                {chartData.map((entry) => (
                  <Cell key={entry.category} fill={entry.fill} />
                ))}
              </Pie>
              <ChartLegend
                content={<ChartLegendContent nameKey="category" />}
                className="-translate-y-1 flex-wrap gap-2"
              />
            </PieChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
