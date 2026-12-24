import { describe, it, expect } from 'vitest';
import { plainWords, plainReading } from '../plainWords';
import { abbr } from '../chartGeometry';

// Real sentences from the 23 Dec 2026 family-test readings.
describe('plainWords — jargon safety net', () => {
  it('rewrites Kendra/Trikona energies', () => {
    const t = plainWords('A moderate Raj Yoga forms here as Kendra and Trikona energies blend between Jupiter and Saturn.');
    expect(t).not.toMatch(/Kendra|Trikona|energies/);
    expect(t).toContain('the houses of stability and the houses of luck');
  });
  it('removes "indicative strength"', () => {
    expect(plainWords('Saturn sits firmly in your 4th house in Kanya, possessing a strong indicative strength and governing your 9th house.'))
      .toBe('Saturn sits firmly in your 4th house in Kanya, which is strong and governing your 9th house.');
    expect(plainWords('Venus sits strong in Vrishabha, carrying indicative strength that supports personal grace.')).not.toMatch(/indicative/);
    expect(plainWords('As one indicative classical method, your Shashtiamsa shows the Moon in Kumbha.')).toBe('As one classical method, your Shashtiamsa shows the Moon in Kumbha.');
  });
  it('drops "as an indicative strength" cleanly', () => {
    expect(plainWords('Saturn, which sits strong in your 4th house in Kanya as an indicative strength. This Saturn placement helps.'))
      .toBe('Saturn, which sits strong in your 4th house in Kanya. This Saturn placement helps.');
  });
  it('rewrites geometrically common / activation window / structural feature', () => {
    expect(plainWords('a moderate Budha-Aditya Yoga, an arrangement that is geometrically common yet supports clarity')).toContain('fairly common');
    expect(plainWords('your next upcoming activation window is your Mercury Antardasha')).toBe('your next important period is your Mercury Antardasha');
    expect(plainWords('On the near horizon, your next major activation is the Mercury Antardasha')).toBe('On the near horizon, your next important period is the Mercury Antardasha');
    expect(plainWords('which is a structural chart feature with no start or end date')).toContain('lifelong feature of your chart');
  });
  it('leaves plain text and real placements alone', () => {
    const s = 'Your 10th house of career is Simha, ruled by the Sun in Mesha in your 6th house.';
    expect(plainWords(s)).toBe(s);
    expect(plainReading({ career: s, n: 3 } as any)).toEqual({ career: s, n: 3 });
  });
});

describe('plainWords keeps paragraphs and lists', () => {
  it('never collapses newlines', () => {
    const t = '**Yes.**\n\n- one\n- two\n\nWhy:  more';
    expect(plainWords(t)).toBe('**Yes.**\n\n- one\n- two\n\nWhy: more');
  });
});

describe('Hindi chart labels', () => {
  it('uses the same short forms as the Hindi legend', () => {
    expect(['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'].map(n => abbr(n, 'hi')).join(' '))
      .toBe('सू चं मं बु गु शु श रा के');
    expect(abbr('Sun')).toBe('Su');
  });
});
