import {createNavigation} from 'next-intl/navigation';
import {routing} from './routing';

/**
 * Locale-aware navigation primitives. Always import Link / useRouter /
 * usePathname / redirect from here — never directly from `next/link` or
 * `next/navigation` inside the localized tree, otherwise locale prefixes
 * won't be applied.
 */
export const {Link, redirect, usePathname, useRouter, getPathname} =
  createNavigation(routing);
