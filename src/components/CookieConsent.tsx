import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Cookie, Settings, X } from 'lucide-react';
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
  const hi = typeof window !== 'undefined' && /^\/hi(\/|$)/.test(window.location.pathname);
  return (
    <div key="cookie-consent-safeguard-root">
      {isVisible && (
        // Dec 2026 audit: on phones the old card covered ~90% of the first screen and hid the
        // Kundli form. Now a compact bottom strip: one short line + three small buttons.
        <div data-testid="cookie-banner" className="fixed bottom-0 left-0 right-0 z-50 p-2 sm:p-4 animate-slide-up">
          <Card className="max-w-4xl mx-auto px-3 py-2.5 sm:p-5 bg-card/95 backdrop-blur-md border-border shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="hidden sm:block p-3 bg-accent/10 rounded-full shrink-0">
                <Cookie className="h-6 w-6 text-accent" />
              </div>
              <div className="flex-1 space-y-2 sm:space-y-3">
                <p className="text-xs sm:text-sm text-muted-foreground leading-snug">
                  {hi
                    ? <><span className="font-semibold text-foreground">कुकीज़:</span> हम ज़रूरी कुकीज़ इस्तेमाल करते हैं; एनालिटिक्स और मार्केटिंग कुकीज़ सिर्फ़ आपकी अनुमति से।{' '}</>
                    : <><span className="font-semibold text-foreground">Cookies:</span> we use essential cookies, plus optional analytics and marketing cookies only if you accept.{' '}</>}
                  <a href="/privacy/#cookies" className="underline underline-offset-2">{hi ? 'गोपनीयता नीति' : 'Privacy Policy'}</a>
                </p>
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  <Button size="sm" onClick={handleAcceptAll}>{hi ? 'सब स्वीकार करें' : 'Accept All'}</Button>
                  <Button size="sm" variant="outline" onClick={handleRejectAll}>{hi ? 'सब अस्वीकार करें' : 'Reject All'}</Button>
                  <Button size="sm" variant="ghost" onClick={() => setShowPreferences(true)} className="gap-1.5 px-2">
                    <Settings className="h-3.5 w-3.5" />
                    {hi ? 'अपनी पसंद चुनें' : 'Customize'}
                  </Button>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={handleRejectAll} className="shrink-0 h-8 w-8" aria-label="Close cookie banner">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </Card>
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