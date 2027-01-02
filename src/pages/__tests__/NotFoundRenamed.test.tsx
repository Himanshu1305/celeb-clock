// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import NotFound from '../NotFound';

const Here = () => { const l = useLocation(); return <p data-testid="at">{l.pathname + l.search}</p>; };
const at = (p: string) => render(<HelmetProvider><MemoryRouter initialEntries={[p]}><Routes><Route path="/kundali" element={<Here />} /><Route path="*" element={<NotFound />} /></Routes></MemoryRouter></HelmetProvider>);
afterEach(cleanup);
describe('renamed addresses inside the site and app', () => {
  it('opens the real page and keeps the birth date', () => { at('/kundli/?dob=1990-05-15'); expect(screen.getByTestId('at').textContent).toBe('/kundali/?dob=1990-05-15'); });
  it('still shows Not Found for anything else', () => { at('/no-such-page'); expect(screen.getByText('Page Not Found')).toBeTruthy(); });
});
