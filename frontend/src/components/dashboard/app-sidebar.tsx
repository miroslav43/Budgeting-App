'use client';

import {
  LayoutDashboard,
  Upload,
  FileText,
  Receipt,
  Wallet,
  Target,
  Sparkles,
  ScrollText,
  BarChart3,
  Settings
} from 'lucide-react';
import {useTranslations} from 'next-intl';
import {Link, usePathname} from '@/lib/i18n/navigation';
import {BrandMark} from '@/components/brand-mark';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail
} from '@/components/ui/sidebar';

type UserSummary = {
  email: string;
  fullName: string | null;
};

export function AppSidebar({user}: {user: UserSummary}) {
  const t = useTranslations('Sidebar');
  const pathname = usePathname();

  const primary = [
    {href: '/dashboard', icon: LayoutDashboard, label: t('dashboard')},
    {href: '/dashboard/upload', icon: Upload, label: t('upload')},
    {href: '/dashboard/statements', icon: FileText, label: t('statements')},
    {href: '/dashboard/transactions', icon: Receipt, label: t('transactions')}
  ] as const;

  const planning = [
    {href: '/dashboard/budgets', icon: Wallet, label: t('budgets')},
    {href: '/dashboard/goals', icon: Target, label: t('goals')}
  ] as const;

  const intelligence = [
    {href: '/dashboard/statistics', icon: BarChart3, label: t('statistics')},
    {href: '/dashboard/insights', icon: Sparkles, label: t('insights')},
    {href: '/dashboard/reports', icon: ScrollText, label: t('reports')}
  ] as const;

  function isActive(href: string): boolean {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  }

  function renderItem(item: {
    href: string;
    icon: typeof LayoutDashboard;
    label: string;
  }) {
    return (
      <SidebarMenuItem key={item.href}>
        <SidebarMenuButton asChild isActive={isActive(item.href)} tooltip={item.label}>
          <Link href={item.href}>
            <item.icon className="h-4 w-4" />
            <span>{item.label}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  }

  const initials = (user.fullName ?? user.email)
    .split(/\s|@/)
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link href="/" className="flex items-center px-2 py-1.5">
          <BrandMark size="sm" />
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>{primary.map(renderItem)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>{planning.map(renderItem)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>{intelligence.map(renderItem)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {renderItem({
                href: '/dashboard/settings',
                icon: Settings,
                label: t('settings')
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <div className="flex items-center gap-2.5 rounded-md border border-sidebar-border bg-sidebar-accent/40 px-2 py-2">
          <span className="inline-flex h-7 w-7 flex-none items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
            {initials || '·'}
          </span>
          <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
            <p className="truncate text-xs font-medium text-sidebar-foreground">
              {user.fullName ?? user.email}
            </p>
            <p className="truncate text-[10px] text-sidebar-foreground/60">
              {user.email}
            </p>
          </div>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
