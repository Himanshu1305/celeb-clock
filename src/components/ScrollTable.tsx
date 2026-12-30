import { useEffect, useRef, useState, type ReactNode } from 'react';
import { t, uiLangOf, type UiLang } from '@/lib/lang/chrome';

const HINT_EN = 'Swipe sideways to see the whole table';
/** Dec 2026: when no language is passed, the hint follows the page's URL language (all 9). */
const pathLang = (): UiLang => (typeof window !== 'undefined' ? uiLangOf(window.location.pathname) : 'en');

/**
 * Batch 10 — mobile-friendly wrapper for wide tables. The table scrolls inside its own box
 * (never the page), edge shadows show there is more to see, and when the table is actually
 * wider than its box (e.g. on a 375 px phone) a short "swipe sideways" hint appears above it.
 */
export function ScrollTable({ children, className = '', boxClassName = '', lang, label, testId = 'scroll-table' }: {
  children: ReactNode;
  className?: string;
  /** Extra classes for the scrolling box itself (e.g. a border around the table). */
  boxClassName?: string;
  lang?: UiLang;
  /** Accessible name for the scroll region (keyboard users can focus and arrow-scroll it). */
  label?: string;
  /** data-testid of the scrolling box (kept when replacing an existing wrapper). */
  testId?: string;
}) {
  const hint = t(HINT_EN, lang ?? pathLang());
  const ref = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setOverflows(el.scrollWidth > el.clientWidth + 1);
    check();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(check) : null;
    ro?.observe(el);
    if (el.firstElementChild) ro?.observe(el.firstElementChild);
    window.addEventListener('resize', check);
    return () => { ro?.disconnect(); window.removeEventListener('resize', check); };
  }, []);

  return (
    <div className={`max-w-full ${className}`}>
      {overflows && (
        <p className="mb-1 flex items-center gap-1 text-xs text-muted-foreground" data-testid="table-swipe-hint">
          <span aria-hidden="true">↔</span> {hint}
        </p>
      )}
      <div
        ref={ref}
        className={`scroll-table overflow-x-auto overscroll-x-contain ${boxClassName}`}
        data-scroll-table=""
        data-testid={testId}
        {...(overflows ? { tabIndex: 0, role: 'region', 'aria-label': label ?? hint } : {})}
      >
        {children}
      </div>
    </div>
  );
}
