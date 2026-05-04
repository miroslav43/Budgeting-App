import {cn} from '@/lib/utils';

type Size = 'sm' | 'md' | 'lg';

const SIZES: Record<Size, {dot: string; text: string; gap: string}> = {
  sm: {dot: 'h-2 w-2', text: 'text-sm', gap: 'gap-2'},
  md: {dot: 'h-2.5 w-2.5', text: 'text-base', gap: 'gap-2.5'},
  lg: {dot: 'h-3 w-3', text: 'text-lg', gap: 'gap-3'}
};

/**
 * Premium text-only brand lockup. Two-tone wordmark with an emerald dot to
 * read as a "ledger entry" mark.
 */
export function BrandMark({
  size = 'md',
  className
}: {
  size?: Size;
  className?: string;
}) {
  const s = SIZES[size];
  return (
    <span
      className={cn(
        'inline-flex items-center font-semibold tracking-tight text-foreground',
        s.gap,
        s.text,
        className
      )}
    >
      <span
        aria-hidden
        className={cn(
          'rounded-full bg-accent shadow-[0_0_18px_var(--accent)]',
          s.dot
        )}
      />
      <span className="lowercase">finansaur</span>
    </span>
  );
}
