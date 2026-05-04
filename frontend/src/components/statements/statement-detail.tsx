'use client';

import {useQuery} from '@tanstack/react-query';
import {useLocale, useTranslations} from 'next-intl';
import {useStatementStatus} from '@/hooks/use-statement-status';
import {transactionsQuery} from '@/lib/api/queries/transactions';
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
import {ScrollArea} from '@/components/ui/scroll-area';
import {StatusBadge} from '@/components/statements/status-badge';
import {ProcessingPhaseIndicator} from '@/components/statements/processing-phase-indicator';
import {ConfidenceIndicator} from '@/components/transactions/confidence-indicator';
import {cn, sanitizeForReactText} from '@/lib/utils';

export function StatementDetail({id}: {id: string}) {
  const tStatements = useTranslations('Statements');
  const tTable = useTranslations('Statements.table');
  const tCat = useTranslations('Categories');
  const locale = useLocale();
  const {data: statement, isLoading} = useStatementStatus(id);
  const {data: transactionsPage} = useQuery({
    ...transactionsQuery({page: 1, pageSize: 200}),
    enabled: statement?.status === 'processed'
  });

  const transactions = (transactionsPage?.items ?? []).filter(
    (tx) => tx.statementId === id
  );

  if (isLoading || !statement) {
    return (
      <>
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </>
    );
  }

  return (
    <>
      <Card className="border-border/60">
        <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
          <div>
            <CardTitle className="text-lg">{statement.originalFilename}</CardTitle>
            <CardDescription className="mt-1 flex flex-wrap items-center gap-3">
              <span>{formatDateShort(statement.uploadedAt, locale)}</span>
              {statement.bankName && (
                <span className="text-foreground/80">{statement.bankName}</span>
              )}
              {transactions.length > 0 && (
                <span>{transactions.length} {tTable('transactions')}</span>
              )}
            </CardDescription>
          </div>
          <div className="flex flex-col items-end gap-2">
            <StatusBadge status={statement.status} />
            {statement.status === 'processing' && (
              <ProcessingPhaseIndicator phase={statement.processingPhase} />
            )}
          </div>
        </CardHeader>
        {statement.errorMessage && (
          <CardContent>
            <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {statement.errorMessage}
            </div>
          </CardContent>
        )}
      </Card>

      {statement.status === 'processed' && (
        <Card className="border-border/60">
          <CardHeader>
            <CardTitle className="text-base">{tTable('transactions')}</CardTitle>
            <CardDescription>{transactions.length}</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {transactions.length === 0 ? (
              <p className="px-6 py-12 text-center text-sm text-muted-foreground">
                {tStatements('empty.body')}
              </p>
            ) : (
              <ScrollArea className="max-h-[480px]">
                <ul className="divide-y divide-border/60">
                  {transactions.map((tx) => (
                    <li
                      key={tx.id}
                      className="flex items-center gap-3 px-6 py-2.5"
                    >
                      <span className="w-20 font-mono text-xs text-muted-foreground">
                        {formatDateShort(tx.date, locale)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {sanitizeForReactText(tx.merchantName ?? tx.description) || '—'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {getCategoryLabel(tx.category ?? 'Other', tCat)}
                        </p>
                      </div>
                      <ConfidenceIndicator score={tx.confidenceScore} />
                      <p
                        className={cn(
                          'w-32 text-right font-mono text-sm font-medium tabular-nums',
                          tx.type === 'income' ? 'text-accent' : 'text-foreground'
                        )}
                      >
                        {tx.type === 'income' ? '+' : '−'}
                        {formatCurrency(tx.amount, tx.currency, locale)}
                      </p>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      )}
    </>
  );
}
