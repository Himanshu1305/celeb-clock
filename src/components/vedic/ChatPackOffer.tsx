/**
 * Dec 2026 — "30 more questions" pack, shown when today's free/Premium questions run out.
 * One-time, never expires, through the audited report payment path (a "cp…" row).
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useAnalytics } from '@/hooks/useAnalytics';
import { authJsonHeaders, initiateOrderPayment } from '@/services/RazorpayService';
import { CheckoutRegionModal, type RegionSelection } from '@/components/CheckoutRegionModal';
import { detectCountry } from '@/services/CountryDetectionService';
import { resolveCurrency } from '@/lib/pricing';
import { paidPriceLabel, CHAT_PACK_QUESTIONS } from '@/lib/kundliReportPrice';

export function ChatPackOffer({ onBought }: { onBought: () => void }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { trackFunnel } = useAnalytics();
  const [currency, setCurrency] = useState<'INR' | 'USD'>(resolveCurrency(undefined));
  const [slug, setSlug] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => { detectCountry().then(i => setCurrency(resolveCurrency(i.isIndia ? 'INR' : 'USD'))).catch(() => {}); }, []);
  const price = paidPriceLabel('chat_pack', currency);

  const start = async () => {
    trackFunnel('paywall_opened', { product: 'chat_pack' });
    if (!user) { navigate(`/auth/?signup=true&returnTo=${encodeURIComponent(window.location.pathname)}`); return; }
    const res = await fetch('/api/kundli-report', { method: 'POST', headers: await authJsonHeaders(), body: JSON.stringify({ action: 'create', product: 'chat_pack' }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok || !d.slug) { setMsg('Could not start the purchase. Please try again.'); return; }
    setSlug(d.slug); setOpen(true);
  };
  const pay = (sel: RegionSelection) => {
    if (!slug || !user) return;
    initiateOrderPayment({
      product: 'chat_pack', reportSlug: slug, currency: sel.currency, userId: user.id, userEmail: user.email ?? '',
      buyerCountry: sel.buyerCountry, buyerState: sel.buyerState, buyerStateCode: sel.buyerStateCode, taxMode: sel.taxMode,
      onSuccess: () => { trackFunnel('purchase_completed', { product: 'chat_pack', currency: sel.currency }); setMsg(`Done — ${CHAT_PACK_QUESTIONS} questions added. Ask away.`); onBought(); },
      onError: m => setMsg(m),
      onDismiss: () => {},
    });
  };

  return (
    <div data-testid="chat-pack-offer" className="rounded-xl border border-border p-3 text-center space-y-2">
      <p className="text-sm text-foreground">Want to keep going today? Get <strong>{CHAT_PACK_QUESTIONS} more questions for {price}</strong> — they never expire.</p>
      <button type="button" data-testid="chat-pack-buy" className="btn" onClick={() => void start()}>Get {CHAT_PACK_QUESTIONS} questions — {price}</button>
      <p className="text-xs text-muted-foreground">One-time · includes GST · no subscription. Or come back tomorrow for your free questions.</p>
      {msg && <p data-testid="chat-pack-msg" className="text-xs text-foreground">{msg}</p>}
      <CheckoutRegionModal open={open} onOpenChange={setOpen} priceForCurrency={c => paidPriceLabel('chat_pack', c)} onConfirm={sel => { setOpen(false); pay(sel); }} />
    </div>
  );
}

export default ChatPackOffer;
