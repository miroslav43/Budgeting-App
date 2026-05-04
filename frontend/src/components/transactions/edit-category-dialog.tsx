'use client';

import {useEffect, useState} from 'react';
import {useTranslations} from 'next-intl';
import {CANONICAL_CATEGORIES, getCategoryLabel} from '@/lib/categories';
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

  useEffect(() => {
    if (transaction) setCategory(transaction.category ?? 'Other');
  }, [transaction]);

  async function onSave() {
    if (!transaction || !category || category === transaction.category) {
      onOpenChange(false);
      return;
    }
    try {
      await update.mutateAsync({id: transaction.id, category});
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
        <div className="grid gap-2 py-2">
          <Label htmlFor="category">{t('body')}</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger id="category">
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
