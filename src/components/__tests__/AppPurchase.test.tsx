// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
vi.mock('@/native/isApp', () => ({ IS_APP: true, APP_PURCHASE_MESSAGE: { en: 'Buying inside the app is coming soon.', hi: 'x' } }));
import { CheckoutRegionModal } from '../CheckoutRegionModal';

describe('buying inside the Android app', () => {
  it('says it is not open yet at the first tap, without asking for a state', () => {
    render(<CheckoutRegionModal open onOpenChange={() => {}} onConfirm={() => {}} />);
    expect(screen.getByText('Buying inside the app is coming soon.')).toBeTruthy();
    expect(screen.getByText('You have not been charged.')).toBeTruthy();
    expect(screen.queryByText(/Continue to payment/)).toBeNull();
  });
});
