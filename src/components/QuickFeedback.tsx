/**
 * Dec 2026 — "How was this?" box on result pages: 5 stars + one optional comment.
 * No account needed and nothing stored on the device except a "already answered" flag.
 * Saved by POST /api/feedback (api/feedback.ts) and shown in Admin → Analytics → Feedback.
 */
import { useState } from 'react';
import { Star } from 'lucide-react';

type Tool = 'kundali' | 'match' | 'astrologer' | 'panchang' | 'numerology' | 'report' | 'other';
const KEY = (tool: string) => `bc_fb_${tool}`;
const alreadyDone = (tool: string) => { try { return localStorage.getItem(KEY(tool)) === '1'; } catch { return false; } };

export function QuickFeedback({ tool, lang = 'en' }: { tool: Tool; lang?: 'en' | 'hi' }) {
  const hi = lang === 'hi';
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done'>(() => (alreadyDone(tool) ? 'done' : 'idle'));
  const [fresh, setFresh] = useState(false);

  if (state === 'done' && !fresh) return null; // answered on an earlier visit
  if (state === 'done') {
    return (
      <div data-testid="quick-feedback-thanks" className="rounded-lg border border-emerald-500/50 bg-emerald-50 text-emerald-950 p-3 text-sm" style={{ marginTop: 16 }}>
        {hi ? 'धन्यवाद! आपकी राय हमें इसे बेहतर बनाने में मदद करेगी।' : 'Thank you! Your feedback helps us make this better.'}
      </div>
    );
  }

  const send = async () => {
    if (!rating || state === 'sending') return;
    setState('sending');
    try {
      await fetch('/api/feedback', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
        body: JSON.stringify({ rating, comment, tool, lang, page: window.location.pathname }),
      });
    } catch { /* best effort */ }
    try { localStorage.setItem(KEY(tool), '1'); } catch { /* private mode */ }
    setFresh(true); setState('done');
  };

  return (
    <div data-testid="quick-feedback" className="rounded-lg border border-border bg-muted/40 p-3 text-sm" style={{ marginTop: 16 }}>
      <p className="font-semibold">{hi ? 'यह आपको कैसा लगा?' : 'How was this for you?'}</p>
      <div role="radiogroup" aria-label={hi ? 'रेटिंग' : 'Rating'} className="flex gap-1" style={{ marginTop: 6 }}>
        {[1, 2, 3, 4, 5].map(n => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} data-testid={`quick-feedback-star-${n}`}
            aria-label={hi ? `${n} स्टार` : `${n} star${n > 1 ? 's' : ''}`}
            onClick={() => setRating(n)} onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)}
            className="p-1 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500" style={{ minWidth: 40, minHeight: 40 }}>
            <Star className={`w-7 h-7 ${(hover || rating) >= n ? 'fill-amber-500 text-amber-700' : 'fill-none text-gray-500'}`} />
          </button>
        ))}
      </div>
      {rating > 0 && (
        <>
          <label htmlFor={`qf-${tool}`} className="block" style={{ marginTop: 8 }}>
            {rating >= 4 ? (hi ? 'सबसे अच्छा क्या लगा? (ज़रूरी नहीं)' : 'What did you like most? (optional)')
              : (hi ? 'क्या ठीक नहीं लगा या क्या कमी रही? (ज़रूरी नहीं)' : 'What was wrong or missing? (optional)')}
          </label>
          <textarea id={`qf-${tool}`} data-testid="quick-feedback-comment" value={comment} maxLength={500} rows={2}
            onChange={e => setComment(e.target.value)} className="w-full border rounded px-2 py-1 bg-background text-foreground" style={{ marginTop: 4 }} />
          <p className="text-xs text-muted-foreground" style={{ marginTop: 2 }}>
            {hi ? 'गुमनाम रहता है — कृपया नाम, फ़ोन या जन्म-विवरण न लिखें।' : 'Anonymous — please don’t include names, phone numbers or birth details.'}
          </p>
          <button type="button" data-testid="quick-feedback-send" onClick={() => { void send(); }} disabled={state === 'sending'}
            className="rounded bg-primary text-primary-foreground px-4 py-2 font-semibold disabled:opacity-60" style={{ marginTop: 8 }}>
            {state === 'sending' ? (hi ? 'भेज रहे हैं…' : 'Sending…') : (hi ? 'राय भेजें' : 'Send feedback')}
          </button>
        </>
      )}
    </div>
  );
}
