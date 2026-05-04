'use client';

import {useState} from 'react';
import {useQuery, useQueryClient, useMutation} from '@tanstack/react-query';
import {useLocale, useTranslations} from 'next-intl';
import {toast} from 'sonner';
import {MoreHorizontal, RefreshCw, Trash2, Eye} from 'lucide-react';
import {apiFetch} from '@/lib/api/fetcher';
import {statementKeys, statementsQuery} from '@/lib/api/queries/statements';
import {formatDateShort} from '@/lib/format';
import {Link} from '@/lib/i18n/navigation';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {StatusBadge} from '@/components/statements/status-badge';
import {ProcessingPhaseIndicator} from '@/components/statements/processing-phase-indicator';

export function StatementsTable() {
  const tTable = useTranslations('Statements.table');
  const tStatements = useTranslations('Statements');
  const tEmpty = useTranslations('Statements.empty');
  const tCommon = useTranslations('Common');
  const tToasts = useTranslations('Toasts');
  const locale = useLocale();
  const qc = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const {data, isLoading} = useQuery(statementsQuery());

  const reprocess = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/statements/${id}/process`, {method: 'POST'}),
    onMutate: (id) => setBusyId(id),
    onSuccess: () => {
      toast.success(tToasts('retry'));
      qc.invalidateQueries({queryKey: statementKeys.all});
    },
    onError: () => toast.error(tToasts('error')),
    onSettled: () => setBusyId(null)
  });

  const remove = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/statements/${id}`, {method: 'DELETE'}),
    onMutate: (id) => setBusyId(id),
    onSuccess: () => {
      toast.success(tToasts('deleted'));
      qc.invalidateQueries({queryKey: statementKeys.all});
      qc.invalidateQueries({queryKey: ['transactions']});
      qc.invalidateQueries({queryKey: ['dashboard']});
    },
    onError: () => toast.error(tToasts('error')),
    onSettled: () => setBusyId(null)
  });

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({length: 5}).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border/60 bg-card/40 px-6 py-16 text-center">
        <h3 className="text-lg font-semibold">{tEmpty('title')}</h3>
        <p className="mt-2 text-sm text-muted-foreground">{tEmpty('body')}</p>
        <Button asChild className="mt-6">
          <Link href="/dashboard/upload">{tEmpty('cta')}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border/60 bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{tTable('filename')}</TableHead>
            <TableHead className="hidden lg:table-cell">{tTable('uploadedAt')}</TableHead>
            <TableHead>{tTable('status')}</TableHead>
            <TableHead className="w-[60px]" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((s) => (
            <TableRow key={s.id}>
              <TableCell>
                <div className="flex flex-col">
                  <Link
                    href={{
                      pathname: '/dashboard/statements/[id]',
                      params: {id: s.id}
                    }}
                    className="font-medium hover:underline"
                  >
                    {s.originalFilename}
                  </Link>
                  {s.bankName && (
                    <span className="text-xs text-muted-foreground">
                      {s.bankName}
                    </span>
                  )}
                  {s.status === 'processing' && (
                    <ProcessingPhaseIndicator phase={s.processingPhase} />
                  )}
                  {s.status === 'failed' && s.errorMessage && (
                    <p className="mt-0.5 text-xs text-destructive">
                      {s.errorMessage}
                    </p>
                  )}
                </div>
              </TableCell>
              <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                {formatDateShort(s.uploadedAt, locale)}
              </TableCell>
              <TableCell>
                <StatusBadge status={s.status} />
              </TableCell>
              <TableCell>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      disabled={busyId === s.id}
                      aria-label={tTable('actions')}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild className="gap-2">
                      <Link
                        href={{
                          pathname: '/dashboard/statements/[id]',
                          params: {id: s.id}
                        }}
                      >
                        <Eye className="h-4 w-4" />
                        {tStatements('view')}
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => reprocess.mutate(s.id)}
                      disabled={s.status === 'processing'}
                      className="gap-2"
                    >
                      <RefreshCw className="h-4 w-4" />
                      {tStatements('retry')}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onSelect={() => {
                        if (confirm(tStatements('deleteConfirm'))) {
                          remove.mutate(s.id);
                        }
                      }}
                      className="gap-2 text-destructive focus:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                      {tCommon('delete')}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
