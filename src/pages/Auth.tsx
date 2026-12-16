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
    return <Navigate to={searchParams.get('returnTo') ?? '/'} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;   // ignore a second submit for this attempt
    submittingRef.current = true;
    setIsLoading(true);

    try {
      if (isSignUp) {
        await signUp(email, password, firstName, lastName, country);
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
      h1={isSignUp ? 'Create Account' : 'Sign In'}
      lead={isSignUp ? 'Create your account to unlock premium features' : 'Welcome back to your cosmic journey'}
    >
      <div className="flex flex-col items-center justify-center p-4">
        <div className="text-center mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-primary hover:text-primary/80 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Calculator
          </Link>
        </div>

      {/* Auth Form */}
      <Card className="w-full max-w-md backdrop-blur-sm bg-background/80 border-primary/20">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">
            {isSignUp ? 'Create Account' : 'Sign In'}
          </CardTitle>
          <CardDescription>
            {isSignUp 
              ? 'Join thousands exploring their cosmic age'
              : 'Continue your journey through time'
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First Name</Label>
                    <Input
                      id="firstName"
                      type="text"
                      placeholder="First name"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      required={isSignUp}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input
                      id="lastName"
                      type="text"
                      placeholder="Last name"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      required={isSignUp}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="country">Country</Label>
                  <Select value={country} onValueChange={setCountry} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Select your country" />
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
                      We detected your location as <strong className="text-foreground">{detectedCountry}</strong>. This helps us provide region-relevant health data. You can update this in your profile settings.
                    </p>
                  )}
                </div>
              </>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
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
                  Subscribe to our newsletter for updates and tips
                </Label>
              </div>
            )}

            <Button 
              type="submit" 
              className="w-full" 
              disabled={isLoading}
            >
              {isLoading 
                ? (isSignUp ? 'Creating Account...' : 'Signing In...') 
                : (isSignUp ? 'Create Account' : 'Sign In')
              }
            </Button>
          </form>

          <Separator className="my-6" />

          <div className="text-center">
            <p className="text-sm text-muted-foreground">
              {isSignUp ? 'Already have an account?' : "Don't have an account?"}
            </p>
            <Button
              variant="link"
              className="p-0 h-auto font-semibold"
              onClick={() => setIsSignUp(!isSignUp)}
            >
              {isSignUp ? 'Sign In' : 'Create Account'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Dec 2026: what the free week includes — the same panel as /pricing#free-week. */}
      {isSignUp && <div className="w-full max-w-md mt-6"><FreeWeekPanel compact showCta={false} /></div>}

      {/* Premium Features Preview */}
      <Card className="w-full max-w-md mt-6 backdrop-blur-sm bg-background/50 border-accent/30">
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
      </Card>
      </div>
    </UtilityLayout>
  );
}
