'use client';

import {useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {useTranslations} from 'next-intl';
import {Plus, Wallet} from 'lucide-react';
import {budgetsQuery} from '@/lib/api/queries/budgets';
import {transactionsQuery} from '@/lib/api/queries/transactions';
import {calendarMonthKey} from '@/lib/calendar-month';
import type {Budget} from '@/types';
import {Button} from '@/components/ui/button';
import {Skeleton} from '@/components/ui/skeleton';
import {Label} from '@/components/ui/label';
import {Input} from '@/components/ui/input';
import {BudgetCard} from '@/components/budgets/budget-card';
import {BudgetFormDialog} from '@/components/budgets/budget-form-dialog';

export function BudgetsGrid() {
  const t = useTranslations('Budgets');
  const tEmpty = useTranslations('Budgets.empty');
  const [spendMonth, setSpendMonth] = useState(() => calendarMonthKey());
  const {data, isLoading} = useQuery(budgetsQuery());
  const transactions = useQuery(
    transactionsQuery({month: spendMonth, pageSize: 500})
  );
  const [editing, setEditing] = useState<Budget | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(b: Budget) {
    setEditing(b);
    setDialogOpen(true);
  }

  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-end">
        <div className="flex flex-col gap-1.5 sm:mr-auto">
          <Label htmlFor="budget-spend-month" className="text-xs uppercase tracking-wider text-muted-foreground">
            {t('spendMonth')}
          </Label>
          <Input
            id="budget-spend-month"
            type="month"
            value={spendMonth}
            onChange={(e) => setSpendMonth(e.target.value || calendarMonthKey())}
            className="w-[180px]"
          />
          <p className="text-xs text-muted-foreground">{t('spendMonthHint')}</p>
        </div>
        <Button onClick={openCreate} className="gap-2">
          <Plus className="h-4 w-4" />
          {t('addCTA')}
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({length: 4}).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full" />
          ))}
        </div>
      ) : !data || data.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 bg-card/40 px-8 py-20 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/15 text-accent">
            <Wallet className="h-5 w-5" />
          </span>
          <h3 className="mt-5 text-lg font-semibold">{tEmpty('title')}</h3>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            {tEmpty('body')}
          </p>
          <Button onClick={openCreate} className="mt-6 gap-2">
            <Plus className="h-4 w-4" />
            {tEmpty('cta')}
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((b) => (
            <BudgetCard
              key={b.id}
              budget={b}
              spendMonth={spendMonth}
              transactions={transactions.data?.items ?? []}
              onEdit={openEdit}
            />
          ))}
        </div>
      )}

      <BudgetFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        budget={editing}
      />
    </>
  );
}
