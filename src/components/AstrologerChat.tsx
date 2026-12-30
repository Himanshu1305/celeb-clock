/**
 * AI astrologer chat (Part F). Renders the conversation and enforces the daily
 * rate limit client-side. Conversation is session-only (React state) — never
 * persisted. Requires a saved birth profile (passed in); the page handles the
 * no-profile case. Paid tier is stubbed to 'free' this session (no payment
 * system) — the rate-limit module supports both tiers and is unit-tested.
 */
import { usePageLang } from '@/lib/lang/pref';
import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Send, Bot } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { SavedBirthProfile } from '@/services/savedProfile';
import { sendChatMessage, type ChatTurn, type ChatMatchContext } from '@/services/chatService';
import { getStatus, commitQuestion, type Tier } from '@/lib/vedic/rateLimit';
import { ChatPackOffer } from '@/components/vedic/ChatPackOffer';
import { funnelBeacon } from '@/lib/analytics/funnelBeacon';

const SUGGESTIONS = [
  'What does my career look like this year?',
  'What does my chart say about my relationships?',
  'What is this current planetary period about for me?',
  'What should I focus on right now?',
];

// Dec 2026: starter questions in "Ask the AI about this match" mode.
const MATCH_SUGGESTIONS = [
  'Is this a good match for marriage?',
  'What should we watch out for?',
  'When is a good time for us to marry?',
];

// Dec 2026: the chat's own wording in Hindi, for Hindi pages and readers who chose Hindi.
const SUGGESTIONS_HI = ['इस साल मेरा करियर कैसा रहेगा?', 'मेरी कुंडली रिश्तों के बारे में क्या कहती है?', 'अभी चल रही दशा मेरे लिए क्या लाई है?', 'अभी मुझे किस बात पर ध्यान देना चाहिए?'];
const MATCH_SUGGESTIONS_HI = ['क्या यह जोड़ी शादी के लिए ठीक है?', 'हमें किन बातों का ध्यान रखना चाहिए?', 'हमारी शादी के लिए अच्छा समय कब है?'];

interface Msg { role: 'user' | 'astrologer'; text: string; kind?: 'crisis' | 'health' | 'normal'; suggestions?: string[] }

export function AstrologerChat(
  { profile, tier: baseTier = 'free', isAdmin = false, accessToken = null, match }:
  { profile: SavedBirthProfile; tier?: Tier; isAdmin?: boolean; accessToken?: string | null; match?: ChatMatchContext },
) {
  // Part N: a verified admin uses the unlimited 'admin' tier. This client flag only
  // affects the local UI/counter — the REAL grant is the server verifying the JWT we
  // send below. A non-admin flipping this in dev tools gains nothing: the server
  // still caps them (and the local counter was never a real boundary anyway).
  const hi = usePageLang(['hi']) === 'hi';
  const tier: Tier = isAdmin ? 'admin' : baseTier;
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [remaining, setRemaining] = useState<number>(() => getStatus(tier).remaining);
  const [limitMsg, setLimitMsg] = useState<string | null>(null);
  // Dec 2026: the server's durable counts (today's allowance + paid pack questions).
  const [packLeft, setPackLeft] = useState<number>(0);
  const refreshQuota = () => {
    if (isAdmin) return;
    fetch('/api/chat-quota', { headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {} })
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (!d) return; if (typeof d.dailyLeft === 'number') setRemaining(d.dailyLeft); if (typeof d.packLeft === 'number') setPackLeft(d.packLeft); })
      .catch(() => {});
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { refreshQuota(); }, [accessToken, isAdmin]);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, loading]);
  useEffect(() => { setRemaining(getStatus(tier).remaining); }, [tier]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || loading) return;
    funnelBeacon('chat_asked');

    // The SERVER decides (durable daily count + paid packs); the local count is only a hint.
    const status = getStatus(tier);

    const history: ChatTurn[] = messages.map(m => ({ role: m.role, text: m.text }));
    setMessages(prev => [...prev, { role: 'user', text: q }]);
    setInput('');
    setLoading(true);
    setLimitMsg(null);

    const res = await sendChatMessage(profile, history, q, tier, status.used, accessToken, match);
    const kind: Msg['kind'] = res.crisis ? 'crisis' : res.healthRedirect ? 'health' : 'normal';
    setMessages(prev => [...prev, { role: 'astrologer', text: res.reply, kind, suggestions: Array.isArray(res.suggestions) ? res.suggestions.slice(0, 3) : undefined }]);

    // Only a genuine astrology answer counts against the daily limit — crisis,
    // health redirects, rate-limit notices and failures never consume a question.
    if (!res.crisis && !res.healthRedirect && !res.rateLimited && !res.degraded && !res.error) {
      const local = commitQuestion(tier).remaining;
      setRemaining(typeof res.remaining === 'number' ? res.remaining : local);
      if (typeof res.packRemaining === 'number') setPackLeft(res.packRemaining);
    }
    if (res.rateLimited) setLimitMsg(res.reply);
    setLoading(false);
  }

  return (
    <div data-testid="astrologer-chat" className="rounded-2xl border bg-white dark:bg-card shadow-sm overflow-hidden">
      <div className="p-4 border-b bg-gradient-to-r from-brand-purple/10 to-brand-purple/10 dark:from-brand-purple/20 dark:to-brand-purple/20">
        <div className="flex items-center gap-2 mb-1">
          <Bot className="w-5 h-5 text-brand-purple" />
          <h3 className="font-semibold text-foreground">{match ? (hi ? 'इस जोड़ी के बारे में AI ज्योतिषी से पूछें' : 'Ask the AI astrologer about this match') : (hi ? 'आपका अपना ज्योतिषी' : 'Your Personal Astrologer')}</h3>
        </div>
        <p className="text-sm text-muted-foreground">
          {match
            ? (hi ? `जवाब दोनों कुंडलियों और ऊपर के मिलान नतीजों से बनते हैं (${match.names?.a || 'पहला व्यक्ति'} और ${match.names?.b || 'दूसरा व्यक्ति'})। सिर्फ़ आप देख सकते हैं।`
                  : `Answers use both charts and the match results above (${match.names?.a || 'Person A'} and ${match.names?.b || 'Person B'}). Private to you.`)
            : hi ? <>अपने जीवन के बारे में पूछें — जवाब आपकी अपनी जन्म कुंडली से ({profile.city?.name})। सिर्फ़ आप देख सकते हैं।</>
                 : <>Ask about your life — grounded in your own birth chart ({profile.city?.name}). Private to you.</>}
        </p>
        <span data-testid="astrologer-remaining" className="inline-block text-xs text-brand-purple mt-1 bg-brand-purple/10 px-2 py-0.5 rounded-full">
          {isAdmin ? '∞ Unlimited (admin / testing mode)'
            : hi ? `आज ${remaining} सवाल बचे हैं${packLeft > 0 ? ` · पैक में ${packLeft}` : ''}`
            : `${remaining} question${remaining === 1 ? '' : 's'} left today${packLeft > 0 ? ` · ${packLeft} in your pack` : ''}`}
        </span>
      </div>

      <div className="max-h-[70vh] min-h-[16rem] overflow-y-auto p-4 space-y-3 flex flex-col">
        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground text-center mb-2">{hi ? 'इनमें से कोई पूछकर देखें:' : 'Try one of these:'}</p>
            <div className="flex flex-wrap gap-2 justify-center">
              {(match ? (hi ? MATCH_SUGGESTIONS_HI : MATCH_SUGGESTIONS) : (hi ? SUGGESTIONS_HI : SUGGESTIONS)).map(s => (
                <button key={s} data-testid="astrologer-suggestion" onClick={() => send(s)}
                        className="text-xs px-3 py-1.5 rounded-full bg-brand-purple/10 text-brand-purple hover:bg-brand-purple/10">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div data-testid={m.role === 'user' ? 'astrologer-msg-user' : 'astrologer-msg-bot'}
                 data-crisis={m.role === 'astrologer' && m.kind === 'crisis' ? 'true' : undefined}
                 className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                   m.role === 'user' ? 'bg-brand-navy text-white rounded-br-sm'
                   : m.kind === 'crisis' ? 'bg-amber-50 border border-amber-200 text-amber-900 rounded-bl-sm'
                   : 'bg-gray-100 dark:bg-muted text-foreground rounded-bl-sm'}`}>
              {m.role === 'astrologer'
                ? <ReactMarkdown components={{
                    p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                    ul: ({ children }) => <ul className="list-disc pl-5 mb-2 space-y-1 whitespace-normal">{children}</ul>,
                    ol: ({ children }) => <ol className="list-decimal pl-5 mb-2 space-y-1 whitespace-normal">{children}</ol>,
                    strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
                  }}>{m.text}</ReactMarkdown>
                : m.text}
            </div>
          </div>
        ))}

        {/* Dec 2026: follow-up questions the astrologer suggested after its latest answer. */}
        {!loading && (() => {
          const last = messages[messages.length - 1];
          if (!last || last.role !== 'astrologer' || !last.suggestions?.length) return null;
          return (
            <div className="flex flex-col items-start gap-1.5" data-testid="astrologer-next">
              <span className="text-xs text-muted-foreground">{hi ? 'आगे पूछें' : 'Ask next'}</span>
              {last.suggestions.map(q => (
                <button key={q} type="button" data-testid="astrologer-next-q" onClick={() => send(q)}
                        className="text-left text-xs px-3 py-1.5 rounded-full border border-brand-purple/30 text-brand-purple hover:bg-brand-purple/10">
                  {q} →
                </button>
              ))}
            </div>
          );
        })()}

        {loading && (
          <div className="flex justify-start">
            <div data-testid="astrologer-loading" className="bg-gray-100 dark:bg-muted px-4 py-3 rounded-2xl rounded-bl-sm">
              <span className="flex gap-1">
                <span className="w-1.5 h-1.5 bg-brand-navy rounded-full animate-bounce" />
                <span className="w-1.5 h-1.5 bg-brand-navy rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-brand-navy rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </span>
            </div>
          </div>
        )}

        {limitMsg && <p data-testid="astrologer-ratelimit" className="text-center text-sm text-amber-700">{limitMsg}</p>}
        {limitMsg && !isAdmin && <ChatPackOffer lang={hi ? 'hi' : 'en'} onBought={() => { setLimitMsg(null); refreshQuota(); }} />}
        <div ref={bottomRef} />
      </div>

      <div className="p-3 border-t">
        <form onSubmit={e => { e.preventDefault(); send(input); }} className="flex gap-2">
          <Input data-testid="astrologer-input" value={input} onChange={e => setInput(e.target.value)}
                 placeholder={hi ? 'अपने ज्योतिषी से कुछ भी पूछें…' : 'Ask your astrologer anything…'} disabled={loading} className="flex-1 text-sm" />
          <Button data-testid="astrologer-send" type="submit" size="icon" disabled={loading || !input.trim()}
                  className="bg-brand-navy hover:bg-brand-navy text-white">
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}

export default AstrologerChat;
