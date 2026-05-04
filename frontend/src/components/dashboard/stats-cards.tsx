'use client';

import {useLocale, useTranslations} from 'next-intl';
import {ArrowDownRight, ArrowUpRight, PiggyBank, Scale} from 'lucide-react';
import {formatCurrency, formatPercent} from '@/lib/format';
import {Card, CardContent} from '@/components/ui/card';
import {Skeleton} from '@/components/ui/skeleton';
import {cn} from '@/lib/utils';
import type {Currency, DashboardSummary} from '@/types';

type Props = {
  data?: DashboardSummary;
  isLoading?: boolean;
  currency?: Currency;
};

export function StatsCards({data, isLoading = false, currency = 'RON'}: Props) {
  const locale = useLocale();
  const t = useTranslations('Dashboard');

  const items = [
    {
      key: 'income',
      label: t('totalIncome'),
      value: data ? formatCurrency(data.totalIncome, currency, locale) : '—',
      icon: ArrowUpRight,
      tone: 'text-accent',
      bg: 'bg-accent/10'
    },
    {
      key: 'expenses',
      label: t('totalExpenses'),
      value: data ? formatCurrency(data.totalExpenses, currency, locale) : '—',
      icon: ArrowDownRight,
      tone: 'text-chart-5',
      bg: 'bg-chart-5/10'
    },
    {
      key: 'net',
      label: t('netBalance'),
      value: data ? formatCurrency(data.net, currency, locale) : '—',
      icon: Scale,
      tone: data && data.net >= 0 ? 'text-accent' : 'text-chart-5',
      bg: data && data.net >= 0 ? 'bg-accent/10' : 'bg-chart-5/10'
    },
    {
      key: 'savings',
      label: t('savingsRate'),
      value: data ? formatPercent(data.savingsRate, locale) : '—',
      icon: PiggyBank,
      tone: 'text-chart-2',
      bg: 'bg-chart-2/10'
    }
  ] as const;

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((item) => (
        <Card key={item.key} className="border-border/60">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {item.label}
                </p>
                {isLoading ? (
                  <Skeleton className="h-8 w-28" />
                ) : (
                  <p
                    className={cn(
                      'text-2xl font-semibold tracking-tight tabular-nums',
                      item.tone
                    )}
                  >
                    {item.value}
                  </p>
                )}
              </div>
              <span className={cn('rounded-lg p-2', item.bg)}>
                <item.icon className={cn('h-4 w-4', item.tone)} />
              </span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
