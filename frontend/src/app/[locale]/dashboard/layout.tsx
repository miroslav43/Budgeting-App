import {setRequestLocale} from 'next-intl/server';
import {redirect} from '@/lib/i18n/navigation';
import {createClient} from '@/lib/supabase/server';
import {AppSidebar} from '@/components/dashboard/app-sidebar';
import {SidebarInset, SidebarProvider} from '@/components/ui/sidebar';
import type {ReactNode} from 'react';

type Props = {
  children: ReactNode;
  params: Promise<{locale: string}>;
};

export default async function DashboardLayout({children, params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: {user}
  } = await supabase.auth.getUser();

  if (!user) {
    redirect({href: '/login', locale});
  }

  // After redirect (which is `never`), `user` is non-null.
  const fullName =
    (user!.user_metadata?.full_name as string | undefined) ??
    (user!.user_metadata?.name as string | undefined) ??
    null;

  return (
    <SidebarProvider>
      <AppSidebar user={{email: user!.email ?? '', fullName}} />
      <SidebarInset className="flex min-h-screen flex-col">
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
