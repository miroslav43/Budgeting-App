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
import {budgetKeys} from '@/lib/api/queries/budgets';
import {CANONICAL_CATEGORIES, getCategoryLabel} from '@/lib/categories';
import type {Budget} from '@/types';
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
  category: z.string().min(1),
  monthlyLimit: z.coerce.number().positive(),
  currency: z.enum(CURRENCIES)
});
type Values = z.infer<typeof schema>;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  budget?: Budget | null;
};

export function BudgetFormDialog({open, onOpenChange, budget}: Props) {
  const t = useTranslations('Budgets.form');
  const tBudgets = useTranslations('Budgets');
  const tCommon = useTranslations('Common');
  const tToasts = useTranslations('Toasts');
  const tCat = useTranslations('Categories');
  const qc = useQueryClient();

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      category: '',
      monthlyLimit: 0,
      currency: 'RON'
    }
  });

  useEffect(() => {
    if (open) {
      form.reset({
        category: budget?.category ?? '',
        monthlyLimit: budget?.monthlyLimit ?? 0,
        currency: (budget?.currency as 'RON' | 'EUR' | 'USD') ?? 'RON'
      });
    }
  }, [open, budget, form]);

  const save = useMutation({
    mutationFn: async (values: Values) => {
      // Backend expects snake_case payload.
      const payload = {
        category: values.category,
        monthly_limit: values.monthlyLimit,
        currency: values.currency
      };
      if (budget) {
        return apiFetch(`/budgets/${budget.id}`, {
          method: 'PATCH',
          body: payload
        });
      }
      return apiFetch('/budgets', {
        method: 'POST',
        body: payload
      });
    },
    onSuccess: () => {
      toast.success(tToasts('budgetCreated'));
      qc.invalidateQueries({queryKey: budgetKeys.all});
      onOpenChange(false);
    },
    onError: (err: Error) => toast.error(err.message || tToasts('error'))
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{budget ? t('editTitle') : t('title')}</DialogTitle>
          <DialogDescription>{tBudgets('subtitle')}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((v) => save.mutate(v))}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="category"
              render={({field}) => (
                <FormItem>
                  <FormLabel>{t('category')}</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                    disabled={Boolean(budget)}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t('categoryPlaceholder')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="max-h-72">
                      {CANONICAL_CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {getCategoryLabel(c, tCat)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-[1fr_120px] gap-3">
              <FormField
                control={form.control}
                name="monthlyLimit"
                render={({field}) => (
                  <FormItem>
                    <FormLabel>{t('monthlyLimit')}</FormLabel>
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
