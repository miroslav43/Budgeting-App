'use client';

import {useState} from 'react';
import type {TransactionFilters} from '@/lib/api/queries/transactions';
import {calendarMonthKey} from '@/lib/calendar-month';
import {TransactionFiltersBar} from '@/components/transactions/transaction-filters';
import {TransactionTable} from '@/components/transactions/transaction-table';

const DEFAULT_PAGE_SIZE = 25;

export function TransactionsView() {
  const [filters, setFilters] = useState<TransactionFilters>({
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
    sort: '-date',
    month: calendarMonthKey()
  });

  return (
    <>
      <TransactionFiltersBar filters={filters} onChange={setFilters} />
      <TransactionTable
        filters={filters}
        onPageChange={(page) => setFilters((f) => ({...f, page}))}
      />
    </>
  );
}
