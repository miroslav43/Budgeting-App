'use client';

import {useState} from 'react';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {useTranslations} from 'next-intl';
import {toast} from 'sonner';
import {Loader2} from 'lucide-react';
import {createClient} from '@/lib/supabase/client';
import {useRouter} from '@/lib/i18n/navigation';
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

const schema = z
  .object({
    password: z.string().min(8),
    confirm: z.string().min(8)
  })
  .refine((d) => d.password === d.confirm, {
    path: ['confirm'],
    message: 'Passwords must match'
  });
type Values = z.infer<typeof schema>;

export function ResetPasswordForm() {
  const t = useTranslations('ResetPassword');
  const tErr = useTranslations('Errors');
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {password: '', confirm: ''}
  });

  async function onSubmit(values: Values) {
    setSubmitting(true);
    const supabase = createClient();
    const {error} = await supabase.auth.updateUser({password: values.password});
    setSubmitting(false);
    if (error) {
      toast.error(error.message || tErr('generic'));
      return;
    }
    toast.success(t('success'));
    router.replace('/dashboard');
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
            name="password"
            render={({field}) => (
              <FormItem>
                <FormLabel>{t('password')}</FormLabel>
                <FormControl>
                  <Input type="password" autoComplete="new-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="confirm"
            render={({field}) => (
              <FormItem>
                <FormLabel>{t('confirmPassword')}</FormLabel>
                <FormControl>
                  <Input type="password" autoComplete="new-password" {...field} />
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
    </div>
  );
}
