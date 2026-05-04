'use client';

import {useEffect} from 'react';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {useMutation, useQueryClient} from '@tanstack/react-query';
import {useTranslations} from 'next-intl';
import {toast} from 'sonner';
import {Loader2} from 'lucide-react';
import {apiFetch} from '@/lib/api/fetcher';
import {goalKeys} from '@/lib/api/queries/goals';
import type {Goal} from '@/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Textarea} from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';

const CURRENCIES = ['RON', 'EUR', 'USD'] as const;

const schema = z.object({
  title: z.string().min(1).max(120),
  description: z.string().max(500).optional().or(z.literal('')),
  targetAmount: z.coerce.number().positive(),
  currentAmount: z.coerce.number().min(0),
  currency: z.enum(CURRENCIES),
  deadline: z.string().optional().or(z.literal(''))
});
type Values = z.infer<typeof schema>;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goal?: Goal | null;
};

export function GoalFormDialog({open, onOpenChange, goal}: Props) {
  const t = useTranslations('Goals.form');
  const tGoals = useTranslations('Goals');
  const tCommon = useTranslations('Common');
  const tToasts = useTranslations('Toasts');
  const qc = useQueryClient();

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      description: '',
      targetAmount: 0,
      currentAmount: 0,
      currency: 'RON',
      deadline: ''
    }
  });

  useEffect(() => {
    if (open) {
      form.reset({
        title: goal?.title ?? '',
        description: goal?.description ?? '',
        targetAmount: goal?.targetAmount ?? 0,
        currentAmount: goal?.currentAmount ?? 0,
        currency: (goal?.currency as 'RON' | 'EUR' | 'USD') ?? 'RON',
        deadline: goal?.deadline ?? ''
      });
    }
  }, [open, goal, form]);

  const save = useMutation({
    mutationFn: async (values: Values) => {
      // Backend expects snake_case keys.
      const payload = {
        title: values.title,
        description: values.description || null,
        target_amount: values.targetAmount,
        current_amount: values.currentAmount,
        currency: values.currency,
        deadline: values.deadline || null
      };
      if (goal) {
        return apiFetch(`/goals/${goal.id}`, {
          method: 'PATCH',
          body: payload
        });
      }
      return apiFetch('/goals', {
        method: 'POST',
        body: payload
      });
    },
    onSuccess: () => {
      toast.success(tToasts('goalCreated'));
      qc.invalidateQueries({queryKey: goalKeys.all});
      onOpenChange(false);
    },
    onError: (err: Error) => toast.error(err.message || tToasts('error'))
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{goal ? tGoals('addCTA') : tGoals('addCTA')}</DialogTitle>
          <DialogDescription>{tGoals('subtitle')}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((v) => save.mutate(v))}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="title"
              render={({field}) => (
                <FormItem>
                  <FormLabel>{t('title')}</FormLabel>
                  <FormControl>
                    <Input placeholder={t('titlePlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({field}) => (
                <FormItem>
                  <FormLabel>{t('description')}</FormLabel>
                  <FormControl>
                    <Textarea rows={2} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-[1fr_120px] gap-3">
              <FormField
                control={form.control}
                name="targetAmount"
                render={({field}) => (
                  <FormItem>
                    <FormLabel>{t('targetAmount')}</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        inputMode="decimal"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="currency"
                render={({field}) => (
                  <FormItem>
                    <FormLabel>{t('currency')}</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {CURRENCIES.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="currentAmount"
              render={({field}) => (
                <FormItem>
                  <FormLabel>{t('currentAmount')}</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="deadline"
              render={({field}) => (
                <FormItem>
                  <FormLabel>{t('deadline')}</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={save.isPending}
              >
                {tCommon('cancel')}
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t('save')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
