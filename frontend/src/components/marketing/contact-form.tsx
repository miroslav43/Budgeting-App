'use client';

import {useState} from 'react';
import {useTranslations} from 'next-intl';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Textarea} from '@/components/ui/textarea';

/**
 * Minimal MVP contact form: validates client-side, then opens the user's mail
 * client with a pre-filled mailto. No backend round-trip.
 */
export function ContactForm() {
  const t = useTranslations('Marketing.Contact');
  const [submitting, setSubmitting] = useState(false);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get('name') ?? '').trim();
    const email = String(fd.get('email') ?? '').trim();
    const subject = String(fd.get('subject') ?? '').trim();
    const message = String(fd.get('message') ?? '').trim();

    if (!name || !email || !message) {
      toast.error(t('successTitle'));
      setSubmitting(false);
      return;
    }

    const body = encodeURIComponent(
      `${message}\n\n— ${name}${email ? ` <${email}>` : ''}`
    );
    const subj = encodeURIComponent(subject || 'Hello Finansaur');
    window.location.href = `mailto:${t('email')}?subject=${subj}&body=${body}`;

    toast.success(t('successTitle'));
    setSubmitting(false);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="grid gap-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" required autoComplete="name" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="subject">Subject</Label>
        <Input id="subject" name="subject" placeholder={t('subjectPlaceholder')} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="message">Message</Label>
        <Textarea id="message" name="message" rows={5} required placeholder={t('messagePlaceholder')} />
      </div>
      <Button type="submit" className="w-full" disabled={submitting}>
        {t('send')}
      </Button>
    </form>
  );
}
