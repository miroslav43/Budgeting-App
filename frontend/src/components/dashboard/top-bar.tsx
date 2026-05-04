'use client';

import {ReactNode} from 'react';
import {SidebarTrigger} from '@/components/ui/sidebar';
import {Separator} from '@/components/ui/separator';
import {LocaleSwitcher} from '@/components/locale-switcher';
import {ThemeToggle} from '@/components/theme-toggle';
import {UserMenu} from '@/components/dashboard/user-menu';

type Props = {
  title?: string;
  description?: string;
  email: string;
  fullName: string | null;
  actions?: ReactNode;
};

export function TopBar({title, description, email, fullName, actions}: Props) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/40 bg-background/85 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="h-5" />
        <div className="min-w-0 flex-1">
          {title && (
            <h1 className="truncate text-base font-semibold tracking-tight">
              {title}
            </h1>
          )}
          {description && (
            <p className="hidden truncate text-xs text-muted-foreground sm:block">
              {description}
            </p>
          )}
        </div>
        {actions}
        <div className="flex items-center gap-1">
          <LocaleSwitcher />
          <ThemeToggle />
          <UserMenu email={email} fullName={fullName} />
        </div>
      </div>
    </header>
  );
}
