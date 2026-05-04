/**
 * Locale-aware formatting helpers built on Intl.* APIs.
 *
 * Locale strings: 'ro' → 'ro-RO', 'en' → 'en-US' (English pages still want
 * RON-ish formatting for a Romanian product, but we keep the user-visible
 * behaviour controlled by the `locale` arg.)
 */

function bcp47(locale: string): string {
  if (locale === 'ro') return 'ro-RO';
  if (locale === 'en') return 'en-US';
  return locale;
}

/**
 * Coerce API money values (number or numeric string from Decimal JSON) to a finite number.
 */
export function toFiniteNumber(value: unknown): number | null {
  if (value == null) return null;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string') {
    const t = value.trim();
    if (!t) return null;
    const n = Number(t);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/**
 * Format a monetary amount with the proper currency symbol and locale.
 *
 * @param amount   numeric value, e.g. 1234.5 (or string from JSON Decimal)
 * @param currency ISO 4217, e.g. "RON" | "EUR" | "USD"
 * @param locale   "ro" | "en"
 */
export function formatCurrency(
  amount: unknown,
  currency: string = 'RON',
  locale: string = 'ro'
): string {
  const n = toFiniteNumber(amount);
  if (n === null) return '—';
  return new Intl.NumberFormat(bcp47(locale), {
    style: 'currency',
    currency,
    currencyDisplay: 'symbol',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(n);
}

/**
 * Format a date in the user's locale, medium length (e.g. "4 mai 2026").
 */
export function formatDate(
  date: Date | string | number,
  locale: string = 'ro'
): string {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat(bcp47(locale), {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(d);
}

/**
 * Short, table-ready date: "04.05.2026" / "5/4/2026".
 */
export function formatDateShort(
  date: Date | string | number,
  locale: string = 'ro'
): string {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat(bcp47(locale), {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(d);
}

/**
 * Format a fractional number (0.123) as a percentage ("12,3 %").
 *
 * Pass either a fraction (0..1) or pre-multiplied value with `alreadyPercent: true`.
 */
export function formatPercent(
  value: number,
  locale: string = 'ro',
  options: {alreadyPercent?: boolean; fractionDigits?: number} = {}
): string {
  if (!Number.isFinite(value)) return '—';
  const {alreadyPercent = false, fractionDigits = 1} = options;
  const v = alreadyPercent ? value / 100 : value;
  return new Intl.NumberFormat(bcp47(locale), {
    style: 'percent',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits
  }).format(v);
}

/**
 * Relative time formatter ("acum 3 zile", "in 2 hours").
 * Picks the largest sensible unit.
 */
export function formatDateRelative(
  date: Date | string | number,
  locale: string = 'ro',
  now: Date = new Date()
): string {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '—';

  const rtf = new Intl.RelativeTimeFormat(bcp47(locale), {numeric: 'auto'});
  const diffMs = d.getTime() - now.getTime();
  const abs = Math.abs(diffMs);

  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const week = 7 * day;
  const month = 30 * day;
  const year = 365 * day;

  if (abs < minute) return rtf.format(Math.round(diffMs / 1000), 'second');
  if (abs < hour) return rtf.format(Math.round(diffMs / minute), 'minute');
  if (abs < day) return rtf.format(Math.round(diffMs / hour), 'hour');
  if (abs < week) return rtf.format(Math.round(diffMs / day), 'day');
  if (abs < month) return rtf.format(Math.round(diffMs / week), 'week');
  if (abs < year) return rtf.format(Math.round(diffMs / month), 'month');
  return rtf.format(Math.round(diffMs / year), 'year');
}

/**
 * Format a number with locale-appropriate thousands separators ("1.234,56").
 */
export function formatNumber(
  value: number,
  locale: string = 'ro',
  fractionDigits: number = 0
): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(bcp47(locale), {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits
  }).format(value);
}

/**
 * Format a month string like "2026-05" → "mai 2026" / "May 2026".
 */
export function formatMonth(yyyymm: string, locale: string = 'ro'): string {
  const [y, m] = yyyymm.split('-').map(Number);
  if (!y || !m) return yyyymm;
  const d = new Date(Date.UTC(y, m - 1, 1));
  return new Intl.DateTimeFormat(bcp47(locale), {
    month: 'long',
    year: 'numeric'
  }).format(d);
}
