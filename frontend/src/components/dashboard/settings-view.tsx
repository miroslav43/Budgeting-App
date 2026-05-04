'use client';

import {useState} from 'react';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {useTranslations} from 'next-intl';
import {toast} from 'sonner';
import {AlertTriangle, Loader2} from 'lucide-react';
import {createClient} from '@/lib/supabase/client';
import {useRouter} from '@/lib/i18n/navigation';
import {apiFetch} from '@/lib/api/fetcher';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from '@/components/ui/tabs';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';

const profileSchema = z.object({
  full_name: z.string().min(1).max(120)
});
type ProfileValues = z.infer<typeof profileSchema>;

const passwordSchema = z
  .object({
    password: z.string().min(8),
    confirm: z.string().min(8)
  })
  .refine((d) => d.password === d.confirm, {
    path: ['confirm'],
    message: 'Passwords must match'
  });
type PasswordValues = z.infer<typeof passwordSchema>;

type Props = {
  email: string;
  fullName: string | null;
};

export function SettingsView({email, fullName}: Props) {
  const tSettings = useTranslations('Settings');
  const tTabs = useTranslations('Settings.tabs');
  const tProfile = useTranslations('Settings.profile');
  const tPassword = useTranslations('Settings.password');
  const tAccount = useTranslations('Settings.account');
  const tCommon = useTranslations('Common');
  const tToasts = useTranslations('Toasts');
  const router = useRouter();
  const [profileSaving, setProfileSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {full_name: fullName ?? ''}
  });

  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {password: '', confirm: ''}
  });

  async function onSaveProfile(values: ProfileValues) {
    setProfileSaving(true);
    const supabase = createClient();
    const {error} = await supabase.auth.updateUser({
      data: {full_name: values.full_name}
    });
    setProfileSaving(false);
    if (error) {
      toast.error(error.message || tToasts('error'));
      return;
    }
    toast.success(tToasts('profileUpdated'));
    router.refresh();
  }

  async function onChangePassword(values: PasswordValues) {
    setPasswordSaving(true);
    const supabase = createClient();
    const {error} = await supabase.auth.updateUser({password: values.password});
    setPasswordSaving(false);
    if (error) {
      toast.error(error.message || tToasts('error'));
      return;
    }
    toast.success(tToasts('passwordUpdated'));
    passwordForm.reset({password: '', confirm: ''});
  }

  async function onDeleteAccount() {
    if (!confirm(tAccount('deleteConfirm'))) return;
    setDeleting(true);
    try {
      await apiFetch('/auth/me', {method: 'DELETE'});
      const supabase = createClient();
      await supabase.auth.signOut();
      router.replace('/');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tToasts('error'));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Tabs defaultValue="profile" className="space-y-6">
      <TabsList>
        <TabsTrigger value="profile">{tTabs('profile')}</TabsTrigger>
        <TabsTrigger value="password">{tTabs('password')}</TabsTrigger>
        <TabsTrigger value="account">{tTabs('account')}</TabsTrigger>
      </TabsList>

      <TabsContent value="profile">
        <Card className="border-border/60">
          <CardHeader>
            <CardTitle>{tProfile('title')}</CardTitle>
            <CardDescription>{tSettings('subtitle')}</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...profileForm}>
              <form
                onSubmit={profileForm.handleSubmit(onSaveProfile)}
                className="space-y-4"
              >
                <div className="grid gap-2">
                  <Label htmlFor="email">{tProfile('email')}</Label>
                  <Input id="email" value={email} disabled readOnly />
                  <p className="text-xs text-muted-foreground">{tProfile('emailHint')}</p>
                </div>
                <FormField
                  control={profileForm.control}
                  name="full_name"
                  render={({field}) => (
                    <FormItem>
                      <FormLabel>{tProfile('fullName')}</FormLabel>
                      <FormControl>
                        <Input autoComplete="name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end">
                  <Button type="submit" disabled={profileSaving}>
                    {profileSaving && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    {tProfile('save')}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="password">
        <Card className="border-border/60">
          <CardHeader>
            <CardTitle>{tPassword('title')}</CardTitle>
            <CardDescription>{tSettings('subtitle')}</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...passwordForm}>
              <form
                onSubmit={passwordForm.handleSubmit(onChangePassword)}
                className="space-y-4"
              >
                <FormField
                  control={passwordForm.control}
                  name="password"
                  render={({field}) => (
                    <FormItem>
                      <FormLabel>{tPassword('new')}</FormLabel>
                      <FormControl>
                        <Input type="password" autoComplete="new-password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={passwordForm.control}
                  name="confirm"
                  render={({field}) => (
                    <FormItem>
                      <FormLabel>{tPassword('confirm')}</FormLabel>
                      <FormControl>
                        <Input type="password" autoComplete="new-password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end">
                  <Button type="submit" disabled={passwordSaving}>
                    {passwordSaving && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    {tPassword('save')}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="account">
        <Card className="border-destructive/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-4 w-4" />
              {tAccount('title')}
            </CardTitle>
            <CardDescription>{tAccount('body')}</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">{tAccount('body')}</p>
            <Button
              variant="destructive"
              onClick={onDeleteAccount}
              disabled={deleting}
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {tAccount('delete')}
            </Button>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
