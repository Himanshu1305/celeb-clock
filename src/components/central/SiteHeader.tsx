import { Navigation } from '@/components/Navigation';
import { AuthNav } from '@/components/AuthNav';
import { LangNote } from '@/components/LangNote';

/**
 * Central navy site header — the real site Navigation (brand + mobile menu) plus
 * the AuthNav sign-in/account group, on the `.paj .site-header` bar. Lifted
 * verbatim from the approved redesigned pages so the markup is byte-identical.
 */
export function SiteHeader() {
  return (
    <>
      <header className="site-header" style={{ justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <Navigation />
        <AuthNav />
      </header>
      {/* Dec 2026: empty unless the reader chose another language and this page is in English. */}
      <LangNote />
    </>
  );
}
