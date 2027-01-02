import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { INDIA_STATES, taxModeFor } from '@/data/indiaStates';
import { countries } from '@/data/countries';
import { detectCountry } from '@/services/CountryDetectionService';
import { IS_APP, APP_PURCHASE_MESSAGE } from '@/native/isApp';
import { reportPrice, type Currency } from '@/lib/pricing';

export interface RegionSelection {
  buyerCountry: string;      // 'India' or a country name
  buyerState: string | null;
  buyerStateCode: string | null;
  taxMode: 'CGST_SGST' | 'IGST' | 'EXPORT';
  currency: Currency;        // authoritative: India → INR, else USD
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (sel: RegionSelection) => void;
  priceLabel?: string;       // e.g. "₹199"
  // Region-reactive price for the confirm button. Defaults to the one-time
  // report price; /upgrade passes the subscription price for the chosen cadence.
  priceForCurrency?: (currency: Currency) => string;
  /** Dec 2026: Hindi labels on the Hindi report pages. */
  lang?: 'en' | 'hi';
}

// Pre-checkout region + state capture. The selection is a LEGAL declaration used
// to determine the GST place-of-supply, so nothing is silently inferred — the
// user must actively confirm/change even when we pre-fill from IP geolocation.
const L = {
  en: { title: 'Where are you based?', desc: 'We need this for your GST tax invoice. Please confirm — it\'s a legal declaration of your place of supply.', india: '🇮🇳 India', outside: '🌍 Outside India', state: 'Your state / UT', statePh: 'Select your state', country: 'Your country', countryPh: 'Select your country', export: 'Export supply — zero-rated under LUT, no GST charged.', go: 'Continue to payment' },
  hi: { title: 'आप कहाँ रहते हैं?', desc: 'यह आपके GST टैक्स इनवॉइस के लिए ज़रूरी है। कृपया पुष्टि करें — यह आपकी आपूर्ति-स्थान की क़ानूनी घोषणा है।', india: '🇮🇳 भारत', outside: '🌍 भारत से बाहर', state: 'आपका राज्य / केंद्र शासित प्रदेश', statePh: 'अपना राज्य चुनें', country: 'आपका देश', countryPh: 'अपना देश चुनें', export: 'निर्यात आपूर्ति — LUT के तहत शून्य-दर, कोई GST नहीं।', go: 'पेमेंट के लिए आगे बढ़ें' },
};

export function CheckoutRegionModal({ open, onOpenChange, onConfirm, priceLabel, priceForCurrency, lang = 'en' }: Props) {
  const t = L[lang];
  const [base, setBase] = useState<'' | 'India' | 'Outside'>('');
  const [stateCode, setStateCode] = useState<string>('');
  const [country, setCountry] = useState<string>('');

  // Pre-fill (not auto-confirm) from IP: India → suggest India; else → Outside.
  useEffect(() => {
    if (!open) return;
    detectCountry().then(info => {
      setBase(prev => prev || (info.isIndia ? 'India' : 'Outside'));
      if (!info.isIndia && info.countryName && countries.includes(info.countryName)) {
        setCountry(prev => prev || info.countryName);
      }
    }).catch(() => {});
  }, [open]);

  // India REQUIRES a state (GST Rule 46: an intra/inter-state invoice must carry a
  // place of supply — "India" with no state is a deficiency). Validate the picked
  // code resolves to a real state, not merely that the box is non-empty, so a
  // CGST_SGST / IGST selection can never leave here with a null buyerState.
  const canConfirm =
    base === 'India'   ? !!INDIA_STATES.find(s => s.code === stateCode)
    : base === 'Outside' ? !!country
    : false;

  const confirm = () => {
    if (base === 'India') {
      const st = INDIA_STATES.find(s => s.code === stateCode);
      if (!st) return;
      onConfirm({
        buyerCountry: 'India',
        buyerState: st.name,
        buyerStateCode: st.code,
        taxMode: taxModeFor('India', st.code),
        currency: 'INR',
      });
    } else if (base === 'Outside') {
      if (!country) return;
      onConfirm({
        buyerCountry: country,
        buyerState: null,
        buyerStateCode: null,
        taxMode: 'EXPORT',
        currency: 'USD',
      });
    }
  };

  // Price follows the CONFIRMED region, not IP geo — so a user who is detected as
  // USD but declares India (or vice-versa) sees the corrected price BEFORE
  // Razorpay opens. Falls back to the caller's label until a region is picked.
  const regionCurrency: Currency | null = base === 'India' ? 'INR' : base === 'Outside' ? 'USD' : null;
  const priceOf = priceForCurrency ?? reportPrice;
  const shownPrice = regionCurrency ? priceOf(regionCurrency) : priceLabel;

  // Google Play does not allow our website checkout inside the app, so say so at the first tap
  // instead of asking for a state and then leaving the buyer with nothing.
  if (IS_APP) return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid="app-purchase-soon">
        <DialogHeader>
          <DialogTitle>{APP_PURCHASE_MESSAGE[lang]}</DialogTitle>
          <DialogDescription>{lang === 'hi' ? 'आपसे कोई पैसा नहीं लिया गया है।' : 'You have not been charged.'}</DialogDescription>
        </DialogHeader>
        <Button onClick={() => onOpenChange(false)} className="w-full">{lang === 'hi' ? 'ठीक है' : 'OK'}</Button>
      </DialogContent>
    </Dialog>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
          <DialogDescription>
            {t.desc}
          </DialogDescription>
        </DialogHeader>

        {/* Step 1 — region */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setBase('India')}
            className={`rounded-xl border-2 p-4 text-sm font-semibold transition-colors ${base === 'India' ? 'border-primary bg-primary/5 text-primary' : 'border-border hover:border-primary/40'}`}
          >
            {t.india}
          </button>
          <button
            type="button"
            onClick={() => setBase('Outside')}
            className={`rounded-xl border-2 p-4 text-sm font-semibold transition-colors ${base === 'Outside' ? 'border-primary bg-primary/5 text-primary' : 'border-border hover:border-primary/40'}`}
          >
            {t.outside}
          </button>
        </div>

        {/* Step 2 — detail */}
        {base === 'India' && (
          <div className="space-y-2">
            <Label htmlFor="gst-state">{t.state}</Label>
            <Select value={stateCode} onValueChange={setStateCode}>
              <SelectTrigger id="gst-state"><SelectValue placeholder={t.statePh} /></SelectTrigger>
              <SelectContent className="max-h-64">
                {INDIA_STATES.map(s => (
                  <SelectItem key={s.code} value={s.code}>{s.name} ({s.code})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        {base === 'Outside' && (
          <div className="space-y-2">
            <Label htmlFor="gst-country">{t.country}</Label>
            <Select value={country} onValueChange={setCountry}>
              <SelectTrigger id="gst-country"><SelectValue placeholder={t.countryPh} /></SelectTrigger>
              <SelectContent className="max-h-64">
                {countries.filter(c => c !== 'India').map(c => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">{t.export}</p>
          </div>
        )}

        <Button onClick={confirm} disabled={!canConfirm} className="w-full">
          {t.go}{shownPrice ? ` · ${shownPrice}` : ''}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
