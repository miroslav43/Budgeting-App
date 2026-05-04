import {clsx, type ClassValue} from 'clsx';
import {twMerge} from 'tailwind-merge';

/**
 * Merge Tailwind class names with clsx, deduplicating conflicting utilities.
 * Standard shadcn/ui helper.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const ZWSP = '\u200b';

/**
 * React 19+ rejects string children that look like `<script` / `<style` (treated as real tags).
 * Bank / PDF descriptions can contain arbitrary text — break those patterns for safe text rendering.
 */
export function sanitizeForReactText(value: string | null | undefined): string {
  if (value == null) return '';
  return value
    .replace(/<\s*script\b/gi, `<${ZWSP}script`)
    .replace(/<\s*\/\s*script\b/gi, `</${ZWSP}script`)
    .replace(/<\s*style\b/gi, `<${ZWSP}style`)
    .replace(/<\s*\/\s*style\b/gi, `</${ZWSP}style`);
}
