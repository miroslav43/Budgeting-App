import {setRequestLocale} from 'next-intl/server';
import {Link} from '@/lib/i18n/navigation';
import {BrandMark} from '@/components/brand-mark';
import {LocaleSwitcher} from '@/components/locale-switcher';
import {ThemeToggle} from '@/components/theme-toggle';
import type {ReactNode} from 'react';

type Props = {
  children: ReactNode;
  params: Promise<{locale: string}>;
};

export default async function AuthLayout({children, params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);

  return (
    <div className="relative flex min-h-screen flex-col bg-background">
      {/* Ambient gradient */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-32 left-1/3 h-[420px] w-[520px] -translate-x-1/2 rounded-full bg-accent/10 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 h-72 w-72 rounded-full bg-chart-2/10 blur-3xl" />
      </div>

      <header className="flex items-center justify-between px-6 py-5">
        <Link href="/" aria-label="Finansaur" className="inline-flex">
          <BrandMark size="md" />
        </Link>
        <div className="flex items-center gap-1">
          <LocaleSwitcher />
          <ThemeToggle />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-border/60 bg-card p-8 shadow-2xl shadow-black/5 dark:shadow-black/30">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
