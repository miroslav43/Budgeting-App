'use client';

import {useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {useTranslations} from 'next-intl';
import {Plus, Target} from 'lucide-react';
import {goalsQuery} from '@/lib/api/queries/goals';
import type {Goal} from '@/types';
import {Button} from '@/components/ui/button';
import {Skeleton} from '@/components/ui/skeleton';
import {GoalCard} from '@/components/goals/goal-card';
import {GoalFormDialog} from '@/components/goals/goal-form-dialog';

export function GoalsGrid() {
  const t = useTranslations('Goals');
  const tEmpty = useTranslations('Goals.empty');
  const {data, isLoading} = useQuery(goalsQuery());
  const [editing, setEditing] = useState<Goal | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }
  function openEdit(g: Goal) {
    setEditing(g);
    setDialogOpen(true);
  }

  return (
    <>
      <div className="flex items-center justify-end">
        <Button onClick={openCreate} className="gap-2">
          <Plus className="h-4 w-4" />
          {t('addCTA')}
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({length: 3}).map((_, i) => (
            <Skeleton key={i} className="h-48 w-full" />
          ))}
        </div>
      ) : !data || data.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 bg-card/40 px-8 py-20 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/15 text-accent">
            <Target className="h-5 w-5" />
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
          {data.map((g) => (
            <GoalCard key={g.id} goal={g} onEdit={openEdit} />
          ))}
        </div>
      )}

      <GoalFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        goal={editing}
      />
    </>
  );
}
