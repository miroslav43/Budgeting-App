'use client';

import {useState} from 'react';
import {useMutation, useQueryClient} from '@tanstack/react-query';
import {useLocale, useTranslations} from 'next-intl';
import {toast} from 'sonner';
import {AlertTriangle, MoreHorizontal, Pencil, Trash2} from 'lucide-react';
import {apiFetch} from '@/lib/api/fetcher';
import {budgetKeys} from '@/lib/api/queries/budgets';
import {formatCurrency, formatPercent, toFiniteNumber} from '@/lib/format';
import {getCategoryLabel} from '@/lib/categories';
import type {Budget, Transaction} from '@/types';
import {Card, CardContent} from '@/components/ui/card';
import {Progress} from '@/components/ui/progress';
import {Button} from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {cn} from '@/lib/utils';

type Props = {
  budget: Budget;
  /** `YYYY-MM` — calendar month for expense totals */
  spendMonth: string;
  transactions?: Transaction[];
  onEdit: (b: Budget) => void;
};

function sumSpent(budget: Budget, transactions: Transaction[], month: string): number {
  return transactions
    .filter(
      (tx) =>
        tx.category === budget.category &&
        tx.type === 'expense' &&
        !tx.ignored &&
        typeof tx.date === 'string' &&
        tx.date.startsWith(month)
    )
    .reduce((acc, tx) => {
      const a = toFiniteNumber(tx.amount);
      return acc + (a != null ? Math.abs(a) : 0);
    }, 0);
}

export function BudgetCard({budget, spendMonth, transactions = [], onEdit}: Props) {
  const t = useTranslations('Budgets.card');
  const tBudgets = useTranslations('Budgets');
  const tCommon = useTranslations('Common');
  const tToasts = useTranslations('Toasts');
  const tCat = useTranslations('Categories');
  const locale = useLocale();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);

  const remove = useMutation({
    mutationFn: () =>
      apiFetch(`/budgets/${budget.id}`, {method: 'DELETE'}),
    onSuccess: () => {
      toast.success(tToasts('deleted'));
      qc.invalidateQueries({queryKey: budgetKeys.all});
    },
    onError: () => toast.error(tToasts('error')),
    onMutate: () => setBusy(true),
    onSettled: () => setBusy(false)
  });

  const spent = sumSpent(budget, transactions, spendMonth);
  const limit = toFiniteNumber(budget.monthlyLimit) ?? 0;
  const remaining = Math.max(limit - spent, 0);
  const pct = limit > 0 ? spent / limit : 0;
  const overBudget = pct > 1;
  const warn = pct >= 0.8;
  const pctClamped = Math.min(pct * 100, 100);

  return (
    <Card className="border-border/60">
      <CardContent className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">
              {getCategoryLabel(budget.category, tCat)}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {formatCurrency(limit, budget.currency, locale)}
              {' / '}
              {locale === 'ro' ? 'lună' : 'month'}
            </p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                disabled={busy}
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => onEdit(budget)} className="gap-2">
                <Pencil className="h-3.5 w-3.5" />
                {tCommon('edit')}
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  if (confirm(tBudgets('deleteConfirm'))) remove.mutate();
                }}
                className="gap-2 text-destructive focus:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {tCommon('delete')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="space-y-1.5">
          <Progress
            value={pctClamped}
            className={cn(
              'h-2',
              overBudget
                ? '[&>div]:bg-destructive'
                : warn
                  ? '[&>div]:bg-chart-5'
                  : '[&>div]:bg-accent'
            )}
          />
          <div className="flex items-center justify-between text-xs">
            <span
              className={cn(
                'font-mono tabular-nums',
                overBudget
                  ? 'text-destructive'
                  : warn
                    ? 'text-chart-5'
                    : 'text-muted-foreground'
              )}
            >
              {t('spent')} {formatCurrency(spent, budget.currency, locale)} ({formatPercent(pct, locale)})
            </span>
            <span className="font-mono tabular-nums text-muted-foreground">
              {t('remaining')} {formatCurrency(remaining, budget.currency, locale)}
            </span>
          </div>
        </div>

        {warn && (
          <div
            className={cn(
              'flex items-start gap-2 rounded-md border px-2.5 py-1.5 text-xs',
              overBudget
                ? 'border-destructive/40 bg-destructive/5 text-destructive'
                : 'border-chart-5/40 bg-chart-5/5 text-chart-5'
            )}
          >
            <AlertTriangle className="mt-0.5 h-3 w-3 flex-none" />
            <span>
              {overBudget
                ? t('overBudget', {
                    amount: formatCurrency(spent - limit, budget.currency, locale)
                  })
                : t('warning')}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
