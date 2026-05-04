'use client';

import {useLocale, useTranslations} from 'next-intl';
import {formatCurrency, formatDateShort} from '@/lib/format';
import {getCategoryLabel} from '@/lib/categories';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {Skeleton} from '@/components/ui/skeleton';
import type {Currency, TopExpenseItem} from '@/types';
import {sanitizeForReactText} from '@/lib/utils';

type Props = {
  data?: TopExpenseItem[];
  isLoading?: boolean;
  limit?: number;
  currency?: Currency;
};

export function TopExpensesList({
  data,
  isLoading = false,
  limit = 5,
  currency = 'RON'
}: Props) {
  const t = useTranslations('Dashboard');
  const tCat = useTranslations('Categories');
  const locale = useLocale();

  const items = data ?? [];

  return (
    <Card className="border-border/60">
      <CardHeader>
        <CardTitle className="text-base">{t('topExpenses')}</CardTitle>
        <CardDescription>{limit}</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({length: limit}).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {t('emptyState.body')}
          </p>
        ) : (
          <ul className="divide-y divide-border/60">
            {items.map((tx, idx) => (
              <li
                key={tx.id ?? `${tx.date}-${idx}`}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {sanitizeForReactText(tx.merchantName ?? tx.description) || '—'}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {getCategoryLabel(tx.category ?? 'Other', tCat)} ·{' '}
                    {formatDateShort(tx.date, locale)}
                  </p>
                </div>
                <p className="font-mono text-sm font-semibold tabular-nums text-chart-5">
                  −{formatCurrency(tx.amount, currency, locale)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
