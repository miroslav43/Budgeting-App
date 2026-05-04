import type {Metadata} from 'next';
import type {ReactNode} from 'react';

export const metadata: Metadata = {
  title: {
    default: 'Finansaur — AI Personal Finance Dashboard',
    template: '%s · Finansaur'
  },
  description:
    'Premium personal finance dashboard with AI-powered statement parsing, automatic categorization, budgeting, goals, forecasts, and monthly reports.',
  applicationName: 'Finansaur',
  authors: [{name: 'Finansaur'}],
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000')
};

/**
 * Root layout — pure passthrough.
 * Real provider tree (intl, theme, query, toaster) lives in [locale]/layout.tsx
 * and the auth callback route lives outside [locale] entirely.
 */
export default function RootLayout({children}: {children: ReactNode}) {
  return children;
}
