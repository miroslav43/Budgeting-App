'use client';

import {useState} from 'react';
import {useTranslations} from 'next-intl';
import {Menu, X} from 'lucide-react';
import {Link} from '@/lib/i18n/navigation';
import {BrandMark} from '@/components/brand-mark';
import {Button} from '@/components/ui/button';
import {LocaleSwitcher} from '@/components/locale-switcher';
import {ThemeToggle} from '@/components/theme-toggle';
import {cn} from '@/lib/utils';

export function MarketingHeader() {
  const t = useTranslations('Marketing.Nav');
  const [open, setOpen] = useState(false);

  const links = [
    {href: '/features', label: t('features')},
    {href: '/pricing', label: t('pricing')},
    {href: '/about', label: t('about')},
    {href: '/contact', label: t('contact')}
  ] as const;

  return (
    <header className="sticky top-0 z-40 border-b border-border/40 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center" aria-label="Finansaur">
          <BrandMark size="md" />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <div className="hidden md:flex md:items-center md:gap-1.5">
            <LocaleSwitcher />
            <ThemeToggle />
            <div className="ml-2 flex items-center gap-2">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">{t('signIn')}</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/signup">{t('signUp')}</Link>
              </Button>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label="Menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      <div
        className={cn(
          'border-t border-border/40 bg-background md:hidden',
          open ? 'block' : 'hidden'
        )}
      >
        <div className="mx-auto max-w-7xl px-4 py-4">
          <div className="flex flex-col gap-1">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {l.label}
              </Link>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2">
            <LocaleSwitcher />
            <ThemeToggle />
            <div className="ml-auto flex items-center gap-2">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">{t('signIn')}</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/signup">{t('signUp')}</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
