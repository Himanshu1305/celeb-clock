/**
 * Dec 2026: the chat's MONTH-BY-MONTH TIMELINE + house lordships (chatTimeline.ts) and the
 * NEXT-line splitter. Test A (15 Aug 1995, 10:30 IST, New Delhi) is the comparison-page chart;
 * the dates below were cross-checked against an independent tool on 24 Dec 2026.
 */
import { describe, it, expect } from 'vitest';
import { calculateBirthChart } from '../calculateBirthChart';
import { chatTimelineBlock, planetLines, housesRuled } from '../chatTimeline';
import { splitSuggestions } from '../chatGuardrails';

const chartP = calculateBirthChart({ year: 1995, month: 8, day: 15, hour: 10, minute: 30, latitude: 28.6139, longitude: 77.209, timezoneOffset: 5.5 } as any);
const NOW = new Date('2026-12-24T06:00:00Z');

describe('chat timeline (Test A)', () => {
  it('house lordships from a Kanya Lagna', () => {
    expect(housesRuled('Mercury', 5)).toEqual([1, 10]);
    expect(housesRuled('Venus', 5)).toEqual([2, 9]);
    expect(housesRuled('Saturn', 5)).toEqual([5, 6]);
  });
  it('planet lines carry lordship, vargottama and combust', async () => {
    const lines = planetLines(await chartP);
    const mer = lines.find(l => l.startsWith('Mercury'))!;
    expect(mer).toMatch(/12th house/); expect(mer).toMatch(/rules your 1st .* and 10th/); expect(mer).toMatch(/vargottama/);
    expect(lines.find(l => l.startsWith('Venus'))).toMatch(/combust/);
  });
  it('exact Dasha and transit dates', async () => {
    const { block, monthYears } = chatTimelineBlock(await chartP, NOW);
    for (const s of [
      'Mercury Antardasha: 1 February 2025 to 3 December 2027',
      'Rahu Pratyantardasha: 1 September 2026 to 4 February 2027',
      '4 February 2027 to 22 June 2027: Jupiter Pratyantardasha',
      '22 June 2027 to 3 December 2027: Saturn Pratyantardasha',
      '25 January 2027: Jupiter moves into Karka — your 11th house',
      '3 June 2027: Saturn moves into Mesha',
      '26 November 2027: Jupiter moves into Kanya',
    ]) expect(block).toContain(s);
    expect(monthYears).toContain('June 2027');
  });
});

describe('splitSuggestions', () => {
  it('splits the NEXT line into up to 3 chips', () => {
    const r = splitSuggestions('**Yes — the chart favours it.**\nMore text.\n\nNEXT: When will my income rise? | What should I avoid in 2027? | Is a partner good for me? | extra');
    expect(r.reply).toBe('**Yes — the chart favours it.**\nMore text.');
    expect(r.suggestions).toEqual(['When will my income rise?', 'What should I avoid in 2027?', 'Is a partner good for me?']);
  });
  it('no NEXT line → reply unchanged, no chips', () => {
    expect(splitSuggestions('Hello there.')).toEqual({ reply: 'Hello there.', suggestions: [] });
  });
});
