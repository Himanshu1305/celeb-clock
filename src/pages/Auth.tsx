import { useState, useEffect, useRef } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { Link } from '@/components/seo/CanonicalLink';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/hooks/useAuth';
import { UtilityLayout } from '@/components/central';
import { Sparkles, ArrowLeft, MapPin } from 'lucide-react';
import { countries } from '@/data/countries';
import { useResolvedCurrency } from '@/hooks/useCurrency';
import { subscriptionPrice } from '@/lib/pricing';
import { FreeWeekPanel } from '@/components/FreeWeekPanel';
import { RETURN_KEY } from '@/hooks/useAuth';

/** Dec 2026: the sign-up page speaks the visitor's language and says why it is
 *  asking — most people reach it from a "buy report" button on a Kundli. */
const AUTH_TEXT = {
  en: {
    signIn: 'Sign In', create: 'Create Account',
    leadUp: 'One free account keeps your charts and reports in one place.',
    leadUpBuy: 'One quick step before payment — your report is saved to this account, so you can open it again any time.',
    leadIn: 'Welcome back.',
    back: 'Go back',
    first: 'First Name', last: 'Last Name', firstPh: 'First name', lastPh: 'Last name',
    country: 'Country', countryPh: 'Select your country',
    detected: (c: string) => <>We set your country to <strong className="text-foreground">{c}</strong> from your location. Change it if it is wrong.</>,
    email: 'Email', emailPh: 'Enter your email', password: 'Password', passwordPh: 'At least 6 characters',
    news: 'Send me the monthly newsletter',
    creating: 'Creating Account...', signingIn: 'Signing In...',
    have: 'Already have an account?', none: "Don't have an account?",
    sentTitle: 'Check your email',
    sent: (e: string) => <>We sent a link to <strong>{e}</strong>. Open it on this phone to confirm your account.</>,
    sentBuy: 'The link brings you straight back to your report.',
    sentSpam: 'Not there in a minute? Look in Spam or Promotions.',
  },
  hi: {
    signIn: 'साइन इन', create: 'खाता बनाएँ',
    leadUp: 'एक मुफ़्त खाता — आपकी कुंडली और रिपोर्ट एक ही जगह सुरक्षित।',
    leadUpBuy: 'भुगतान से पहले बस एक छोटा कदम — आपकी रिपोर्ट इसी खाते में सुरक्षित रहेगी, जब चाहें दोबारा खोलें।',
    leadIn: 'वापसी पर स्वागत है।',
    back: 'वापस जाएँ',
    first: 'नाम', last: 'उपनाम', firstPh: 'नाम', lastPh: 'उपनाम',
    country: 'देश', countryPh: 'अपना देश चुनें',
    detected: (c: string) => <>आपकी जगह के हिसाब से देश <strong className="text-foreground">{c}</strong> चुना गया है। गलत हो तो बदल लें।</>,
    email: 'ईमेल', emailPh: 'अपना ईमेल लिखें', password: 'पासवर्ड', passwordPh: 'कम से कम 6 अक्षर',
    news: 'मुझे महीने का न्यूज़लेटर भेजें',
    creating: 'खाता बन रहा है...', signingIn: 'साइन इन हो रहा है...',
    have: 'पहले से खाता है?', none: 'खाता नहीं है?',
    sentTitle: 'अपना ईमेल देखें',
    sent: (e: string) => <>हमने <strong>{e}</strong> पर एक लिंक भेजा है। खाता पक्का करने के लिए उसे इसी फ़ोन पर खोलें।</>,
    sentBuy: 'लिंक खोलते ही आप सीधे अपनी रिपोर्ट पर लौट आएँगे।',
    sentSpam: 'एक मिनट में न आए तो Spam या Promotions में देखें।',
  },
} as const;

/** Same-site path only; anything else falls back to the home page. */
export function safeReturnTo(raw: string | null): string {
  return raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/';
}

export default function Auth() {
  const [searchParams] = useSearchParams();
  const [isSignUp, setIsSignUp] = useState(searchParams.get('signup') === 'true');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [country, setCountry] = useState('');
  const [detectedCountry, setDetectedCountry] = useState('');
  const [blogSubscription, setBlogSubscription] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [sentTo, setSentTo] = useState('');
  const returnTo = safeReturnTo(searchParams.get('returnTo'));
  const hi = returnTo.startsWith('/hi/') || /[?&]krlang=hi\b/.test(returnTo);
  const buying = /[?&]krbuy=/.test(returnTo) || /-report\//.test(returnTo);
  const t = AUTH_TEXT[hi ? 'hi' : 'en'];
  // "Go back" must not carry the buy flag, or the page would send them here again.
  const backTo = returnTo.replace(/([?&])krbuy=[^&]*&?/, '$1').replace(/[?&]$/, '');
  // Synchronous guard against double form submission (fast double-click / Enter+
  // click). Two signUp calls = two Supabase confirmation emails, and the second
  // invalidates the first link — the cause of the "double email + only the second
  // link works" bug. Set before the async call, cleared in finally.
  const submittingRef = useRef(false);
  const { user, signUp, signIn } = useAuth();
  // Truthful pricing sourced from pricing.ts — there is no "$9.99 lifetime" plan.
  const currency = useResolvedCurrency();

  // Auto-detect country on signup page load
  useEffect(() => {
    if (!isSignUp) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/geo');
        const json = await res.json();
        if (!cancelled && json.country_name && countries.includes(json.country_name)) {
          setDetectedCountry(json.country_name);
          setCountry(prev => prev || json.country_name);
        }
      } catch {
        // silently fail — geolocation is best-effort
      }
    })();
    return () => { cancelled = true; };
  }, [isSignUp]);

  // Redirect if already authenticated — honour returnTo so locked reports land correctly
  if (user) {
    try { localStorage.removeItem(RETURN_KEY); } catch { /* ignore */ }
    return <Navigate to={returnTo} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;   // ignore a second submit for this attempt
    submittingRef.current = true;
    setIsLoading(true);

    try {
      if (isSignUp) {
        const { error } = await signUp(email, password, firstName, lastName, country, returnTo === '/' ? undefined : returnTo);
        if (!error) setSentTo(email);
      } else {
        await signIn(email, password);
      }
    } finally {
      setIsLoading(false);
      submittingRef.current = false;
    }
  };

  return (
    <UtilityLayout
      theme="neutral"
      testId="auth-page"
      breadcrumb={{ current: 'Sign In' }}
      h1={isSignUp ? t.create : t.signIn}
      lead={isSignUp ? (buying ? t.leadUpBuy : t.leadUp) : t.leadIn}
    >
      <div className="flex flex-col items-center justify-center p-4">
        <div className="text-center mb-6">
          <Link
            to={backTo}
            className="inline-flex items-center gap-2 text-primary hover:text-primary/80 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.back}
          </Link>
        </div>

      {sentTo && (
        <Card className="w-full max-w-md mb-6 border-primary/40" data-testid="auth-check-email" role="status">
          <CardHeader className="text-center">
            <CardTitle className="text-xl">{t.sentTitle}</CardTitle>
            <CardDescription className="text-base text-foreground">
              {t.sent(sentTo)} {buying && t.sentBuy}
            </CardDescription>
            <p className="text-sm text-muted-foreground">{t.sentSpam}</p>
          </CardHeader>
        </Card>
      )}

      {/* Auth Form */}
      <Card className="w-full max-w-md backdrop-blur-sm bg-background/80 border-primary/20">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">
            {isSignUp ? t.create : t.signIn}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">{t.first}</Label>
                    <Input
                      id="firstName"
                      type="text"
                      placeholder={t.firstPh}
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      required={isSignUp}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">{t.last}</Label>
                    <Input
                      id="lastName"
                      type="text"
                      placeholder={t.lastPh}
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      required={isSignUp}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="country">{t.country}</Label>
                  <Select value={country} onValueChange={setCountry} required>
                    <SelectTrigger>
                      <SelectValue placeholder={t.countryPh} />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      {countries.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {detectedCountry && (
                    <p className="text-xs text-muted-foreground flex items-start gap-1.5 bg-muted/50 px-3 py-2 rounded-md">
                      <MapPin className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-primary" />
                      <span>{t.detected(detectedCountry)}</span>
                    </p>
                  )}
                </div>
              </>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="email">{t.email}</Label>
              <Input
                id="email"
                type="email"
                placeholder={t.emailPh}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password">{t.password}</Label>
              <Input
                id="password"
                type="password"
                placeholder={isSignUp ? t.passwordPh : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>

            {isSignUp && (
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="blogSubscription"
                  checked={blogSubscription}
                  onCheckedChange={(checked) => setBlogSubscription(checked === true)}
                />
                <Label htmlFor="blogSubscription" className="text-sm font-normal cursor-pointer">
                  {t.news}
                </Label>
              </div>
            )}

            <Button 
              type="submit" 
              className="w-full" 
              disabled={isLoading}
            >
              {isLoading 
                ? (isSignUp ? t.creating : t.signingIn)
                : (isSignUp ? t.create : t.signIn)
              }
            </Button>
          </form>

          <Separator className="my-6" />

          <div className="text-center">
            <p className="text-sm text-muted-foreground">
              {isSignUp ? t.have : t.none}
            </p>
            <Button
              variant="link"
              className="p-0 h-auto font-semibold"
              onClick={() => setIsSignUp(!isSignUp)}
            >
              {isSignUp ? t.signIn : t.create}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Dec 2026: what the free week includes — the same panel as /pricing#free-week. */}
      {isSignUp && !buying && <div className="w-full max-w-md mt-6"><FreeWeekPanel compact showCta={false} /></div>}

      {/* Premium Features Preview — not shown to someone in the middle of buying a report */}
      {!buying && <Card className="w-full max-w-md mt-6 backdrop-blur-sm bg-background/50 border-accent/30">
        <CardContent className="pt-6">
          <h3 className="font-semibold text-center mb-4 text-accent">Premium Features</h3>
          <div className="space-y-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Sparkles className="w-3 h-3 text-accent" />
              <span>1,000+ Celebrity Birthday Matches</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-3 h-3 text-accent" />
              <span>Life Expectancy Calculator</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-3 h-3 text-accent" />
              <span>Export Reports as PDF/Image</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-3 h-3 text-accent" />
              <span>Birthday Twin Email Notifications</span>
            </div>
          </div>
          <p className="text-center text-xs text-muted-foreground mt-4">
            Free for your first 7 days · no card, no auto-charge · then Premium is {subscriptionPrice('monthly', currency)}/mo only if you choose it
          </p>
        </CardContent>
      </Card>}
      </div>
    </UtilityLayout>
  );
}
