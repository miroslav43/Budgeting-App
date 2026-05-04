import {getTranslations, setRequestLocale} from 'next-intl/server';
import type {Metadata} from 'next';
import {Upload} from 'lucide-react';
import {createClient} from '@/lib/supabase/server';
import {Link} from '@/lib/i18n/navigation';
import {TopBar} from '@/components/dashboard/top-bar';
import {Button} from '@/components/ui/button';
import {StatementsTable} from '@/components/statements/statements-table';

type Props = {
  params: Promise<{locale: string}>;
};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'Statements'});
  return {title: t('title')};
}

export default async function StatementsPage({params}: Props) {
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
        title={t('title')}
        description={t('subtitle')}
        email={user?.email ?? ''}
        fullName={fullName}
        actions={
          <Button asChild size="sm" className="gap-1.5">
            <Link href="/dashboard/upload">
              <Upload className="h-3.5 w-3.5" />
              {t('uploadCTA')}
            </Link>
          </Button>
        }
      />
      <div className="flex-1 overflow-y-auto bg-muted/20">
        <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <StatementsTable />
        </div>
      </div>
    </>
  );
}
