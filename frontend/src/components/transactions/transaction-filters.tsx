'use client';

import {useTranslations} from 'next-intl';
import {Search, X} from 'lucide-react';
import {CANONICAL_CATEGORIES, getCategoryLabel} from '@/lib/categories';
import type {TransactionFilters as Filters} from '@/lib/api/queries/transactions';
import {calendarMonthKey} from '@/lib/calendar-month';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Button} from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';

type Props = {
  filters: Filters;
  onChange: (next: Filters) => void;
};

const ALL = '__all__';

export function TransactionFiltersBar({filters, onChange}: Props) {
  const t = useTranslations('Transactions.filters');
  const tType = useTranslations('Transactions.type');
  const tCat = useTranslations('Categories');
  const month = filters.month ?? calendarMonthKey();

  function update<K extends keyof Filters>(key: K, value: Filters[K]) {
    onChange({...filters, [key]: value, page: 1});
  }

  function clear() {
    onChange({
      page: 1,
      pageSize: filters.pageSize,
      sort: filters.sort,
      month: calendarMonthKey()
    });
  }

  const hasFilters = Boolean(
    filters.category ||
      filters.type ||
      filters.q ||
      (filters.month != null && filters.month !== calendarMonthKey())
  );

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border/60 bg-card p-4">
      <div className="flex min-w-[220px] flex-1 flex-col gap-1.5">
        <Label htmlFor="search" className="text-xs uppercase tracking-wider text-muted-foreground">
          {t('search')}
        </Label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="search"
            placeholder={t('search')}
            value={filters.q ?? ''}
            onChange={(e) => update('q', e.target.value || undefined)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="month" className="text-xs uppercase tracking-wider text-muted-foreground">
          {t('month')}
        </Label>
        <Input
          id="month"
          type="month"
          value={month}
          onChange={(e) => update('month', e.target.value || undefined)}
          className="w-[180px]"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs uppercase tracking-wider text-muted-foreground">
          {t('category')}
        </Label>
        <Select
          value={filters.category ?? ALL}
          onValueChange={(v) => update('category', v === ALL ? undefined : v)}
        >
          <SelectTrigger className="w-[200px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('all')}</SelectItem>
            {CANONICAL_CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {getCategoryLabel(c, tCat)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs uppercase tracking-wider text-muted-foreground">
          {t('type')}
        </Label>
        <Select
          value={filters.type ?? ALL}
          onValueChange={(v) =>
            update('type', v === ALL ? undefined : (v as 'income' | 'expense'))
          }
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('all')}</SelectItem>
            <SelectItem value="expense">{tType('expense')}</SelectItem>
            <SelectItem value="income">{tType('income')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={clear} className="gap-1.5">
          <X className="h-3.5 w-3.5" />
          {t('clear')}
        </Button>
      )}
    </div>
  );
}
