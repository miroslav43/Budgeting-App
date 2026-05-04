import {getTranslations, setRequestLocale} from 'next-intl/server';
import type {Metadata} from 'next';
import {createClient} from '@/lib/supabase/server';
import {TopBar} from '@/components/dashboard/top-bar';
import {DashboardContent} from '@/components/dashboard/dashboard-content';
import {EmptyDashboard} from '@/components/dashboard/empty-dashboard';

type Props = {
  params: Promise<{locale: string}>;
};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'Dashboard'});
  return {title: t('title')};
}

export default async function DashboardPage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Dashboard');

  const supabase = await createClient();
  const {
    data: {user}
  } = await supabase.auth.getUser();

  const fullName =
    (user?.user_metadata?.full_name as string | undefined) ??
    (user?.user_metadata?.name as string | undefined) ??
    null;

  const {count: txCount} = await supabase
    .from('transactions')
    .select('id', {count: 'exact', head: true});

  const hasData = (txCount ?? 0) > 0;

  return (
    <>
      <TopBar
        title={t('title')}
        description={fullName ? t('welcome', {name: fullName}) : t('welcomeNoName')}
        email={user?.email ?? ''}
        fullName={fullName}
      />
      <div className="flex-1 overflow-y-auto bg-muted/20">
        <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          {!hasData ? <EmptyDashboard /> : <DashboardContent />}
        </div>
      </div>
    </>
  );
}
