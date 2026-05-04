'use client';

import {useTransition} from 'react';
import {useParams} from 'next/navigation';
import {useLocale} from 'next-intl';
import {Languages} from 'lucide-react';
import {usePathname, useRouter} from '@/lib/i18n/navigation';
import {routing, type Locale} from '@/lib/i18n/routing';
import {Button} from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';

export function LocaleSwitcher() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const locale = useLocale();
  const [isPending, startTransition] = useTransition();

  function onSelect(next: Locale) {
    if (next === locale) return;
    startTransition(() => {
      // @ts-expect-error params shape varies per route
      router.replace({pathname, params}, {locale: next});
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="gap-2"
          disabled={isPending}
          aria-label="Language"
        >
          <Languages className="h-4 w-4" />
          <span className="hidden text-xs font-medium uppercase tracking-wider sm:inline">
            {locale}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[8rem]">
        {routing.locales.map((l) => (
          <DropdownMenuItem
            key={l}
            onSelect={() => onSelect(l)}
            className="flex items-center justify-between gap-3"
          >
            <span>{l === 'ro' ? 'Română' : 'English'}</span>
            <span className="text-xs uppercase text-muted-foreground">{l}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
