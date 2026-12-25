import { describe, it, expect } from 'vitest';
import { GET } from '../../../../api/kundali-match';
import { buildMatchChatContext, scanMatchReply } from '../matchChatFacts';
import { buildMatchContextFor } from '../../../../api/vedic-chat';

const Q = 'yA=1995&mA=8&dA=15&hA=10&minA=30&latA=28.6139&lonA=77.209&yB=1997&mB=3&dB=22&hB=6&minB=15&latB=19.076&lonB=72.8777&groom=A';

describe('match-mode chat facts (Dec 2026)', () => {
  it('Test A + Test B → the same numbers the match page shows', async () => {
    const m = await (await (GET as any)(new Request('http://x/api/kundali-match?' + Q))).json();
    const ctx = buildMatchChatContext(m, { a: 'Test A', b: 'Test B' });
    expect(ctx.block).toContain('25.5/36');
    expect(ctx.block).toContain('Bhakoot 0/7');
    expect(ctx.block).toMatch(/Bhakoot Dosha present but CANCELLED/);
    expect(ctx.block).toContain('February 2031');
    expect(ctx.monthYears).toContain('February 2031');
    expect(ctx.block).toMatch(/Test A \(Person A\) is the groom/);
  }, 60000);

  it('buildMatchContextFor computes via /api/kundali-match and adds the partner Dasha', async () => {
    const birth = { y: 1995, m: 8, d: 15, h: 10, min: 30, lat: 28.6139, lon: 77.209 };
    const partner = { y: 1997, m: 3, d: 22, h: 6, min: 15, lat: 19.076, lon: 72.8777 };
    const ctx = await buildMatchContextFor(birth, partner, 'A', { a: 'Test A', b: 'Test B' });
    expect(ctx?.block).toContain('25.5/36');
    expect(ctx?.block).toMatch(/Test B \(Person B\) is running: \w+ main period/);
  }, 60000);

  it('rejects divorce / separation talk in match mode', () => {
    expect(scanMatchReply('There is a risk of divorce later.')).toEqual(['divorce']);
    expect(scanMatchReply('A calm, steady pairing.')).toEqual([]);
  });

  it('minor couple → no marriage timing in the facts', () => {
    const ctx = buildMatchChatContext({ gunaMilan: { total: 20, kootas: [], doshas: [] }, warnings: { minor: true }, timing: { overlaps: [{ range: 'February 2031 to October 2031' }] } });
    expect(ctx.block).toMatch(/under 18: give NO marriage timing/);
    expect(ctx.block).not.toContain('February 2031');
  });
});

import { buildChatReply } from '../../../../api/vedic-chat';
import { calculateBirthChart } from '../calculateBirthChart';
import { extractReadingFacts } from '../readingPrompts';

describe('buildChatReply in match mode', () => {
  it('a reply that talks about divorce is retried and never shown', async () => {
    const chart: any = await calculateBirthChart({ year: 1995, month: 8, day: 15, hour: 10, minute: 30, latitude: 28.6139, longitude: 77.209, timezoneOffset: 5.5 } as any);
    const facts = extractReadingFacts(chart, new Date('2026-12-25T06:00:00Z'), { ageYears: 31 });
    const ctx = buildMatchChatContext({ gunaMilan: { total: 25.5, compatibility: 'Good', kootas: [], doshas: [] }, timing: { overlaps: [] } });
    let calls = 0; let sawBlock = false;
    const gen = async (sys: string) => { calls++; sawBlock = sys.includes('MATCH FACTS'); return 'This pairing could end in divorce.'; };
    const out: any = await buildChatReply(facts, [], 'Is this a good match?', gen, undefined, undefined, undefined, ctx);
    expect(sawBlock).toBe(true);
    expect(calls).toBe(3);
    expect(out.reply).not.toMatch(/divorce/i);
    expect(out.redFlags).toContain('match:divorce');
  }, 60000);
});
