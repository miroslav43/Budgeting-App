'use client';

import {useState} from 'react';
import {useMutation, useQueryClient} from '@tanstack/react-query';
import {useLocale, useTranslations} from 'next-intl';
import {toast} from 'sonner';
import {CheckCircle2, MoreHorizontal, Pencil, Target, Trash2} from 'lucide-react';
import {apiFetch} from '@/lib/api/fetcher';
import {goalKeys} from '@/lib/api/queries/goals';
import {formatCurrency, formatDateShort} from '@/lib/format';
import type {Goal} from '@/types';
import {Card, CardContent} from '@/components/ui/card';
import {Progress} from '@/components/ui/progress';
import {Button} from '@/components/ui/button';
import {Badge} from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';

type Props = {
  goal: Goal;
  onEdit: (g: Goal) => void;
};

function daysUntil(deadline: string | null): number | null {
  if (!deadline) return null;
  const target = new Date(deadline).getTime();
  const now = Date.now();
  return Math.ceil((target - now) / (24 * 60 * 60 * 1000));
}

export function GoalCard({goal, onEdit}: Props) {
  const t = useTranslations('Goals.card');
  const tGoals = useTranslations('Goals');
  const tCommon = useTranslations('Common');
  const tToasts = useTranslations('Toasts');
  const locale = useLocale();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);

  const remove = useMutation({
    mutationFn: () => apiFetch(`/goals/${goal.id}`, {method: 'DELETE'}),
    onSuccess: () => {
      toast.success(tToasts('deleted'));
      qc.invalidateQueries({queryKey: goalKeys.all});
    },
    onError: () => toast.error(tToasts('error')),
    onMutate: () => setBusy(true),
    onSettled: () => setBusy(false)
  });

  const pct = goal.targetAmount > 0
    ? Math.min(goal.currentAmount / goal.targetAmount, 1)
    : 0;
  const days = daysUntil(goal.deadline);
  const completed = goal.achievedAt !== null || pct >= 1;

  return (
    <Card className="border-border/60">
      <CardContent className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 flex-none text-accent" />
              <p className="truncate text-sm font-semibold">{goal.title}</p>
              {completed && (
                <Badge className="gap-1 border-accent/40 bg-accent/15 text-accent">
                  <CheckCircle2 className="h-3 w-3" />
                  {t('completed')}
                </Badge>
              )}
            </div>
            {goal.description && (
              <p className="mt-1 text-xs text-muted-foreground">
                {goal.description}
              </p>
            )}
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
              <DropdownMenuItem onSelect={() => onEdit(goal)} className="gap-2">
                <Pencil className="h-3.5 w-3.5" />
                {tCommon('edit')}
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  if (confirm(tGoals('deleteConfirm'))) remove.mutate();
                }}
                className="gap-2 text-destructive focus:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {tCommon('delete')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="space-y-2">
          <Progress value={pct * 100} className="h-2 [&>div]:bg-accent" />
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono tabular-nums">
              {formatCurrency(goal.currentAmount, goal.currency, locale)}{' '}
              <span className="text-muted-foreground">/</span>{' '}
              {formatCurrency(goal.targetAmount, goal.currency, locale)}
            </span>
            <span className="font-mono tabular-nums text-muted-foreground">
              {Math.round(pct * 100)}%
            </span>
          </div>
        </div>

        {goal.deadline && (
          <p className="text-xs text-muted-foreground">
            {days != null && days >= 0
              ? `${t('daysLeft', {days})} · ${formatDateShort(goal.deadline, locale)}`
              : `${t('overdue')} · ${formatDateShort(goal.deadline, locale)}`}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
