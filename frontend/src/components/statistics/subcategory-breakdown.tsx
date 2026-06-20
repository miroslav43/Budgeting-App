'use client';

import {useLocale, useTranslations} from 'next-intl';
import {formatCurrency, formatPercent} from '@/lib/format';
import {getCategoryLabel} from '@/lib/categories';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {Skeleton} from '@/components/ui/skeleton';
import type {Currency, SubcategoryAggregate} from '@/types';

type Props = {
  data?: SubcategoryAggregate[];
  isLoading?: boolean;
  currency?: Currency;
  limit?: number;
};

export function SubcategoryBreakdown({
  data,
  isLoading = false,
  currency = 'RON',
  limit = 12
}: Props) {
  const t = useTranslations('Statistics');
  const tCat = useTranslations('Categories');
  const locale = useLocale();

  const rows = (data ?? []).slice(0, limit);
  const max = rows.reduce((m, r) => Math.max(m, r.amount), 0);

  return (
    <Card className="border-border/60">
      <CardHeader>
        <CardTitle className="text-base">{t('sections.bySubcategory')}</CardTitle>
        <CardDescription>{t('sections.bySubcategorySubtitle')}</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({length: 6}).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
            {t('empty')}
          </div>
        ) : (
          <ul className="space-y-3">
            {rows.map((row) => (
              <li key={`${row.category}-${row.subcategory}`} className="space-y-1">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate">
                    <span className="font-medium">{row.subcategory}</span>
                    <span className="ml-2 text-xs text-muted-foreground">
                      {getCategoryLabel(row.category, tCat)}
                    </span>
                  </span>
                  <span className="flex-none font-mono tabular-nums">
                    {formatCurrency(row.amount, currency, locale)}
                    <span className="ml-2 text-xs text-muted-foreground">
                      {formatPercent(row.percentage, locale)}
                    </span>
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-chart-1"
                    style={{width: `${max ? (row.amount / max) * 100 : 0}%`}}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
