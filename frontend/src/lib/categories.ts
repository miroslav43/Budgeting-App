/**
 * Canonical English category slugs. The backend stores categories by their
 * canonical name; the UI looks up localized labels via the `Categories`
 * namespace in next-intl messages.
 *
 * Keep this list in sync with the backend categorizer enum.
 */
export const CANONICAL_CATEGORIES = [
  'Food & Groceries',
  'Restaurants & Cafes',
  'Transport',
  'Fuel',
  'Shopping',
  'Entertainment',
  'Subscriptions',
  'Utilities',
  'Rent / Mortgage',
  'Healthcare',
  'Education',
  'Travel',
  'Income',
  'Transfers',
  'Cash Withdrawal',
  'Other'
] as const;

export type CanonicalCategory = (typeof CANONICAL_CATEGORIES)[number];

/**
 * Look up the localized label for a canonical category from a flat
 * `Categories` namespace dictionary.
 *
 * Usage:
 *   const t = useTranslations('Categories');
 *   getCategoryLabel('Food & Groceries', (key) => t(key));
 *
 * For server-side use, pass `getTranslations('Categories')` similarly.
 */
export function getCategoryLabel(
  canonical: string,
  translator: (key: string) => string
): string {
  try {
    const localized = translator(canonical);
    return localized && localized !== canonical ? localized : canonical;
  } catch {
    return canonical;
  }
}

/**
 * Returns true if the given string is a valid canonical category.
 */
export function isCanonicalCategory(value: string): value is CanonicalCategory {
  return (CANONICAL_CATEGORIES as readonly string[]).includes(value);
}

/**
 * Canonical chart color slot per category (1..5). Categories beyond the
 * palette wrap. Useful for keeping the same color across charts.
 */
export function categoryChartSlot(canonical: string): 1 | 2 | 3 | 4 | 5 {
  const idx = (CANONICAL_CATEGORIES as readonly string[]).indexOf(canonical);
  return ((idx >= 0 ? idx : 0) % 5) + 1 as 1 | 2 | 3 | 4 | 5;
}
