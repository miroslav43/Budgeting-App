'use client';

import {useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {useLocale, useTranslations} from 'next-intl';
import {monthlyReportQuery} from '@/lib/api/queries/reports';
import {formatCurrency, formatMonth, formatPercent} from '@/lib/format';
import {getCategoryLabel} from '@/lib/categories';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Skeleton} from '@/components/ui/skeleton';

function defaultMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function ReportsView() {
  const t = useTranslations('Reports');
  const tCat = useTranslations('Categories');
  const locale = useLocale();
  const [month, setMonth] = useState<string>(defaultMonth());
  const {data, isLoading} = useQuery(monthlyReportQuery({month}));

  return (
    <>
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border/60 bg-card p-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="report-month" className="text-xs uppercase tracking-wider text-muted-foreground">
            {t('monthSelector')}
          </Label>
          <Input
            id="report-month"
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="w-[200px]"
          />
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : !data ? (
        <Card className="border-border/60">
          <CardContent className="px-6 py-12 text-center text-sm text-muted-foreground">
            {t('noData')}
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle>{formatMonth(month, locale)}</CardTitle>
              <CardDescription>{t('summary')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    {t('totalIncome')}
                  </p>
                  <p className="mt-1 text-xl font-semibold tabular-nums text-accent">
                    {formatCurrency(data.totalIncome, 'RON', locale)}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    {t('totalExpenses')}
                  </p>
                  <p className="mt-1 text-xl font-semibold tabular-nums text-chart-5">
                    {formatCurrency(data.totalExpenses, 'RON', locale)}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    {t('savedAmount')}
                  </p>
                  <p className="mt-1 text-xl font-semibold tabular-nums">
                    {formatCurrency(data.net, 'RON', locale)}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    {t('savingsRate')}
                  </p>
                  <p className="mt-1 text-xl font-semibold tabular-nums text-chart-2">
                    {formatPercent(data.savingsRate, locale)}
                  </p>
                </div>
              </div>

              {data.narrative && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">{t('narrative')}</h3>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/85">
                    {data.narrative}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {data.byCategory && data.byCategory.length > 0 && (
            <Card className="border-border/60">
              <CardHeader>
                <CardTitle className="text-base">{t('topCategories')}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="divide-y divide-border/60">
                  {data.byCategory.map((c) => (
                    <li
                      key={c.category}
                      className="flex items-center justify-between gap-3 py-2"
                    >
                      <span className="text-sm font-medium">
                        {getCategoryLabel(c.category, tCat)}
                      </span>
                      <span className="font-mono text-sm tabular-nums text-muted-foreground">
                        {formatCurrency(c.amount, 'RON', locale)} ·{' '}
                        {formatPercent(c.percentage, locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {data.recommendations && data.recommendations.length > 0 && (
            <Card className="border-border/60">
              <CardHeader>
                <CardTitle className="text-base">{t('recommendations')}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {data.recommendations.map((r, i) => (
                    <li key={i} className="rounded-lg border border-border/60 bg-muted/20 p-4 text-sm leading-relaxed">
                      {r}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </>
  );
}
