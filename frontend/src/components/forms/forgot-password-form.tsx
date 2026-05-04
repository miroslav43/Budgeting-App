'use client';

import {useState} from 'react';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {useTranslations} from 'next-intl';
import {toast} from 'sonner';
import {ArrowLeft, CheckCircle2, Loader2} from 'lucide-react';
import {createClient} from '@/lib/supabase/client';
import {Link} from '@/lib/i18n/navigation';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';

const schema = z.object({email: z.string().email()});
type Values = z.infer<typeof schema>;

export function ForgotPasswordForm() {
  const t = useTranslations('ForgotPassword');
  const tSent = useTranslations('ForgotPassword.sent');
  const tErr = useTranslations('Errors');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {email: ''}
  });

  async function onSubmit(values: Values) {
    setSubmitting(true);
    const supabase = createClient();
    const {error} = await supabase.auth.resetPasswordForEmail(values.email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`
    });
    setSubmitting(false);
    if (error) {
      toast.error(error.message || tErr('generic'));
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <div className="space-y-5 text-center">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-accent/15 text-accent">
          <CheckCircle2 className="h-6 w-6" />
        </span>
        <h1 className="text-2xl font-semibold tracking-tight">{tSent('title')}</h1>
        <p className="text-sm text-muted-foreground">{tSent('body')}</p>
        <Button variant="outline" asChild className="w-full">
          <Link href="/login">{t('backToLogin')}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">{t('title')}</h1>
        <p className="text-sm text-muted-foreground">{t('body')}</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="email"
            render={({field}) => (
              <FormItem>
                <FormLabel>{t('email')}</FormLabel>
                <FormControl>
                  <Input type="email" autoComplete="email" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" disabled={submitting} className="w-full">
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {submitting ? t('submitting') : t('submit')}
          </Button>
        </form>
      </Form>

      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {t('backToLogin')}
      </Link>
    </div>
  );
}
