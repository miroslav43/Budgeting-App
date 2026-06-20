'use client';

import {useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {useLocale, useTranslations} from 'next-intl';
import {ChevronLeft, ChevronRight, EyeOff, Pencil} from 'lucide-react';
import {transactionsQuery, type TransactionFilters} from '@/lib/api/queries/transactions';
import {formatCurrency, formatDateShort} from '@/lib/format';
import {getCategoryLabel} from '@/lib/categories';
import {useToggleIgnored} from '@/hooks/use-toggle-ignored';
import type {Transaction} from '@/types';
import {Button} from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {Skeleton} from '@/components/ui/skeleton';
import {EditCategoryDialog} from '@/components/transactions/edit-category-dialog';
import {ConfidenceIndicator} from '@/components/transactions/confidence-indicator';
import {cn, sanitizeForReactText} from '@/lib/utils';

type Props = {
  filters: TransactionFilters;
  onPageChange: (page: number) => void;
};

export function TransactionTable({filters, onPageChange}: Props) {
  const t = useTranslations('Transactions.table');
  const tEmpty = useTranslations('Transactions.empty');
  const tCommon = useTranslations('Common');
  const tCat = useTranslations('Categories');
  const tActions = useTranslations('Transactions');
  const locale = useLocale();
  const {data, isLoading} = useQuery(transactionsQuery(filters));
  const toggleIgnored = useToggleIgnored(filters);
  const [editing, setEditing] = useState<Transaction | null>(null);

  const items = data?.items ?? [];
  const totalPages = data
    ? Math.max(1, Math.ceil((data.total ?? 0) / (data.pageSize ?? 25)))
    : 1;
  const page = filters.page ?? 1;

  if (isLoading) {
    return (
      <div className="space-y-2 rounded-xl border border-border/60 bg-card p-4">
        {Array.from({length: 8}).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border/60 bg-card/40 px-6 py-16 text-center">
        <h3 className="text-lg font-semibold">{tEmpty('title')}</h3>
        <p className="mt-2 text-sm text-muted-foreground">{tEmpty('body')}</p>
      </div>
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-border/60 bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[110px]">{t('date')}</TableHead>
              <TableHead>{t('description')}</TableHead>
              <TableHead>{t('category')}</TableHead>
              <TableHead className="hidden md:table-cell w-[80px]">
                {t('confidence')}
              </TableHead>
              <TableHead className="text-right">{t('amount')}</TableHead>
              <TableHead className="w-[80px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((tx) => (
              <TableRow
                key={tx.id}
                className={cn(
                  'cursor-pointer',
                  tx.ignored && 'opacity-50'
                )}
                onClick={() => setEditing(tx)}
              >
                <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                  {formatDateShort(tx.date, locale)}
                </TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <span className="font-medium">
                      {sanitizeForReactText(tx.merchantName ?? tx.description) || '—'}
                    </span>
                    {tx.merchantName && tx.description && (
                      <span className="truncate text-xs text-muted-foreground">
                        {sanitizeForReactText(tx.description)}
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-sm">
                  <div className="flex flex-col">
                    <span>{getCategoryLabel(tx.category ?? 'Other', tCat)}</span>
                    {tx.subcategory && (
                      <span className="text-xs text-muted-foreground">
                        {tx.subcategory}
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <ConfidenceIndicator score={tx.confidenceScore} />
                </TableCell>
                <TableCell
                  className={cn(
                    'text-right font-mono font-medium tabular-nums',
                    tx.type === 'income' ? 'text-accent' : 'text-foreground',
                    tx.ignored && 'line-through'
                  )}
                >
                  {tx.type === 'income' ? '+' : '−'}
                  {formatCurrency(tx.amount, tx.currency, locale)}
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => setEditing(tx)}
                      aria-label={tCommon('edit')}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className={cn(
                        'h-7 w-7',
                        tx.ignored && 'text-accent'
                      )}
                      onClick={() =>
                        toggleIgnored.mutate({id: tx.id, ignored: !tx.ignored})
                      }
                      aria-label={tx.ignored ? tActions('unignore') : tActions('ignore')}
                      title={tx.ignored ? tActions('unignore') : tActions('ignore')}
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {page} / {totalPages} · {data?.total ?? 0}
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
            {tCommon('back')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            {tCommon('continue')}
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <EditCategoryDialog
        transaction={editing}
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        filters={filters}
      />
    </>
  );
}
