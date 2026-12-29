import { useState, useEffect } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { ADMIN_EMAILS } from '@/lib/adminEmails';
import { useToast } from '@/hooks/use-toast';
import { calculateTrialStatus } from '@/utils/trialUtils';
import { EmailService } from '@/services/EmailService';

/** Where a visitor was heading when they signed up (kept for a day). */
export const RETURN_KEY = 'bc_return_to';
const RETURN_MAX_AGE_MS = 24 * 60 * 60 * 1000;

/** The saved same-site path, if still fresh; clears it either way. */
export function takeSavedReturn(now: number = Date.now()): string | null {
  try {
    const raw = localStorage.getItem(RETURN_KEY);
    if (!raw) return null;
    localStorage.removeItem(RETURN_KEY);
    const v = JSON.parse(raw) as { path?: unknown; at?: unknown };
    if (typeof v.path !== 'string' || typeof v.at !== 'number') return null;
    if (!v.path.startsWith('/') || v.path.startsWith('//')) return null;
    if (now - v.at > RETURN_MAX_AGE_MS) return null;
    return v.path;
  } catch {
    return null;
  }
}

interface Profile {
  id: string;
  user_id: string;
  name: string;
  first_name?: string;
  last_name?: string;
  email: string;
  country?: string;
  premium_status: boolean;
  subscription_status?: string | null;
  email_notifications: boolean;
  blog_subscription?: boolean;
  created_at?: string;
  promo_premium_until?: string | null;
  premium_until?: string | null;
  // GST place-of-supply (NOTES-subscription-invoicing columns). Null until the
  // user declares it — captured at checkout or by MissingStateModal.
  buyer_state?: string | null;
  buyer_state_code?: string | null;
  buyer_country?: string | null;
}

// Module-level, shared across EVERY useAuth() instance in the tab. useAuth is a
// plain hook (not a context), so 20+ components each register their own
// onAuthStateChange listener; on SIGNED_IN they ALL fire. A per-instance
// localStorage check can race (several read "not sent" before any writes),
// producing the observed 3-welcome flood. This synchronous in-memory Set is the
// authoritative in-tab guard: the first listener adds the id, the rest see it
// and skip. localStorage below still covers cross-reload / cross-session.
const welcomedThisSession = new Set<string>();

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          // Dec 2026: back from the confirmation email on the home page while a
          // purchase was in progress → continue to where they were heading.
          if (event === 'SIGNED_IN' && typeof window !== 'undefined' && window.location.pathname === '/') {
            const back = takeSavedReturn();
            if (back) { window.location.replace(back); return; }
          }
          // Welcome email: fire ONCE, on the first CONFIRMED sign-in — never at
          // signup (see signUp). Guarded by a per-user localStorage flag set
          // synchronously before the async send so a double-fire can't duplicate.
          const u = session.user;
          const confirmed = !!(u.email_confirmed_at || (u as any).confirmed_at);
          // Guard order matters: the in-memory Set is checked+set FIRST and
          // synchronously (no await between), so concurrent listeners can't all
          // pass. localStorage is the cross-reload backstop.
          if (event === 'SIGNED_IN' && confirmed && u.email && !welcomedThisSession.has(u.id)) {
            welcomedThisSession.add(u.id);
            const key = `bc_welcome_sent:${u.id}`;
            let alreadySent = false;
            try {
              alreadySent = !!localStorage.getItem(key);
              if (!alreadySent) localStorage.setItem(key, '1');
            } catch { /* localStorage unavailable — in-memory Set still guards this session */ }
            if (!alreadySent) {
              const nm = u.user_metadata?.first_name || u.user_metadata?.name || u.email.split('@')[0] || 'there';
              // Pass the user id so the server can atomically claim the send —
              // the authoritative guard. The in-memory Set / localStorage above
              // remain a first line but cannot close the two-tab race.
              EmailService.sendWelcome(u.email, nm, 7, u.id);
            }
          }

          // Fetch user profile
          setTimeout(async () => {
            const { data: profileData, error } = await supabase
              .from('profiles')
              .select('*')
              .eq('user_id', session.user.id)
              .single();

            if (!error && profileData) {
              setProfile(profileData);
            }
          }, 0);
        } else {
          setProfile(null);
        }
        setLoading(false);
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        supabase
          .from('profiles')
          .select('*')
          .eq('user_id', session.user.id)
          .single()
          .then(({ data: profileData, error }) => {
            if (!error && profileData) {
              setProfile(profileData);
            }
            setLoading(false);
          });
      } else {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (
    email: string, 
    password: string, 
    firstName: string, 
    lastName: string, 
    country: string,
    returnTo?: string
  ) => {
    // Dec 2026: a visitor who signs up while buying a report must land back on
    // that report after confirming the email, not on the home page. Only a
    // same-site path is accepted. If Supabase's allow-list rejects the URL it
    // falls back to the site root, where the saved path below takes over.
    const safeReturn = returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '';
    const redirectUrl = `${window.location.origin}${safeReturn || '/'}`;
    try {
      if (safeReturn) localStorage.setItem(RETURN_KEY, JSON.stringify({ path: safeReturn, at: Date.now() }));
    } catch { /* storage unavailable — the link's own redirect still applies */ }
    
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          first_name: firstName,
          last_name: lastName,
          name: `${firstName} ${lastName}`.trim(),
          country: country
        }
      }
    });

    if (error) {
      toast({
        title: "Sign Up Error",
        description: error.message,
        variant: "destructive"
      });
    } else {
      toast({
        title: "Check your email",
        description: "We've sent you a confirmation link to complete your signup."
      });
      // NOTE: the welcome email is deliberately NOT sent here. Email confirmation
      // is load-bearing (gates the trial free report against throwaway addresses,
      // and invoices go to that address). Welcoming at signup means the user is
      // welcomed, then refused at login with "Email not confirmed". The welcome
      // is sent once from onAuthStateChange, on the first CONFIRMED sign-in.
    }

    return { error };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    
    if (error) {
      toast({
        title: "Sign In Error", 
        description: error.message,
        variant: "destructive"
      });
    }
    
    return { error };
  };

  const signOut = async () => {
    // scope:'local' signs out ONLY this device (default 'global' revokes refresh
    // tokens everywhere — the founder saw one sign-out log him out on all
    // devices). A future "sign out everywhere" can call signOut({scope:'global'}).
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    
    if (error) {
      toast({
        title: "Error signing out",
        description: error.message,
        variant: "destructive"
      });
    }
    
    return { error };
  };

  const deleteAccount = async () => {
    if (!session?.access_token) return { error: { message: 'No active session' } };

    const { data, error } = await supabase.functions.invoke('delete-account', {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    if (error) {
      toast({
        title: "Error deleting account",
        description: error.message || 'Failed to delete account',
        variant: "destructive"
      });
      return { error };
    }

    await supabase.auth.signOut();
    toast({
      title: "Account deleted",
      description: "Your account and all associated data have been permanently deleted."
    });
    return { error: null };
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!user) return { error: { message: 'No user logged in' } };

    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('user_id', user.id);

    if (error) {
      toast({
        title: "Error updating profile",
        description: error.message,
        variant: "destructive"
      });
    } else {
      // Refresh profile data
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();
        
      if (profileData) {
        setProfile(profileData);
      }
      
      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully."
      });
    }

    return { error };
  };

  const accountCreatedAt = profile?.created_at
    ? new Date(profile.created_at)
    : null;

  const { isInTrial, trialDaysRemaining } = accountCreatedAt
    ? calculateTrialStatus(accountCreatedAt)
    : { isInTrial: false, trialDaysRemaining: 0 };

  const promoPremiumUntil = profile?.promo_premium_until
    ? new Date(profile.promo_premium_until)
    : null;

  const isPromoActive = promoPremiumUntil
    ? promoPremiumUntil > new Date()
    : false;

  // A cancelled subscription keeps premium_status=true in the DB until current_end
  // (set by the webhook). Once premium_until has passed, treat as expired client-side.
  const cancelledAndExpired =
    profile?.subscription_status === 'cancelled' &&
    !!profile?.premium_until &&
    new Date(profile.premium_until) <= new Date();

  const isPremium = !cancelledAndExpired && (profile?.premium_status || isInTrial || isPromoActive) || false;
  // A paying subscriber (Razorpay subscription live). Distinct from isInTrial,
  // which is purely account-age. Used to suppress ALL trial messaging for someone
  // who has actually paid — otherwise a user who subscribes within 7 days of
  // signup keeps seeing "X days left in your free trial" despite having paid.
  const isPaidSubscriber = profile?.subscription_status === 'active';
  const isAdmin = ADMIN_EMAILS.includes((user?.email ?? '').toLowerCase().trim());

  return {
    user,
    session,
    profile,
    loading,
    signUp,
    signIn,
    signOut,
    updateProfile,
    deleteAccount,
    isPremium,
    isAdmin,
    isInTrial,
    trialDaysRemaining,
    isPromoActive,
    isPaidSubscriber,
  };
};