'use client';

import {useEffect, useState} from 'react';
import {useTranslations} from 'next-intl';
import {
  CANONICAL_CATEGORIES,
  getCategoryLabel,
  subcategoriesFor
} from '@/lib/categories';
import {useUpdateCategory} from '@/hooks/use-update-category';
import type {Transaction} from '@/types';
import type {TransactionFilters} from '@/lib/api/queries/transactions';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {Button} from '@/components/ui/button';
import {sanitizeForReactText} from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {Label} from '@/components/ui/label';

// Radix Select cannot use an empty string value, so we use a sentinel for "none".
const NONE = '__none__';

type Props = {
  transaction: Transaction | null;
  open: boolean;
  onOpenChange: (next: boolean) => void;
  filters: TransactionFilters;
};

export function EditCategoryDialog({
  transaction,
  open,
  onOpenChange,
  filters
}: Props) {
  const t = useTranslations('Transactions.editCategory');
  const tCommon = useTranslations('Common');
  const tCat = useTranslations('Categories');
  const update = useUpdateCategory(filters);
  const [category, setCategory] = useState<string>('');
  const [subcategory, setSubcategory] = useState<string>(NONE);

  useEffect(() => {
    if (transaction) {
      setCategory(transaction.category ?? 'Other');
      setSubcategory(transaction.subcategory ?? NONE);
    }
  }, [transaction]);

  const subcategoryOptions = subcategoriesFor(category);

  function onCategoryChange(next: string) {
    setCategory(next);
    // Reset the subcategory if it no longer belongs to the chosen category.
    if (subcategory !== NONE && !subcategoriesFor(next).includes(subcategory)) {
      setSubcategory(NONE);
    }
  }

  async function onSave() {
    if (!transaction) {
      onOpenChange(false);
      return;
    }
    const nextSubcategory = subcategory === NONE ? '' : subcategory;
    const currentSubcategory = transaction.subcategory ?? '';
    const unchanged =
      category === transaction.category &&
      nextSubcategory === currentSubcategory;
    if (unchanged) {
      onOpenChange(false);
      return;
    }
    try {
      await update.mutateAsync({
        id: transaction.id,
        category,
        subcategory: nextSubcategory
      });
      onOpenChange(false);
    } catch {
      /* hook surfaces error */
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription>
            {sanitizeForReactText(transaction?.merchantName ?? transaction?.description)}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="category">{t('body')}</Label>
            <Select value={category} onValueChange={onCategoryChange}>
              <SelectTrigger id="category" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {CANONICAL_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {getCategoryLabel(c, tCat)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="subcategory">{t('subcategory')}</Label>
            <Select value={subcategory} onValueChange={setSubcategory}>
              <SelectTrigger id="subcategory" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectItem value={NONE}>{t('noSubcategory')}</SelectItem>
                {subcategoryOptions.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={update.isPending}
          >
            {tCommon('cancel')}
          </Button>
          <Button onClick={onSave} disabled={update.isPending}>
            {t('save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
