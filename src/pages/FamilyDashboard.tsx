import { SiteHeader } from '@/components/central';
import { useState, useEffect, Component, type ReactNode, type ErrorInfo } from 'react';
import { Link } from '@/components/seo/CanonicalLink';
import { Users, Plus, Trash2, Lock, ArrowRight } from 'lucide-react';

// ── Error Boundary ────────────────────────────────────────────────────────────

class FamilyErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; error: Error | null }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('FamilyDashboard error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <UtilityLayout
          theme="birthday"
          testId="family-dashboard-error"
          breadcrumb={{ current: 'Family Dashboard' }}
          eyebrow="⚠️ Something went wrong"
          h1="We couldn't load your Family Dashboard"
          lead="An unexpected error stopped this page from loading. Refreshing usually fixes it."
        >
          <div className="section">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <button type="button" onClick={() => window.location.reload()} className="btn">
                Refresh the page
              </button>
              <Link to="/" className="btn light">Back to home →</Link>
            </div>
          </div>
        </UtilityLayout>
      );
    }
    return this.props.children;
  }
}
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import type { TablesInsert } from '@/integrations/supabase/types';
import { ToolLayout, UtilityLayout } from '@/components/central';
import { DobInput, toISODate } from '@/components/DobInput';
import { SEO } from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/hooks/useAuth';
import {
  getFamilyMembers, deleteFamilyMember,
  FamilyMember,
} from '@/services/FamilyService';
import { addReminder } from '@/services/reminderService';
import { QUIZ_COUNTRIES } from '@/services/LongevityCalculationService';
import { completedYears, parseYmdLocal } from '@/lib/ageBreakdown';
import { ui } from '../theme/palette';

type FamilyMemberExt = FamilyMember & { relationship?: string | null };

// TEMPORARILY DISABLED with Family Dashboard
/*
function buildLifeExpectancyUrl(member: FamilyMemberExt): string {
  const params = new URLSearchParams();
  if (member.date_of_birth) params.set('dob', member.date_of_birth);
  if (member.gender && member.gender !== 'not_specified') params.set('sex', member.gender);
  if (member.name) params.set('name', member.name);
  return `/life-expectancy?${params.toString()}`;
}
*/

const MAX_MEMBERS = 10;

// Batch 8: DOB read as a local calendar date; birthday-aware whole years (shared helper).
function calcAge(dob: string) {
  return completedYears(parseYmdLocal(dob));
}

function forecastColor(f: number) {
  if (f > 80) return 'text-green-600';
  if (f >= 70) return 'text-blue-600';
  return 'text-amber-600';
}

function barColor(f: number) {
  if (f > 80) return '#22c55e';
  if (f >= 70) return '#3b82f6';
  return '#f59e0b';
}

function FamilyDashboardInner() {
  // FEATURE FLAG — finished in P3 (retention). Kept as a kill-switch: flip to false
  // to return to the "coming soon" placeholder without reverting the code.
  const FAMILY_DASHBOARD_ENABLED = true;

  if (!FAMILY_DASHBOARD_ENABLED) {
    return (
      <ToolLayout
        theme="birthday"
        testId="family-dashboard-coming-soon"
        breadcrumb={{ trail: [{ label: 'Answers', to: '/answers/' }], current: 'Family Dashboard' }}
        footer={{
          tagline: 'Track your family’s birthdays and longevity in one place.',
          nav: [
            { label: 'Age Calculator', to: '/age-calculator/' },
            { label: 'Birthday Countdown', to: '/birthday-countdown/' },
            { label: "Today's Birthdays", to: '/todays-birthdays/' },
            { label: 'Privacy', to: '/privacy/' },
          ],
          note: '© 2026 BornClock · Age & birthday tools.',
        }}
        eyebrow="Family"
        h1="Family Dashboard"
        lead={<>Track longevity forecasts for your whole family — coming soon.</>}
      >
        <section className="section">
          <div className="max-w-sm mx-auto text-center bg-white rounded-2xl p-8 shadow-sm border border-gray-200">
            <div className="text-4xl mb-4">👨‍👩‍👧</div>
            <p className="text-xs text-gray-400 mb-4">Available in the next update.</p>
            <a href="/" className="inline-block bg-brand-navy text-white px-6 py-2 rounded-xl text-sm font-semibold hover:bg-brand-navy transition-colors">
              ← Back to BornClock
            </a>
          </div>
        </section>
      </ToolLayout>
    );
  }

  const { user, isPremium, isInTrial, profile, loading: authLoading } = useAuth();

  const [members, setMembers] = useState<FamilyMemberExt[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [loading, setLoading] = useState(true);
  const [addError, setAddError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  // Form state
  const [form, setForm] = useState({
    name: '',
    date_of_birth: '',
    gender: 'male' as string,
    country: 'none',
    relationship: 'none',
  });

  const loadFamilyMembers = async (uid: string) => {
    try {
      const data = await getFamilyMembers(uid);
      setMembers(data);
    } catch (err) {
      console.error('getFamilyMembers error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user?.id) return;
    loadFamilyMembers(user.id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  async function handleAdd() {
    if (!user) return;
    if (!form.name.trim()) { setAddError('Please enter a name.'); return; }
    if (!form.date_of_birth) { setAddError('Please enter a date of birth.'); return; }
    setAddError(null);
    setAdding(true);

    const basePayload: Record<string, unknown> = {
      user_id: user.id,
      name: form.name.trim(),
      date_of_birth: form.date_of_birth,
      gender: form.gender === 'not_specified' ? null : (form.gender || null),
      country: form.country === 'none' ? null : (form.country || null),
    };

    // Include relationship only when user selected one
    if (form.relationship && form.relationship !== 'none') {
      basePayload.relationship = form.relationship;
    }

    const doInsert = async (payload: Record<string, unknown>) => {
      // Payload is built field-by-field above (relationship only when chosen); the cast only
      // tells TS it matches the generated family_members Insert row.
      return supabase.from('family_members').insert(payload as TablesInsert<'family_members'>).select().single();
    };

    try {
      let { data, error } = await doInsert(basePayload);

      if (error) {
        const code = (error as { code?: string }).code;
        // If relationship column doesn't exist yet (schema cache miss or undefined column),
        // retry without it so the member is still saved
        const isRelationshipSchemaError =
          basePayload.relationship !== undefined &&
          (code === '42703' ||
           error.message?.toLowerCase().includes('relationship') ||
           error.message?.toLowerCase().includes('schema cache'));

        if (isRelationshipSchemaError) {
          const { relationship: _dropped, ...payloadWithoutRel } = basePayload;
          const retry = await doInsert(payloadWithoutRel);
          data = retry.data;
          error = retry.error;
          if (!retry.error) {
            setAddError('Member added. Relationship column is pending a database migration — run it in Supabase SQL Editor to enable this field.');
          }
        }

        if (error) {
          const retryCode = (error as { code?: string }).code;
          if (retryCode === '42501') {
            setAddError('Permission error — please sign out and sign in again.');
          } else if (retryCode === '23502') {
            setAddError(`Missing required field: ${(error as { details?: string; message?: string }).details || error.message}`);
          } else if (retryCode === '23503') {
            setAddError('Invalid data — please check the fields and try again.');
          } else {
            setAddError(error.message || 'Failed to add family member. Please try again.');
          }
          return;
        }
      }

      if (data) {
        setMembers(prev => [...prev, data as FamilyMemberExt]);
        setForm({ name: '', date_of_birth: '', gender: 'male', country: 'none', relationship: 'none' });
        setShowAdd(false);
      }
    } catch (err) {
      console.error('handleAdd unexpected error:', err);
      setAddError('An unexpected error occurred. Please try again.');
    } finally {
      setAdding(false);
    }
  }

  async function handleDelete(id: string) {
    await deleteFamilyMember(id);
    setMembers(prev => prev.filter(m => m.id !== id));
  }

  // Birthday reminders: one tap turns a saved family member into an opt-in email
  // reminder (3 days before, to the account email). Ties the family list into the P3
  // notification pipeline (api/_notify.ts). Writes are the user's own rows (Rule 11).
  const [remindedIds, setRemindedIds] = useState<Set<string>>(new Set());
  async function handleRemind(m: FamilyMemberExt) {
    if (!user || !m.date_of_birth) return;
    await addReminder(
      {
        friend_name: m.name,
        friend_dob: m.date_of_birth,
        relationship: m.relationship || undefined,
        remind_days_before: 3,
        notify_email: user.email || undefined,
      },
      // Was `user.id` (a string) passed where addReminder expects { email, consent }: at runtime
      // that read as no email + consent false. `{}` keeps exactly that behaviour, type-safely.
      {},
    );
    setRemindedIds(prev => new Set(prev).add(m.id));
  }

  // Deep-link to a member's Kundli tool, prefilling the date (time/place entered there).
  function kundliHref(m: FamilyMemberExt): string {
    const age = m.date_of_birth ? calcAge(m.date_of_birth) : 99;
    const base = age <= 17 ? '/child-kundli' : '/kundali';
    return m.date_of_birth ? `${base}?dob=${encodeURIComponent(m.date_of_birth)}` : base;
  }

  const avgForecast = members.length
    ? Math.round((members.reduce((s, m) => s + (m.forecast_cache || 0), 0) / members.length) * 10) / 10
    : 0;

  const myForecast = null; // Would come from saved result

  const chartData = members.map(m => ({
    name: m.name,
    forecast: m.forecast_cache ?? 0,
    fill: barColor(m.forecast_cache ?? 0),
  }));

  const insights = members.length > 0 ? [
    `The highest forecast in your family is ${members.sort((a, b) => (b.forecast_cache ?? 0) - (a.forecast_cache ?? 0))[0].name} at ${Math.max(...members.map(m => m.forecast_cache ?? 0))} years`,
    `The average forecast in your family is ${avgForecast} years`,
    members.length > 1
      ? `Your family spans ${Math.round(Math.max(...members.map(m => m.forecast_cache ?? 0)) - Math.min(...members.map(m => m.forecast_cache ?? 0)) * 10) / 10} years between the highest and lowest forecasts`
      : null,
  ].filter(Boolean) as string[] : [];

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-brand-purple/30 border-t-transparent rounded-full mx-auto mb-3" />
          <p className="text-gray-500 text-sm">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <ToolLayout
        theme="birthday"
        testId="family-dashboard-signed-out"
        seo={<SEO title="Family Longevity Dashboard | BornClock Premium" description="Compare longevity forecasts for your family." noindex={true} />}
        breadcrumb={{ trail: [{ label: 'Answers', to: '/answers/' }], current: 'Family Dashboard' }}
        footer={{
          tagline: 'Track longevity forecasts for your whole family in one place.',
          nav: [
            { label: 'Answers', to: '/answers/' },
            { label: 'Age Calculator', to: '/age-calculator/' },
            { label: 'Birthdays', to: '/born-on/' },
            { label: 'Privacy', to: '/privacy/' },
          ],
          note: '© 2026 BornClock.',
        }}
        eyebrow="Family"
        h1="Sign In Required"
        lead={<>Please sign in to access the Family Longevity Dashboard.</>}
      >
        <section className="section">
          <div className="max-w-md mx-auto text-center py-20">
            <Lock className="w-12 h-12 text-primary mx-auto mb-4" />
            <Button asChild><Link to="/auth/">Sign In</Link></Button>
          </div>
        </section>
      </ToolLayout>
    );
  }

  if (!isPremium && !isInTrial) {
    return (
      <>
      <div className="paj"><SiteHeader /></div>
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <SEO title="Family Longevity Dashboard | BornClock Premium" description="Compare longevity forecasts for your family." noindex={true} />
        <div className="max-w-md text-center bg-white rounded-2xl p-8 shadow-sm border border-gray-200">
          <div className="text-4xl mb-4">👨‍👩‍👧</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Family Dashboard</h1>
          <p className="text-gray-500 mb-6">Track longevity forecasts for up to 10 family members. Compare results side by side. Start important conversations about health.</p>
          <Link to="/upgrade/" className="inline-block bg-brand-navy text-white px-8 py-3 rounded-xl font-semibold hover:bg-brand-navy transition-colors">
            Unlock Family Dashboard →
          </Link>
          <p className="text-xs text-gray-400 mt-3">Included in all premium plans from ₹299/month</p>
        </div>
      </div>
      </>
    );
  }

  return (
    <ToolLayout
      theme="birthday"
      testId="family-dashboard"
      seo={(
        <SEO
          title="Family Longevity Dashboard | BornClock Premium"
          description="Compare longevity forecasts for your entire family. Add family members and see who is on the healthiest path."
          noindex={true}
        />
      )}
      breadcrumb={{ trail: [{ label: 'Answers', to: '/answers/' }], current: 'Family Dashboard' }}
      footer={{
        tagline: 'Track longevity forecasts for your whole family in one place.',
        nav: [
          { label: 'Answers', to: '/answers/' },
          { label: 'Age Calculator', to: '/age-calculator/' },
          { label: 'Birthdays', to: '/born-on/' },
          { label: 'Privacy', to: '/privacy/' },
        ],
        note: '© 2026 BornClock.',
      }}
      eyebrow="Family"
      h1={(<span className="inline-flex items-center gap-2"><Users className="w-7 h-7 text-primary" />Your Family Dashboard</span>)}
      lead={<>Keep your family's birthdays, charts and longevity forecasts in one place — open a child's Kundli or set a birthday reminder in one tap.</>}
    >
      <section className="section">
        <div className="container mx-auto px-4 max-w-5xl">
        <div className="flex items-start justify-end mb-6 flex-wrap gap-4">
          <Button
            onClick={() => setShowAdd(true)}
            disabled={members.length >= MAX_MEMBERS}
            className="gap-2"
          >
            <Plus className="w-4 h-4" />
            {members.length >= MAX_MEMBERS ? 'Maximum reached (10)' : 'Add Family Member'}
          </Button>
        </div>

        {loading ? (
          <div className="text-center py-20 text-muted-foreground">Loading…</div>
        ) : members.length === 0 ? (
          <Card className="glass-card text-center py-16">
            <CardContent>
              <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h2 className="text-xl font-semibold mb-2">No family members yet</h2>
              <p className="text-muted-foreground mb-4">
                Add your first family member to start comparing longevity forecasts.
              </p>
              <Button onClick={() => setShowAdd(true)} className="gap-2">
                <Plus className="w-4 h-4" /> Add First Member
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Member cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
              {members.map(m => {
                const age = calcAge(m.date_of_birth);
                const fc = m.forecast_cache ?? 0;
                const remaining = Math.max(0, Math.round((fc - age) * 10) / 10);
                return (
                  <Card key={m.id} className="glass-card relative">
                    <button
                      onClick={() => handleDelete(m.id)}
                      className="absolute top-3 right-3 text-muted-foreground hover:text-red-500 transition-colors"
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <CardContent className="p-5">
                      <div className="text-lg font-bold text-foreground mb-0.5">{m.name}</div>
                      {m.relationship && (
                        <p className="text-xs text-brand-purple capitalize font-medium mb-1">
                          {m.relationship}
                        </p>
                      )}
                      <div className="text-sm text-muted-foreground mb-3">
                        Age {age} · {m.gender || 'Not specified'} · {m.country || 'Unknown'}
                      </div>
                      <div className={`text-4xl font-black mb-1 ${forecastColor(fc)}`}>
                        {fc}
                      </div>
                      <div className="text-xs text-muted-foreground mb-3">
                        years forecast · {remaining} years remaining
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Link
                          to={kundliHref(m)}
                          className="text-xs font-medium text-brand-purple hover:underline inline-flex items-center gap-1"
                        >
                          {age <= 17 ? "Child's Kundli" : 'Kundli'} <ArrowRight className="w-3 h-3" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleRemind(m)}
                          disabled={remindedIds.has(m.id)}
                          className="text-xs font-medium text-brand-purple hover:underline disabled:text-green-600 disabled:no-underline inline-flex items-center gap-1"
                        >
                          {remindedIds.has(m.id) ? '✓ Reminder set' : '🎂 Remind me'}
                        </button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Comparison chart */}
            <Card className="glass-card mb-8">
              <CardHeader>
                <CardTitle>Family Comparison</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={chartData} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis domain={[50, 100]} tick={{ fontSize: 12 }} width={32} />
                    <Tooltip
                      formatter={(v: number) => [`${v} yrs`, 'Forecast']}
                      contentStyle={{ fontSize: 12 }}
                    />
                    <ReferenceLine y={75} stroke={ui.slate400} strokeDasharray="4 2" label={{ value: 'Global avg', position: 'right', fontSize: 10 }} />
                    <Bar dataKey="forecast" radius={[4, 4, 0, 0]}>
                      {chartData.map((entry, i) => (
                        <rect key={i} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Insights */}
            {insights.length > 0 && (
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle>Family Health Insights</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {insights.map((insight, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm">
                      <span className="text-primary mt-0.5">•</span>
                      <span className="text-foreground">{insight}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </>
        )}
        </div>
      </section>

      {/* Add member modal */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Family Member</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Name</Label>
              <Input
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Mom"
                className="mt-1"
              />
            </div>
            <div className="space-y-1">
              <Label>Relationship</Label>
              <Select
                value={form.relationship}
                onValueChange={val => setForm(f => ({ ...f, relationship: val }))}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select relationship" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Select relationship</SelectItem>
                  <SelectItem value="mother">Mother</SelectItem>
                  <SelectItem value="father">Father</SelectItem>
                  <SelectItem value="wife">Wife</SelectItem>
                  <SelectItem value="husband">Husband</SelectItem>
                  <SelectItem value="sister">Sister</SelectItem>
                  <SelectItem value="brother">Brother</SelectItem>
                  <SelectItem value="daughter">Daughter</SelectItem>
                  <SelectItem value="son">Son</SelectItem>
                  <SelectItem value="grandmother">Grandmother</SelectItem>
                  <SelectItem value="grandfather">Grandfather</SelectItem>
                  <SelectItem value="friend">Friend</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Date of Birth</Label>
              <DobInput label="" onValidChange={d => setForm(f => ({ ...f, date_of_birth: d ? toISODate(d) : '' }))} />
            </div>
            <div>
              <Label>Gender</Label>
              <Select
                value={form.gender}
                onValueChange={v => setForm(f => ({ ...f, gender: v }))}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="not_specified">Prefer not to say</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Country</Label>
              <Select
                value={form.country}
                onValueChange={v => setForm(f => ({ ...f, country: v }))}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select country…" />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  <SelectItem value="none">Select country…</SelectItem>
                  {QUIZ_COUNTRIES.map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {addError && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                ⚠️ {addError}
              </div>
            )}
            <div className="flex gap-3 pt-2">
              <Button onClick={handleAdd} disabled={adding || !form.name || !form.date_of_birth} className="flex-1">
                {adding ? 'Adding...' : 'Add Member'}
              </Button>
              <Button variant="outline" onClick={() => { setShowAdd(false); setAddError(null); }} className="flex-1">
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </ToolLayout>
  );
}

export default function FamilyDashboard() {
  return (
    <FamilyErrorBoundary>
      <FamilyDashboardInner />
    </FamilyErrorBoundary>
  );
}
