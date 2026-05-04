import {getTranslations, setRequestLocale} from 'next-intl/server';
import type {Metadata} from 'next';
import {createClient} from '@/lib/supabase/server';
import {TopBar} from '@/components/dashboard/top-bar';
import {UploadFlow} from '@/components/statements/upload-flow';

type Props = {
  params: Promise<{locale: string}>;
};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'Statements'});
  return {title: t('uploadCTA')};
}

export default async function UploadPage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Statements');

  const supabase = await createClient();
  const {
    data: {user}
  } = await supabase.auth.getUser();
  const fullName =
    (user?.user_metadata?.full_name as string | undefined) ?? null;

  return (
    <>
      <TopBar
        title={t('uploadCTA')}
        description={t('subtitle')}
        email={user?.email ?? ''}
        fullName={fullName}
      />
      <div className="flex-1 overflow-y-auto bg-muted/20">
        <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <UploadFlow />
        </div>
      </div>
    </>
  );
}
