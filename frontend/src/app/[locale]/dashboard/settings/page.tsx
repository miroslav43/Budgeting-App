import {getTranslations, setRequestLocale} from 'next-intl/server';
import type {Metadata} from 'next';
import {createClient} from '@/lib/supabase/server';
import {TopBar} from '@/components/dashboard/top-bar';
import {SettingsView} from '@/components/dashboard/settings-view';

type Props = {
  params: Promise<{locale: string}>;
};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'Settings'});
  return {title: t('title')};
}

export default async function SettingsPage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Settings');

  const supabase = await createClient();
  const {
    data: {user}
  } = await supabase.auth.getUser();
  const fullName =
    (user?.user_metadata?.full_name as string | undefined) ?? null;

  return (
    <>
      <TopBar
        title={t('title')}
        description={t('subtitle')}
        email={user?.email ?? ''}
        fullName={fullName}
      />
      <div className="flex-1 overflow-y-auto bg-muted/20">
        <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <SettingsView
            email={user?.email ?? ''}
            fullName={fullName}
          />
        </div>
      </div>
    </>
  );
}
