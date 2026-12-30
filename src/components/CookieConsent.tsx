import { t, type UiLang } from '@/lib/lang/chrome';
import { effectiveLang, readPref } from '@/lib/lang/pref';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { CookiePreferencesModal } from './CookiePreferencesModal';

export interface CookiePreferences {
  essential: true;
  analytics: boolean;
  marketing: boolean;
  timestamp: string;
  version: string;
}

const COOKIE_CONSENT_KEY = 'cookie_consent';
const CONSENT_VERSION = '1.0';

export const getStoredConsent = (): CookiePreferences | null => {
  try {
    const stored = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.debug('Failed to parse cookie consent:', e);
  }
  return null;
};

export const hasAnalyticsConsent = (): boolean => {
  const consent = getStoredConsent();
  return consent?.analytics === true;
};

export const hasMarketingConsent = (): boolean => {
  const consent = getStoredConsent();
  return consent?.marketing === true;
};

export const CookieConsent = () => {
  const [isMounted, setIsMounted] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    const consent = getStoredConsent();
    if (!consent) {
      const timer = setTimeout(() => setIsVisible(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const saveConsent = (preferences: Omit<CookiePreferences, 'timestamp' | 'version' | 'essential'>) => {
    const consent: CookiePreferences = {
      essential: true,
      analytics: preferences.analytics,
      marketing: preferences.marketing,
      timestamp: new Date().toISOString(),
      version: CONSENT_VERSION,
    };
    localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(consent));
    setIsVisible(false);
    setShowPreferences(false);
    window.location.reload();
  };

  const handleAcceptAll = () => {
    saveConsent({ analytics: true, marketing: true });
  };

  const handleRejectAll = () => {
    saveConsent({ analytics: false, marketing: false });
  };

  // Hard stop: returns an entirely empty layout wrapper context if conditions aren't satisfied.
  // This keeps the DOM completely isolated from external browser script interference.
  if (!isMounted || (!isVisible && !showPreferences)) {
    return <div style={{ display: 'none' }} data-safeguard="true" />;
  }

  // Dec 2026: Hindi on /hi/… pages.
  // Dec 2026: the bar follows the page's language, else the language the reader chose earlier (all 9).
  const lang: UiLang = typeof window !== 'undefined' ? effectiveLang(window.location.pathname, readPref()) : 'en';
  const hi = lang === 'hi';
  return (
    <div key="cookie-consent-safeguard-root">
      {isVisible && (
        // Dec 2026 audit: a slim one-line bar, so it never covers the form or the first heading.
        <div data-testid="cookie-banner" className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card/95 backdrop-blur-md shadow-lg animate-slide-up">
          <div className="max-w-4xl mx-auto flex items-center justify-center gap-x-2 gap-y-0.5 flex-wrap px-2 py-1 text-xs text-muted-foreground">
            <span>
              {t('We use cookies', lang)}
              <span className="hidden sm:inline">
                {t('; analytics and marketing ones only if you accept.', lang)}{' '}
                <a href="/privacy/#cookies" className="underline underline-offset-2">{t('Privacy Policy', lang)}</a>
              </span>
            </span>
            <Button size="sm" className="h-7 px-3 text-xs" onClick={handleAcceptAll}>{t('OK', lang)}</Button>
            <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={handleRejectAll}>{t('Reject', lang)}</Button>
            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setShowPreferences(true)}>{t('Settings', lang)}</Button>
          </div>
        </div>
      )}

      <CookiePreferencesModal 
        open={showPreferences} 
        onOpenChange={setShowPreferences}
        onSave={saveConsent}
      />
    </div>
  );
};

export default CookieConsent;