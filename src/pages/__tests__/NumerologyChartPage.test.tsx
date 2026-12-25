// @vitest-environment jsdom
// /numerology-chart (Dec 2026) and the lucky profile on the shared numerology calculator.
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import NumerologyChartPage from '../NumerologyChartPage';
import { NumerologyCalculator } from '@/components/numerology/NumerologyCalculator';

afterEach(cleanup);
const wrap = (el: JSX.Element) => render(<HelmetProvider><MemoryRouter>{el}</MemoryRouter></HelmetProvider>);

describe('/numerology-chart', () => {
  it('shows every section for Rahul Sharma, 15 Aug 1995 with the Prokerala-matched numbers', async () => {
    const { getByTestId, container } = wrap(<NumerologyChartPage />);
    fireEvent.change(getByTestId('nc-name'), { target: { value: 'Rahul Sharma' } });
    fireEvent.change(getByTestId('nc-dob'), { target: { value: '1995-08-15' } });
    await waitFor(() => expect(getByTestId('nc-results')).toBeTruthy());
    const num = (id: string) => getByTestId(id).querySelector('.text-3xl')!.textContent;
    expect(num('nc-core-lifePath')).toBe('2');
    expect(num('nc-core-expression')).toBe('3');
    expect(num('nc-core-balance')).toBe('1');
    const pin = [...getByTestId('nc-pinnacles').querySelectorAll('tbody tr td:nth-child(2)')].map(t => t.textContent);
    expect(pin).toEqual(['5', '3', '8', '5']);
    const chal = [...getByTestId('nc-challenges').querySelectorAll('tbody tr td:nth-child(2)')].map(t => t.textContent);
    expect(chal).toEqual(['2', '0', '2', '2']);
    expect(getByTestId('nc-indian').textContent).toContain('6');
    expect(getByTestId('nc-lucky').textContent).toContain('Venus');
    expect(container.textContent).not.toMatch(/undefined|NaN/);
  });
});

describe('lucky profile on the numerology calculator', () => {
  it('English: Mulank 6 → Venus, Friday, favourable numbers 3, 9', () => {
    const { getByTestId } = wrap(<NumerologyCalculator />);
    fireEvent.change(getByTestId('num-dob'), { target: { value: '1995-08-15' } });
    const t = getByTestId('num-lucky').textContent!;
    expect(t).toContain('Mulank 6');
    expect(t).toContain('Venus');
    expect(t).toContain('Friday, Tuesday, Thursday');
    expect(t).toContain('3, 9');
  });
  it('Hindi: मूलांक 6 → शुक्र, शुक्रवार', () => {
    const { getByTestId } = wrap(<NumerologyCalculator lang="hi" />);
    fireEvent.change(getByTestId('num-dob'), { target: { value: '1995-08-15' } });
    const t = getByTestId('num-lucky').textContent!;
    expect(t).toContain('मूलांक 6');
    expect(t).toContain('शुक्र');
    expect(t).toContain('शुक्रवार');
  });
});
