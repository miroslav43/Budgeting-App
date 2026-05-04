'use client';

import {useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {useLocale, useTranslations} from 'next-intl';
import {ArrowRight, FileText} from 'lucide-react';
import {statementsQuery} from '@/lib/api/queries/statements';
import {formatDateShort} from '@/lib/format';
import {Link, useRouter} from '@/lib/i18n/navigation';
import {Card, CardContent, CardHeader, CardTitle} from '@/components/ui/card';
import {Button} from '@/components/ui/button';
import {Skeleton} from '@/components/ui/skeleton';
import {PdfDropzone} from '@/components/statements/pdf-dropzone';
import {StatusBadge} from '@/components/statements/status-badge';
import {ProcessingPhaseIndicator} from '@/components/statements/processing-phase-indicator';

export function UploadFlow() {
  const tStatements = useTranslations('Statements');
  const tDialog = useTranslations('Statements.uploadDialog');
  const tEmpty = useTranslations('Statements.empty');
  const locale = useLocale();
  const router = useRouter();
  const [latestId, setLatestId] = useState<string | null>(null);
  const {data, isLoading} = useQuery(statementsQuery());

  const recent = (data ?? []).slice(0, 5);

  function onUploaded(id: string) {
    setLatestId(id);
  }

  return (
    <div className="space-y-6">
      <PdfDropzone onUploaded={onUploaded} />

      {latestId && (
        <Card className="border-accent/40 bg-accent/5">
          <CardContent className="flex items-center justify-between gap-4 p-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-accent/15 text-accent">
                <FileText className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium">{tDialog('successTitle')}</p>
                <p className="text-xs text-muted-foreground">{tDialog('successBody')}</p>
              </div>
            </div>
            <Button
              size="sm"
              onClick={() =>
                router.push({
                  pathname: '/dashboard/statements/[id]',
                  params: {id: latestId}
                })
              }
              className="gap-1"
            >
              {tStatements('view')}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardContent>
        </Card>
      )}

      <Card className="border-border/60">
        <CardHeader>
          <CardTitle className="text-base">{tStatements('title')}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 px-6 pb-6">
              {Array.from({length: 3}).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : recent.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-muted-foreground">
              {tEmpty('body')}
            </p>
          ) : (
            <ul className="divide-y divide-border/60">
              {recent.map((s) => (
                <li key={s.id}>
                  <Link
                    href={{
                      pathname: '/dashboard/statements/[id]',
                      params: {id: s.id}
                    }}
                    className="flex items-center gap-3 px-6 py-3 transition-colors hover:bg-muted/40"
                  >
                    <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-md border border-border/60 bg-muted/40 text-muted-foreground">
                      <FileText className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {s.originalFilename}
                      </p>
                      <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span>{formatDateShort(s.uploadedAt, locale)}</span>
                        {s.status === 'processing' && (
                          <ProcessingPhaseIndicator phase={s.processingPhase} />
                        )}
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
    </div>
  );
}
