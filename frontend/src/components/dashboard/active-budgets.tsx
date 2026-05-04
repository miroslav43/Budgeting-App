'use client';

import {useLocale, useTranslations} from 'next-intl';
import {AlertTriangle, ArrowRight} from 'lucide-react';
import {formatCurrency, formatPercent} from '@/lib/format';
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
import {Progress} from '@/components/ui/progress';
import {Skeleton} from '@/components/ui/skeleton';
import {cn} from '@/lib/utils';
import type {Budget, Transaction} from '@/types';

type Props = {
  data?: Budget[];
  transactions?: Transaction[];
  isLoading?: boolean;
};

function currentMonthKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function sumSpent(category: string, transactions: Transaction[]): number {
  const month = currentMonthKey();
  return transactions
    .filter(
      (tx) =>
        tx.category === category &&
        tx.type === 'expense' &&
        typeof tx.date === 'string' &&
        tx.date.startsWith(month)
    )
    .reduce((acc, tx) => acc + Math.abs(tx.amount), 0);
}

export function ActiveBudgets({data, transactions = [], isLoading = false}: Props) {
  const t = useTranslations('Dashboard');
  const tBudgets = useTranslations('Budgets.card');
  const tCat = useTranslations('Categories');
  const locale = useLocale();

  const items = (data ?? []).slice(0, 4);

  return (
    <Card className="border-border/60">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle className="text-base">{t('activeBudgets')}</CardTitle>
          <CardDescription>{t('subtitle')}</CardDescription>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard/budgets" className="gap-1">
            {t('viewAll')}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({length: 3}).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {t('emptyState.body')}
          </p>
        ) : (
          <ul className="space-y-4">
            {items.map((b) => {
              const spent = sumSpent(b.category, transactions);
              const pct = b.monthlyLimit > 0
                ? Math.min(spent / b.monthlyLimit, 1.5)
                : 0;
              const warn = pct >= 0.8;
              return (
                <li key={b.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-sm font-medium">
                      {getCategoryLabel(b.category, tCat)}
                    </p>
                    <p
                      className={cn(
                        'font-mono text-xs tabular-nums',
                        warn ? 'text-chart-5' : 'text-muted-foreground'
                      )}
                    >
                      {formatCurrency(spent, b.currency, locale)} /{' '}
                      {formatCurrency(b.monthlyLimit, b.currency, locale)}
                    </p>
                  </div>
                  <Progress
                    value={Math.min(pct * 100, 100)}
                    className={cn(
                      'h-1.5',
                      warn && '[&>div]:bg-chart-5'
                    )}
                  />
                  {warn && (
                    <p className="flex items-center gap-1.5 text-xs text-chart-5">
                      <AlertTriangle className="h-3 w-3" />
                      {tBudgets('warning')} ({formatPercent(pct, locale)})
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
