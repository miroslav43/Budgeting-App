'use client';

import {useLocale, useTranslations} from 'next-intl';
import {ArrowRight, FileText} from 'lucide-react';
import {formatDateShort} from '@/lib/format';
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
import {StatusBadge} from '@/components/statements/status-badge';
import type {Statement} from '@/types';

type Props = {
  data?: Statement[];
  isLoading?: boolean;
};

export function LatestStatements({data, isLoading = false}: Props) {
  const t = useTranslations('Dashboard');
  const locale = useLocale();

  const items = (data ?? []).slice(0, 4);

  return (
    <Card className="border-border/60">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle className="text-base">{t('latestStatements')}</CardTitle>
          <CardDescription>{t('subtitle')}</CardDescription>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard/statements" className="gap-1">
            {t('viewAll')}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({length: 3}).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {t('emptyState.body')}
          </p>
        ) : (
          <ul className="divide-y divide-border/60">
            {items.map((s) => (
              <li key={s.id}>
                <Link
                  href={{pathname: '/dashboard/statements/[id]', params: {id: s.id}}}
                  className="flex items-center gap-3 py-3 transition-colors hover:bg-muted/40"
                >
                  <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-md border border-border/60 bg-muted/40 text-muted-foreground">
                    <FileText className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {s.originalFilename}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {formatDateShort(s.uploadedAt, locale)}
                      {s.bankName ? ` · ${s.bankName}` : ''}
                    </p>
                  </div>
                  <StatusBadge status={s.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
