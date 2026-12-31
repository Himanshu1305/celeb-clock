import { describe, it, expect } from 'vitest';
import { computeFunnel, ANON_FUNNEL_STAGES } from '../analytics/funnel';
import { paidAmount, kindOfSlug, questionsOf, isChatPack } from '../kundliReportPrice';

describe('cookie-free funnel stages', () => {
  it('counts visitor-days per stage across tools and offers', () => {
    const ev = (s: string, n: string) => ({ event_type: 'funnel_anon', event_name: n, session_id: s });
    const f = computeFunnel([
      ev('a', 'visit'), ev('b', 'visit'), ev('c', 'visit'), ev('d', 'visit'),
      ev('a', 'chat_asked'), ev('b', 'chart_generated'), ev('c', 'match_generated'),
      ev('a', 'paywall_viewed'), ev('b', 'report_preview_viewed'),
      ev('a', 'paywall_opened'), ev('a', 'checkout_opened'), ev('a', 'purchase_completed'),
      { event_type: 'funnel', event_name: 'purchase_completed', session_id: 'z' },
    ], ANON_FUNNEL_STAGES);
    // Dec 2026: a preview that only LOADED (b) is no longer 'saw the offer'; sign-up and delivery are their own steps.
    expect(f.map(s => s.sessions)).toEqual([4, 3, 1, 1, 1, 1, 1, 0]);
    expect(f.find(s => s.key === 'purchase_completed')!.pctOfTop).toBe(25);
  });
});

describe('starter chat pack pricing', () => {
  it('₹49 / $1.49 for 10 questions, own slug prefix, counted as a chat pack', () => {
    expect(paidAmount('chat_pack_mini', 'INR')).toBe(4900);
    expect(paidAmount('chat_pack_mini', 'USD')).toBe(149);
    expect(questionsOf('chat_pack_mini')).toBe(10);
    expect(questionsOf('chat_pack')).toBe(30);
    expect(kindOfSlug('cmabcdefghij12')).toBe('chat_pack_mini');
    expect(isChatPack('chat_pack_mini')).toBe(true);
    expect(isChatPack('kundli_report')).toBe(false);
  });
});
