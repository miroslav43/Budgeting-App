import {getTranslations, setRequestLocale} from 'next-intl/server';
import {ArrowLeft} from 'lucide-react';
import {createClient} from '@/lib/supabase/server';
import {Link} from '@/lib/i18n/navigation';
import {TopBar} from '@/components/dashboard/top-bar';
import {Button} from '@/components/ui/button';
import {StatementDetail} from '@/components/statements/statement-detail';

type Props = {
  params: Promise<{locale: string; id: string}>;
};

export default async function StatementDetailPage({params}: Props) {
  const {locale, id} = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Statements');
  const tCommon = await getTranslations('Common');

  const supabase = await createClient();
  const {
    data: {user}
  } = await supabase.auth.getUser();
  const fullName =
    (user?.user_metadata?.full_name as string | undefined) ?? null;

  return (
    <>
      <TopBar
        title={t('view')}
        email={user?.email ?? ''}
        fullName={fullName}
        actions={
          <Button asChild variant="ghost" size="sm" className="gap-1.5">
            <Link href="/dashboard/statements">
              <ArrowLeft className="h-3.5 w-3.5" />
              {tCommon('back')}
            </Link>
          </Button>
        }
      />
      <div className="flex-1 overflow-y-auto bg-muted/20">
        <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <StatementDetail id={id} />
        </div>
      </div>
    </>
  );
}
