'use client';

import {useState} from 'react';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {useTranslations} from 'next-intl';
import {toast} from 'sonner';
import {CheckCircle2, Loader2} from 'lucide-react';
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

const schema = z.object({
  fullName: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8)
});
type Values = z.infer<typeof schema>;

export function SignupForm() {
  const t = useTranslations('Signup');
  const tErr = useTranslations('Signup.errors');
  const tSuccess = useTranslations('Signup.success');
  const [submitting, setSubmitting] = useState(false);
  const [emailSent, setEmailSent] = useState<string | null>(null);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {fullName: '', email: '', password: ''}
  });

  async function onSubmit(values: Values) {
    setSubmitting(true);
    const supabase = createClient();
    const {error} = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: {full_name: values.fullName}
      }
    });
    setSubmitting(false);
    if (error) {
      const code = error.message.toLowerCase();
      if (code.includes('email')) toast.error(tErr('emailTaken'));
      else if (code.includes('password')) toast.error(tErr('weakPassword'));
      else toast.error(error.message);
      return;
    }
    setEmailSent(values.email);
  }

  if (emailSent) {
    return (
      <div className="space-y-5 text-center">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-accent/15 text-accent">
          <CheckCircle2 className="h-6 w-6" />
        </span>
        <h1 className="text-2xl font-semibold tracking-tight">
          {tSuccess('title')}
        </h1>
        <p className="text-sm text-muted-foreground">{tSuccess('body')}</p>
        <p className="text-sm font-medium">{emailSent}</p>
        <Button variant="outline" asChild className="w-full">
          <Link href="/login">{t('loginCTA')}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">{t('title')}</h1>
        <p className="text-sm text-muted-foreground">{t('subtitle')}</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="fullName"
            render={({field}) => (
              <FormItem>
                <FormLabel>{t('fullName')}</FormLabel>
                <FormControl>
                  <Input autoComplete="name" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({field}) => (
              <FormItem>
                <FormLabel>{t('email')}</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({field}) => (
              <FormItem>
                <FormLabel>{t('password')}</FormLabel>
                <FormControl>
                  <Input
                    type="password"
                    autoComplete="new-password"
                    {...field}
                  />
                </FormControl>
                <p className="text-xs text-muted-foreground">{t('passwordHint')}</p>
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

      <p className="text-center text-sm text-muted-foreground">
        {t('haveAccount')}{' '}
        <Link href="/login" className="font-medium text-foreground hover:underline">
          {t('loginCTA')}
        </Link>
      </p>
    </div>
  );
}
