'use client';

import {useLocale, useTranslations} from 'next-intl';
import {formatCurrency} from '@/lib/format';
import {sanitizeForReactText} from '@/lib/utils';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {Skeleton} from '@/components/ui/skeleton';
import type {Currency, MerchantAggregate} from '@/types';

type Props = {
  data?: MerchantAggregate[];
  isLoading?: boolean;
  currency?: Currency;
};

export function TopMerchantsList({
  data,
  isLoading = false,
  currency = 'RON'
}: Props) {
  const t = useTranslations('Statistics');
  const locale = useLocale();

  const rows = data ?? [];

  return (
    <Card className="border-border/60">
      <CardHeader>
        <CardTitle className="text-base">{t('sections.topMerchants')}</CardTitle>
        <CardDescription>{t('sections.topMerchantsSubtitle')}</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({length: 6}).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
            {t('empty')}
          </div>
        ) : (
          <ul className="divide-y divide-border/60">
            {rows.map((row, idx) => (
              <li
                key={row.merchantName}
                className="flex items-center gap-3 py-2.5 text-sm"
              >
                <span className="inline-flex h-6 w-6 flex-none items-center justify-center rounded-md bg-muted text-xs font-medium text-muted-foreground tabular-nums">
                  {idx + 1}
                </span>
                <span className="min-w-0 flex-1 truncate">
                  {sanitizeForReactText(row.merchantName)}
                </span>
                <span className="flex-none text-xs text-muted-foreground tabular-nums">
                  {t('txCount', {count: row.count})}
                </span>
                <span className="flex-none font-mono font-medium tabular-nums">
                  {formatCurrency(row.amount, currency, locale)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
