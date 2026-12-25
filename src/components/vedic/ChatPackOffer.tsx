/**
 * Dec 2026 — question packs, shown when today's free/Premium questions run out.
 * Two sizes: a starter pack (10 questions, ₹49) for a low first price, and the value
 * pack (30 questions, ₹99). One-time, never expire, through the audited report payment
 * path ("cm…" / "cp…" rows). English or Hindi.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useAnalytics } from '@/hooks/useAnalytics';
import { authJsonHeaders, initiateOrderPayment } from '@/services/RazorpayService';
import { CheckoutRegionModal, type RegionSelection } from '@/components/CheckoutRegionModal';
import { detectCountry } from '@/services/CountryDetectionService';
import { resolveCurrency } from '@/lib/pricing';
import { paidPriceLabel, questionsOf } from '@/lib/kundliReportPrice';

type PackKind = 'chat_pack_mini' | 'chat_pack';
const PACKS: PackKind[] = ['chat_pack_mini', 'chat_pack'];

export function ChatPackOffer({ onBought, lang = 'en' }: { onBought: () => void; lang?: 'en' | 'hi' }) {
  const hi = lang === 'hi';
  const { user } = useAuth();
  const navigate = useNavigate();
  const { trackFunnel } = useAnalytics();
  const [currency, setCurrency] = useState<'INR' | 'USD'>(resolveCurrency(undefined));
  const [pending, setPending] = useState<{ kind: PackKind; slug: string } | null>(null);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => { detectCountry().then(i => setCurrency(resolveCurrency(i.isIndia ? 'INR' : 'USD'))).catch(() => {}); }, []);
  useEffect(() => { trackFunnel('paywall_viewed', { product: 'chat_pack' }); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const start = async (kind: PackKind) => {
    trackFunnel('paywall_opened', { product: kind });
    if (!user) { navigate(`/auth/?signup=true&returnTo=${encodeURIComponent(window.location.pathname)}`); return; }
    const res = await fetch('/api/kundli-report', { method: 'POST', headers: await authJsonHeaders(), body: JSON.stringify({ action: 'create', product: kind }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok || !d.slug) { setMsg(hi ? 'ख़रीद शुरू नहीं हो सकी। फिर से कोशिश करें।' : 'Could not start the purchase. Please try again.'); return; }
    setPending({ kind, slug: d.slug }); setOpen(true);
  };
  const pay = (sel: RegionSelection) => {
    if (!pending || !user) return;
    const { kind, slug } = pending;
    trackFunnel('checkout_opened', { product: kind, currency: sel.currency });
    initiateOrderPayment({
      product: kind, reportSlug: slug, currency: sel.currency, userId: user.id, userEmail: user.email ?? '',
      buyerCountry: sel.buyerCountry, buyerState: sel.buyerState, buyerStateCode: sel.buyerStateCode, taxMode: sel.taxMode,
      onSuccess: () => {
        trackFunnel('purchase_completed', { product: kind, currency: sel.currency });
        setMsg(hi ? `हो गया — ${questionsOf(kind)} सवाल जुड़ गए। पूछिए।` : `Done — ${questionsOf(kind)} questions added. Ask away.`);
        onBought();
      },
      onError: m => setMsg(m),
      onDismiss: () => trackFunnel('checkout_dismissed', { product: kind }),
    });
  };

  return (
    <div data-testid="chat-pack-offer" className="rounded-xl border border-border p-3 text-center space-y-2">
      <p className="text-sm text-foreground">{hi ? 'आज के फ़्री सवाल ख़त्म। और पूछना है? सवाल कभी एक्सपायर नहीं होते।' : 'Want to keep going today? Questions never expire.'}</p>
      <div className="grid grid-cols-2 gap-2">
        {PACKS.map(kind => {
          const n = questionsOf(kind), price = paidPriceLabel(kind, currency);
          return (
            <button key={kind} type="button" data-testid={kind === 'chat_pack' ? 'chat-pack-buy' : 'chat-pack-mini-buy'} className="btn flex flex-col items-center py-2" onClick={() => void start(kind)}>
              <span className="font-semibold">{hi ? `${n} सवाल — ${price}` : `${n} questions — ${price}`}</span>
              <span className="text-[11px] opacity-80">{kind === 'chat_pack' ? (hi ? 'सबसे सस्ता प्रति सवाल' : 'best value per question') : (hi ? 'आज़माने के लिए' : 'to try it out')}</span>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">{hi ? 'एक बार का भुगतान · GST सहित · कोई सब्सक्रिप्शन नहीं। या कल फिर से फ़्री सवाल पूछें।' : 'One-time · includes GST · no subscription. Or come back tomorrow for your free questions.'}</p>
      {msg && <p data-testid="chat-pack-msg" className="text-xs text-foreground">{msg}</p>}
      <CheckoutRegionModal open={open} onOpenChange={setOpen} priceForCurrency={c => paidPriceLabel(pending?.kind ?? 'chat_pack', c)} onConfirm={sel => { setOpen(false); pay(sel); }} />
    </div>
  );
}

export default ChatPackOffer;
