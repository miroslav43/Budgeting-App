'use client';

import {useLocale, useTranslations} from 'next-intl';
import {ArrowRight} from 'lucide-react';
import {formatCurrency, formatDateShort} from '@/lib/format';
import {getCategoryLabel} from '@/lib/categories';
import {Link} from '@/lib/i18n/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {Button} from '@/components/ui/button';
import {Skeleton} from '@/components/ui/skeleton';
import {cn, sanitizeForReactText} from '@/lib/utils';
import type {Transaction} from '@/types';

type Props = {
  data?: Transaction[];
  isLoading?: boolean;
};

export function RecentTransactions({data, isLoading = false}: Props) {
  const t = useTranslations('Dashboard');
  const tCat = useTranslations('Categories');
  const locale = useLocale();

  const items = data ?? [];

  return (
    <Card className="border-border/60">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle className="text-base">{t('recentTransactions')}</CardTitle>
          <CardDescription>{t('subtitle')}</CardDescription>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard/transactions" className="gap-1">
            {t('viewAll')}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? (
          <div className="space-y-2 px-6 pb-6">
            {Array.from({length: 5}).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            {t('emptyState.body')}
          </p>
        ) : (
          <ul className="divide-y divide-border/60">
            {items.map((tx) => (
              <li
                key={tx.id}
                className="flex items-center justify-between gap-3 px-6 py-3"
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
                <p
                  className={cn(
                    'font-mono text-sm font-semibold tabular-nums',
                    tx.type === 'income' ? 'text-accent' : 'text-chart-5'
                  )}
                >
                  {tx.type === 'income' ? '+' : '−'}
                  {formatCurrency(tx.amount, tx.currency, locale)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
