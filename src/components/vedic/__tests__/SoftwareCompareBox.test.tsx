// @vitest-environment jsdom
/** Dec 2026 — "Comparing with other software?" box on /kundali. */
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { SoftwareCompareBox, compareRows } from '../SoftwareCompareBox';

afterEach(cleanup);
const base: any = { lagna: { sign: 'Kanya', signIndex: 6, degrees: 28.47 }, planets: [], ayanamsaValueDeg: 23.785,
  birthTimezone: { timezone: 'Asia/Kolkata', utcOffsetLabel: 'UTC+05:30' } };

describe('SoftwareCompareBox', () => {
  it('lists the exact settings: Lahiri value at birth, mean node, whole-sign houses, time zone', () => {
    const rows = compareRows(base);
    expect(rows[0].value).toMatch(/^Lahiri \(Chitrapaksha\).*23°47′06″ at your birth$/);
    expect(rows[1].value).toBe('Mean node');
    expect(rows.find(r => r.label === 'Time zone')!.value).toBe('Asia/Kolkata (UTC+05:30)');
  });
  it('switches to the true node and to Hindi', () => {
    expect(compareRows({ ...base, nodeMethod: 'true' }, 'hi')[1].value).toBe('सही (true node)');
    const ui = render(<SoftwareCompareBox data={base} lang="hi" />);
    expect(ui.getByTestId('kundali-compare-box').textContent).toMatch(/दूसरे सॉफ़्टवेयर से मिला रहे हैं\?/);
  });
});
