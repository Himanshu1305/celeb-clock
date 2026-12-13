/**
 * Dec 2026 launch-readiness audit — regression tests for the fixes that came out of it:
 *  - yearly forecasts must not repeat word-for-word when one sub-period spans the years;
 *  - "upcoming" timing windows are capped to the next 10 years (far ones flagged);
 *  - no "June 2029 to June 2029" ranges;
 *  - Manglik shows ONE net verdict with its reason, everywhere it is summarised.
 */
import { describe, it, expect } from 'vitest';
import { calculateBirthChart } from '../calculateBirthChart';
import { buildPeriodForecast } from '../periodForecast';
import { buildTimingFacts, formatWindowRange, TIMING_HORIZON_YEARS, type ActivationWindow } from '../yogaTiming';
import { findingsFromKundali } from '../remedies/findings';
import { extractReadingFacts, buildReadingUserPrompt } from '../readingPrompts';

const NOW = new Date(Date.UTC(2026, 11, 13));
// Audit test birth: 15 Aug 1990, 10:30 IST, New Delhi — Jupiter MD, Venus AD (Oct 2026 – Jun 2029).
const auditChart = () => calculateBirthChart(
  { year: 1990, month: 8, day: 15, hour: 10, minute: 30, latitude: 28.6139, longitude: 77.209, timezoneOffset: 5.5 },
  { refDate: NOW },
);

describe('period forecast varies year to year', () => {
  it('the three yearly leads are all different for a chart whose Antardasha spans them', async () => {
    const c = await auditChart();
    const f = buildPeriodForecast(c.dashaTimeline!, c.lagna.rashiIndex, NOW.getTime());
    const bodies = f.yearly.map(p => p.lead.replace(/^[^:]+:/, ''));
    expect(new Set(bodies).size).toBe(3);
  });
});

describe('timing windows stay within the horizon', () => {
  it('no surfaced upcoming window starts more than 10 years out unless flagged far', async () => {
    const c = await auditChart();
    const t = buildTimingFacts(c, NOW);
    const limit = NOW.getTime() + TIMING_HORIZON_YEARS * 365.2425 * 864e5;
    for (const cat of t.categories) {
      for (const w of cat.upcoming) {
        if (w.status === 'upcoming' && new Date(w.start).getTime() > limit) expect(w.far).toBe(true);
      }
      // A far window is only ever surfaced alone (nothing nearer existed).
      if (cat.upcoming.some(w => w.far)) expect(cat.upcoming).toHaveLength(1);
    }
    const career = t.categories.find(c2 => c2.key === 'career')!;
    expect(career.upcoming.some(w => w.range.includes('2053'))).toBe(false);
  });
  it('a same-month range prints once', () => {
    const w = { start: '2029-06-03T00:00:00Z', end: '2029-06-21T00:00:00Z' } as ActivationWindow;
    expect(formatWindowRange(w)).toBe('June 2029');
  });
});

describe('Manglik: one net verdict', () => {
  it('the findings card states the cancellation and its reason', async () => {
    const c = await auditChart();
    const md = c.doshas.mangalDosha;
    expect(md.hasDosha && md.cancelled).toBe(true); // Mars in own sign (Aries)
    const label = findingsFromKundali({ doshas: { mangalDosha: md } } as never).find(f => f.key === 'manglik')!.label.en;
    expect(label).toMatch(/cancelled in your chart: Mars is in its own sign/);
    expect(label).not.toMatch(/classically cancelled in your chart$/);
  });
  it('the AI reading receives the cancellation', async () => {
    const c = await auditChart();
    const facts = extractReadingFacts(c, NOW);
    expect(facts.doshas.mangal.cancelled).toBe(true);
    expect(facts.doshas.mangal.cancellations?.join(' ')).toMatch(/own sign/);
    expect(buildReadingUserPrompt(facts)).toMatch(/CLASSICALLY CANCELLED because Mars is in its own sign/);
  });
});

import { softenInvestWording, scanForRedFlags } from '../readingPrompts';
describe('reading: everyday "invest" is rewritten, not a reason to drop the reading', () => {
  it('rewrites every form and leaves nothing for the scanner', () => {
    const t = 'Invest time in friends. Investing in skills helps; your investments of effort and invested care matter, and she invests well. A real investment.';
    const out = softenInvestWording(t);
    expect(out).toBe('Put time in friends. Putting effort into skills helps; your commitments of effort and committed care matter, and she puts well. A real commitment.');
    expect(scanForRedFlags(out)).not.toContain('invest');
  });
  it('other red flags still stand', () => {
    expect(scanForRedFlags(softenInvestWording('You must buy gold.'))).toEqual(expect.arrayContaining(['must', 'buy']));
  });
});

describe('dosha timing: no far windows when a near one exists', () => {
  it('audit chart Mangal timing lists only windows inside 10 years', async () => {
    const c = await auditChart();
    const t = buildTimingFacts(c, NOW);
    for (const d of t.doshaTiming) {
      if (d.windows.some(w => !w.far)) expect(d.windows.every(w => !w.far)).toBe(true);
    }
  });
});
