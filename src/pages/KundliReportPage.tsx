/**
 * Dec 2026 (item 4) — the Complete Kundli Report.
 *   /kundli-report/          public sales page + the FULL report of a fictional sample chart (indexable)
 *   /kundli-report/:slug/    one person's report: preview until paid, full once paid (noindex)
 * Checkout reuses the audited one-time report flow (region/GST modal → Razorpay → verify-payment),
 * and subscriber report credits unlock it the same way they unlock a Birthday Blueprint.
 */
import { ReportCompare } from '@/components/vedic/ReportCompare';
import { ReportRowLines, ReportRowCard } from '@/components/vedic/ReportRowBody';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BirthDetailsForm } from '@/components/BirthDetailsForm';
import { saveChart } from '@/lib/chartCarry';
import { Link } from '@/components/seo/CanonicalLink';
import { PajPage } from '@/components/central';
import { SEO } from '@/components/SEO';
import { useAuth } from '@/hooks/useAuth';
import { useAnalytics } from '@/hooks/useAnalytics';
import { authJsonHeaders, initiateOrderPayment } from '@/services/RazorpayService';
import { CheckoutRegionModal, type RegionSelection } from '@/components/CheckoutRegionModal';
import { krIsLaunch, KR_LAUNCH_ENDS_LABEL, paidPriceLabel, kindOfSlug, reportYear, type PaidKind } from '@/lib/kundliReportPrice';
import { detectCountry } from '@/services/CountryDetectionService';
import { resolveCurrency } from '@/lib/pricing';
import type { KundliReport, ReportSection } from '@/lib/vedic/kundliReport';
import { TermTip } from '@/components/vedic/TermTip';
import { getTermDef, yogaTermId, KNOWN_TERM } from '@/lib/vedic/termDefinitions';

interface Resp {
  kind?: PaidKind; report: KundliReport; slug?: string; is_paid?: boolean; is_owner?: boolean; unlocked?: boolean; name?: string; sample?: boolean; birth?: { name?: string } | null;
  year?: number; gift?: { from: string; note: string } | null;
  parts?: { kundli: string | null; year: string | null; match: string | null };
}

type Lang = 'en' | 'hi';
/** Dec 2026: page chrome in English and Hindi (/hi/kundli-report/…). */
const U = {
  en: {
    lockedNote: '🔒 The full chapter opens with the report.',
    eyebrowSample: 'Full sample · fictional chart', eyebrowMine: 'Your report', eyebrowPreview: 'Preview',
    the: (n: string) => `The ${n}`, yours: (who: string | undefined, n: string) => (who ? `${who}’s ${n}` : `Your ${n}`), matchTitle: (who: string | undefined, n: string) => `${who ? `${who}: ` : 'Your '}${n}`,
    sumMatch: (l: string, m: string, g: string, c: string) => `${l} Lagnas · ${m} Moons · ${g} gunas (${c})`,
    sum: (l: string, m: string, n: string, p: number, d: string) => `${l} Lagna · ${m} Moon · ${n} Nakshatra (pada ${p})${d ? ` · ${d} Dasha` : ''}`,
    giftFor: (who: string, from: string) => `🎁 A gift${who ? ` for ${who}` : ''} from ${from}`,
    giftReady: (who: string) => `Your gift is ready. Send this link to ${who || 'them'} — it opens the full report with your note, no sign-in needed.`,
    giftWa: (from: string, what: string, url: string) => `🎁 ${from} has gifted you your ${what}: ${url}`,
    wa: 'Send on WhatsApp', copy: 'Copy link', copied: 'Link copied.',
    three: 'Your three reports', kr: 'Complete Kundli Report', yr: (y: number) => `${y} Year-Ahead Report`, mr: 'Kundli Matching Report', preparing: '(preparing…)',
    matchOpen: <>Kundli Matching Report — ready to use: <Link className="underline" to="/kundali-match/">match two Kundlis</Link> and open the report there; it will open without payment.</>,
    payAll: (p: string) => `Get all three reports — ${p}, once`, payOne: (p: string) => `Open the full report — ${p}, once`,
    credit: (n: number) => `Use 1 report credit (${n} left)`, pay: (p: string) => `Pay ${p} and open my report`,
    onlyOwner: 'Only the person who made this report can open it.',
    launch: (d: string) => `Launch price until ${d}. `, fine: 'One-time · includes GST · no subscription, no wallet. Not helpful? Write to hello@bornclock.com within 7 days for a full refund. Remedies are always free.',
    thenGet: (p: string) => `then get my report (${p})`, failed: 'This report could not be loaded. Please check the link, or sign in with the account that made it. If you have paid and still cannot open it, write to hello@bornclock.com with your payment ID and we will sort it out.',
    print: 'Save as PDF / print',
    disclaimer: 'This report is based on the rules of Vedic astrology and rigorously computed from your chart; read it as guidance, not certainty. Timing windows are periods, not dates on which something must happen. Wellbeing notes are not medical advice.',
    paid: 'Payment received — your full report is open below. A receipt is on its way to your email.', unlockedCredit: 'Unlocked with a report credit.', creditFail: 'Could not use a credit. Please try again.',
    crumbVedic: 'Vedic Astrology', crumbMatch: 'Kundli matching', crumbKundali: 'Kundali', edition: 'One-time report',
    yourTitle: (n: string) => `Your ${n} | BornClock`, switchLang: 'हिंदी में पढ़ें',
  },
  hi: {
    lockedNote: '🔒 पूरा अध्याय रिपोर्ट के साथ खुलता है।',
    eyebrowSample: 'पूरी सैंपल रिपोर्ट · काल्पनिक कुंडली', eyebrowMine: 'आपकी रिपोर्ट', eyebrowPreview: 'झलक',
    the: (n: string) => n, yours: (who: string | undefined, n: string) => (who ? `${who} की ${n}` : `आपकी ${n}`), matchTitle: (who: string | undefined, n: string) => `${who ? `${who}: ` : 'आपकी '}${n}`,
    sumMatch: (l: string, m: string, g: string, c: string) => `लग्न: ${l} · राशि: ${m} · ${g} गुण (${c})`,
    sum: (l: string, m: string, n: string, p: number, d: string) => `${l} लग्न · ${m} राशि · ${n} नक्षत्र (चरण ${p})${d ? ` · ${d} दशा` : ''}`,
    giftFor: (who: string, from: string) => `🎁 ${from} की ओर से${who ? ` ${who} के लिए` : ''} एक गिफ़्ट`,
    giftReady: (who: string) => `आपका गिफ़्ट तैयार है। यह लिंक ${who || 'उन्हें'} भेजें — इससे आपके मैसेज के साथ पूरी रिपोर्ट खुलेगी, साइन-इन की ज़रूरत नहीं।`,
    giftWa: (from: string, what: string, url: string) => `🎁 ${from} ने आपको आपकी ${what} गिफ़्ट में दी है: ${url}`,
    wa: 'WhatsApp पर भेजें', copy: 'लिंक कॉपी करें', copied: 'लिंक कॉपी हो गया।',
    three: 'आपकी तीन रिपोर्टें', kr: 'पूरी कुंडली रिपोर्ट', yr: (y: number) => `${y} सालाना रिपोर्ट`, mr: 'कुंडली मिलान रिपोर्ट', preparing: '(तैयार हो रही है…)',
    matchOpen: <>कुंडली मिलान रिपोर्ट — इस्तेमाल के लिए तैयार: <Link className="underline" to="/hi/kundli-milan/">दो कुंडलियाँ मिलाएँ</Link> और वहीं से रिपोर्ट खोलें; यह बिना पेमेंट के खुलेगी।</>,
    payAll: (p: string) => `तीनों रिपोर्टें पाएँ — ${p}, एक बार`, payOne: (p: string) => `पूरी रिपोर्ट खोलें — ${p}, एक बार`,
    credit: (n: number) => `1 रिपोर्ट क्रेडिट इस्तेमाल करें (${n} बचे)`, pay: (p: string) => `${p} चुकाएँ और मेरी रिपोर्ट खोलें`,
    onlyOwner: 'यह रिपोर्ट सिर्फ़ वही खोल सकते हैं जिन्होंने इसे बनाया है।',
    launch: (d: string) => `${d} तक लॉन्च वाली कीमत। `, fine: 'एक बार का पेमेंट · GST सहित · कोई सब्सक्रिप्शन या वॉलेट नहीं। काम की न लगे? 7 दिन के अंदर hello@bornclock.com पर लिखें, पूरा पैसा वापस। उपाय हमेशा मुफ़्त।',
    thenGet: (p: string) => `फिर मेरी रिपोर्ट पाएँ (${p})`, failed: 'यह रिपोर्ट खुल नहीं सकी। कृपया लिंक जाँचें, या उसी खाते से साइन इन करें जिससे रिपोर्ट बनाई थी। अगर आपने पेमेंट कर दिया है और रिपोर्ट फिर भी नहीं खुल रही, तो अपनी पेमेंट ID के साथ hello@bornclock.com पर लिखें — हम इसे ठीक करेंगे।',
    print: 'PDF के रूप में सेव करें / प्रिंट करें',
    disclaimer: 'यह रिपोर्ट वैदिक ज्योतिष के नियमों पर आधारित है और आपकी कुंडली से ध्यान से हिसाब लगाकर बनी है; इसे मार्गदर्शन की तरह पढ़ें, पक्की बात की तरह नहीं। बताए गए समय मौके हैं, ऐसी तारीख़ें नहीं जिन पर कुछ होना ही हो। सेहत से जुड़ी बातें डॉक्टर की सलाह नहीं हैं।',
    paid: 'पेमेंट मिल गया — आपकी पूरी रिपोर्ट नीचे खुल गई है। रसीद आपके ईमेल पर आ रही है।', unlockedCredit: 'रिपोर्ट क्रेडिट से खुल गई।', creditFail: 'क्रेडिट इस्तेमाल नहीं हो सका। फिर कोशिश करें।',
    crumbVedic: 'वैदिक ज्योतिष', crumbMatch: 'कुंडली मिलान', crumbKundali: 'कुंडली', edition: 'एक बार की रिपोर्ट',
    yourTitle: (n: string) => `आपकी ${n} | BornClock`, switchLang: 'Read in English',
  },
};

/** First mention only: wrap Mahadasha / Antardasha (and the Hindi words) in a tap-to-open explainer. */
function labelWithTip(label: string, lang: Lang, used: Set<string>) {
  const m = label.match(/(Mahadasha|Antardasha|महादशा|अंतर्दशा)/);
  if (!m) return label;
  const id = /Maha|महा/.test(m[1]) ? 'mahadasha' : 'antardasha';
  if (used.has(id)) return label;
  used.add(id);
  const i = label.indexOf(m[1]);
  return <>{label.slice(0, i)}<TermTip id={KNOWN_TERM[id]} lang={lang}>{m[1]}</TermTip>{label.slice(i + m[1].length)}</>;
}

/** Chapter 1: the six words used throughout, one simple line each (from the shared glossary). */
const WORDS_BOX = ['lagna', 'rashi', 'nakshatra', 'bhava', 'dasha', 'yoga'];
function WordsBox({ lang }: { lang: Lang }) {
  const hi = lang === 'hi';
  return (
    <div data-testid="kr-words-box" className="rounded-lg border border-border bg-muted/20 p-3" style={{ marginTop: 10 }}>
      <p style={{ fontWeight: 600, marginBottom: 6 }}>{hi ? 'इन शब्दों का मतलब' : 'Words used in this report'}</p>
      <ul className="small" style={{ listStyle: 'disc', marginLeft: 18 }}>
        {WORDS_BOX.map(id => {
          const d = getTermDef(id);
          if (!d) return null;
          return <li key={id}><strong>{hi && d.hiTerm ? d.hiTerm : d.term.split(' (')[0]}</strong>: {hi && d.hi ? d.hi : d.impact}</li>;
        })}
        <li>{hi ? <><strong>दशा</strong> के तीन स्तर: महादशा (बड़ा दौर) → अंतर्दशा (उसके अंदर का दौर) → प्रत्यंतर (उसके अंदर का छोटा दौर)।</> : <>Three levels of <strong>Dasha</strong>: Mahadasha (the long period) → Antardasha (the period inside it) → Pratyantar (the shortest period inside that).</>}</li>
      </ul>
    </div>
  );
}

function Section({ s, lang = 'en' }: { s: ReportSection; lang?: Lang }) {
  const used = new Set<string>();
  return (
    <section className="rounded-xl border border-border p-4" data-testid={`kr-section-${s.id}`} style={{ breakInside: 'avoid' }}>
      <h2 style={{ fontSize: 20, marginBottom: 6 }}>{s.title}</h2>
      {s.locked ? (
        <div data-testid={`kr-locked-${s.id}`}>
          <p>{s.teaser}</p>
          {s.sampleRow && <div style={{ marginTop: 10 }}><ReportRowCard row={s.sampleRow} badge={lang === 'hi' ? '✓ यह महीना मुफ़्त — पूरा' : '✓ This month free — in full'} /></div>}
          {s.outline && s.outline.length > 0 && (
            <ul data-testid={`kr-outline-${s.id}`} className="small" style={{ marginTop: 10, paddingLeft: 18, listStyle: 'disc' }}>
              {s.outline.filter(o => !s.sampleRow || !o.startsWith(`${s.sampleRow.label}:`)).map(o => <li key={o}>🔒 {o}</li>)}
            </ul>
          )}
          <p className="small muted" style={{ marginTop: 6 }}>{U[lang].lockedNote}</p>
        </div>
      ) : (
        <>
          {s.terms && s.terms.length > 0 && (
            <p className="small muted" data-testid={`kr-terms-${s.id}`} style={{ marginBottom: 8 }}>
              {lang === 'hi' ? 'इस अध्याय के शब्द: ' : 'Words in this chapter: '}
              {s.terms.map((t, i) => <span key={t}>{i > 0 ? ' · ' : ''}<TermTip id={KNOWN_TERM[t]} lang={lang}>{(lang === 'hi' ? getTermDef(t)?.hiTerm : getTermDef(t)?.term.split(' (')[0]) ?? t}</TermTip></span>)}
            </p>
          )}
          {(s.paragraphs ?? []).map((p, i) => <p key={i} style={{ marginBottom: 8 }}>{p}</p>)}
          {s.id === 'who' && <WordsBox lang={lang} />}
          {s.rows && s.rows.length > 0 && (
            <div className="table-scroll"><table className="data-table" style={{ width: '100%' }}>
              <tbody>{s.rows.map((r, i) => {
                const yid = s.id === 'yogas' ? yogaTermId(r.label) : null;
                return (
                  <tr key={i}>
                    <th style={{ textAlign: 'left', fontWeight: 600 }}>{yid ? <TermTip id={yogaTermId(r.label)!} lang={lang}>{r.label}</TermTip> : labelWithTip(r.label, lang, used)}</th>
                    <td>{r.value}{r.note && <span data-testid="kr-row-note" className="small muted" style={{ display: 'block', marginTop: 2 }}>{r.note}</span>}<ReportRowLines row={r} /></td>
                  </tr>
                );
              })}</tbody>
            </table></div>
          )}
          {(s.links ?? []).map(l => <p key={l.href} style={{ marginTop: 8 }}><Link className="underline" data-testid="kr-section-link" to={l.href}>{l.label}</Link></p>)}
        </>
      )}
    </section>
  );
}

/** Dec 2026: page copy per report kind (Complete Kundli Report / Kundli Matching Report). */
const KIND_COPY = {
  kundli_report: {
    name: 'Complete Kundli Report', base: '/kundli-report', sampleApi: '/api/kundli-report?sample=1', free: '/kundali/', freeLabel: 'Make my free Kundli',
    seoTitle: 'Complete Kundli Report — Sample & Price | BornClock',
    seoDesc: 'A full sample of the Complete Kundli Report: each life area from your chart, your next 10 years and the coming year in brief. One-time price.',
    sampleLead: 'This is the full report for a fictional person (21 Aug 1992, 6:45 am, Mumbai), exactly as a buyer sees it. Yours is built the same way from your own birth details — every line comes from the chart (house lords, planet strength, Dasha periods, yogas); the reading is assembled by BornClock’s own written astrology rules, not written by an AI chatbot. Make your free Kundli first, then open your report from there.',
    lead: 'Built only from your chart — house lords, planet strength, your Vimshottari periods and the yogas in your chart. Based on the rules of Vedic astrology; remedies are on your Kundli page.',
    bullets: ['Every chapter in full: career, money, learning, travel, wellbeing, partnership, family', 'Your coming year in brief, and the next 10 years year by year, with dates', 'Every yoga in your chart with the period that brings it forward', 'Yours to keep: reopen it any time from your account, save it as a PDF'],
  },
  match_report: {
    name: 'Kundli Matching Report', base: '/kundli-match-report', sampleApi: '/api/kundli-report?sample=match', free: '/kundali-match/', freeLabel: 'Match two Kundlis free',
    seoTitle: 'Kundli Matching Report — Sample & Price | BornClock',
    seoDesc: 'A full sample of the Kundli Matching Report: both 7th houses and Navamsas, how two charts meet, and a shared year-by-year timeline. One-time price.',
    sampleLead: 'This is the full report for two fictional people (Aarav, 11 Feb 1993, Delhi, and Meera, 3 Oct 1995, Pune), exactly as a buyer sees it. Yours is built the same way from both birth details — every line comes from the two charts; the reading is assembled by BornClock’s own written astrology rules, not written by an AI chatbot. Do the free match first, then open your report from there.',
    lead: 'Built only from both charts — the 7th houses, Navamsas, Moons and the periods you are both running. Based on the rules of Vedic astrology; remedies are on the matching page.',
    bullets: ['Each partner’s 7th house, its lord, Venus, Jupiter and the Navamsa', 'Your two temperaments, and where each Moon falls in the other’s chart', 'A shared year-by-year timeline with the years that support you both', 'Practical steps for your lowest kootas; yours to keep and save as a PDF'],
  },
  year_report: {
    name: 'Year-Ahead Report', base: '/year-ahead-report', sampleApi: '/api/kundli-report?sample=year', free: '/kundali/', freeLabel: 'Make my free Kundli',
    seoTitle: `Year-Ahead Report ${reportYear()} — Sample & Price | BornClock`,
    seoDesc: `A full sample of the ${reportYear()} Year-Ahead Report: every month graded from your own chart, the best months for career, money and relationships, months to be careful, and your Varshphal.`,
    sampleLead: 'This is the full Year-Ahead Report for a fictional person (21 Aug 1992, 6:45 am, Mumbai), exactly as a buyer sees it. Yours is built the same way from your own birth details — the periods you run each month, where the planets move from your own Moon, and your birthday-year chart. The reading is assembled by BornClock’s own written astrology rules, not written by an AI chatbot.',
    lead: 'Built only from your chart — the planetary periods you run each month, where Jupiter, Saturn, Rahu, Ketu, the Sun and Mars move from your Moon, and your Varshphal. Based on the rules of Vedic astrology; remedies are free.',
    bullets: ['Every month of the year: good, mixed or careful, and what it focuses on', 'Best months for career, money, relationships, travel and home', 'Months to be careful, named plainly with what to do', 'Jupiter, Saturn, Rahu and Ketu for you, plus your birthday-year chart (Varshphal)'],
  },
  bundle: {
    name: 'Kundli bundle', base: '/kundli-report', sampleApi: '/api/kundli-report?sample=1', free: '/kundali/', freeLabel: 'Make my free Kundli',
    seoTitle: 'Kundli bundle | BornClock', seoDesc: 'Complete Kundli Report, Year-Ahead Report and one Kundli Matching Report.',
    sampleLead: '',
    lead: 'Three reports for one price: the Complete Kundli Report and the Year-Ahead Report for this person, and one Kundli Matching Report to use any time, for any two people.',
    bullets: ['Complete Kundli Report — every chapter of the chart, the next 10 years', 'Year-Ahead Report — every month of the year from this chart', 'One Kundli Matching Report — start it whenever you match two charts', 'Yours to keep; 7-day refund if it doesn’t help'],
  },
} as const;

const KIND_COPY_HI: Record<keyof typeof KIND_COPY, { name: string; base: string; free: string; freeLabel: string; seoTitle: string; seoDesc: string; sampleLead: string; lead: string; bullets: readonly string[] }> = {
  kundli_report: {
    name: 'पूरी कुंडली रिपोर्ट', base: '/hi/kundli-report', free: '/hi/kundali/', freeLabel: 'मेरी मुफ़्त कुंडली बनाएँ',
    seoTitle: 'पूरी कुंडली रिपोर्ट हिंदी में — सैंपल और कीमत | BornClock',
    seoDesc: 'पूरी कुंडली रिपोर्ट का हिंदी सैंपल: आपकी कुंडली से ज़िंदगी का हर हिस्सा, अगले 10 साल और आने वाला साल संक्षेप में। एक बार की कीमत।',
    sampleLead: 'यह एक काल्पनिक व्यक्ति (21 अगस्त 1992, सुबह 6:45, मुंबई) की पूरी रिपोर्ट है, ठीक वैसी जैसी ख़रीदने वाले देखते हैं। आपकी रिपोर्ट इसी तरह आपकी जन्म की जानकारी से बनती है — हर लाइन कुंडली से आती है (भावों के स्वामी, ग्रहों की ताक़त, दशाएँ, योग); रिपोर्ट BornClock के अपने लिखे ज्योतिष नियमों से तैयार, किसी AI चैटबॉट की लिखी नहीं। पहले अपनी मुफ़्त कुंडली बनाएँ, फिर वहीं से अपनी रिपोर्ट खोलें।',
    lead: 'सिर्फ़ आपकी कुंडली से बनी — भावों के स्वामी, ग्रहों की ताक़त, आपकी विंशोत्तरी दशाएँ और आपकी कुंडली के योग। वैदिक ज्योतिष के नियमों पर आधारित; उपाय आपके कुंडली पेज पर हैं।',
    bullets: ['हर अध्याय पूरा: करियर, पैसा, पढ़ाई, यात्रा, सेहत, शादी, परिवार', 'आने वाला साल संक्षेप में, और अगले 10 साल साल-दर-साल, तारीख़ों के साथ', 'आपकी कुंडली का हर योग, उस समय के साथ जब वह असर दिखाता है', 'हमेशा आपकी: अपने अकाउंट से कभी भी खोलें, PDF के रूप में सेव करें'],
  },
  match_report: {
    name: 'कुंडली मिलान रिपोर्ट', base: '/hi/kundli-match-report', free: '/hi/kundli-milan/', freeLabel: 'मुफ़्त कुंडली मिलान करें',
    seoTitle: 'कुंडली मिलान रिपोर्ट हिंदी में — सैंपल और कीमत | BornClock',
    seoDesc: 'कुंडली मिलान रिपोर्ट का हिंदी सैंपल: दोनों का सातवाँ भाव और नवांश, दो कुंडलियाँ कैसे मिलती हैं, और साल-दर-साल दोनों का समय। एक बार की कीमत।',
    sampleLead: 'यह दो काल्पनिक लोगों (आरव, 11 फ़रवरी 1993, दिल्ली, और मीरा, 3 अक्टूबर 1995, पुणे) की पूरी रिपोर्ट है, ठीक वैसी जैसी ख़रीदने वाले देखते हैं। आपकी रिपोर्ट इसी तरह दोनों की जन्म की जानकारी से बनती है — हर लाइन दोनों कुंडलियों से आती है; रिपोर्ट BornClock के अपने लिखे ज्योतिष नियमों से तैयार, किसी AI चैटबॉट की लिखी नहीं। पहले मुफ़्त मिलान करें, फिर वहीं से अपनी रिपोर्ट खोलें।',
    lead: 'सिर्फ़ दोनों कुंडलियों से बनी — सातवाँ भाव, नवांश, चंद्र और आप दोनों की चल रही दशाएँ। वैदिक ज्योतिष के नियमों पर आधारित; उपाय मिलान पेज पर हैं।',
    bullets: ['दोनों का सातवाँ भाव, उसका स्वामी, शुक्र, गुरु और नवांश', 'आपके दो स्वभाव, और हर एक का चंद्र दूसरे की कुंडली में कहाँ पड़ता है', 'साल-दर-साल दोनों का समय, और वे साल जो दोनों के लिए अच्छे हैं', 'सबसे कम मिलने वाले गुणों के लिए आसान कदम; हमेशा आपकी, PDF के रूप में सेव करें'],
  },
  year_report: {
    name: 'सालाना रिपोर्ट', base: '/hi/year-ahead-report', free: '/hi/kundali/', freeLabel: 'मेरी मुफ़्त कुंडली बनाएँ',
    seoTitle: `${reportYear()} सालाना रिपोर्ट हिंदी में — सैंपल और कीमत | BornClock`,
    seoDesc: `${reportYear()} सालाना रिपोर्ट का हिंदी सैंपल: आपकी कुंडली से हर महीने का फल, करियर-पैसे-रिश्तों के सबसे अच्छे महीने, संभलकर चलने वाले महीने और वर्षफल।`,
    sampleLead: 'यह एक काल्पनिक व्यक्ति (21 अगस्त 1992, सुबह 6:45, मुंबई) की पूरी सालाना रिपोर्ट है, ठीक वैसी जैसी ख़रीदने वाले देखते हैं। आपकी रिपोर्ट इसी तरह आपकी जन्म की जानकारी से बनती है — हर महीने की दशा, आपकी चंद्र राशि से ग्रहों का गोचर, और आपका वर्षफल। रिपोर्ट BornClock के अपने लिखे ज्योतिष नियमों से तैयार, किसी AI चैटबॉट की लिखी नहीं।',
    lead: 'सिर्फ़ आपकी कुंडली से बनी — हर महीने चल रही दशा, आपकी चंद्र राशि से गुरु, शनि, राहु, केतु, सूर्य और मंगल का गोचर, और आपका वर्षफल। वैदिक ज्योतिष के नियमों पर आधारित; उपाय मुफ़्त हैं।',
    bullets: ['साल का हर महीना: अच्छा, मिला-जुला या संभलकर चलने वाला, और उसका मुख्य ध्यान', 'करियर, धन, रिश्ते, यात्रा और घर के सबसे अच्छे महीने', 'संभलकर चलने वाले महीने, साफ़-साफ़, क्या करें के साथ', 'आपके लिए गुरु, शनि, राहु और केतु, और आपका वर्षफल'],
  },
  bundle: {
    name: 'कुंडली बंडल', base: '/hi/kundli-report', free: '/hi/kundali/', freeLabel: 'मेरी मुफ़्त कुंडली बनाएँ',
    seoTitle: 'कुंडली बंडल | BornClock', seoDesc: 'पूरी कुंडली रिपोर्ट, सालाना रिपोर्ट और एक कुंडली मिलान रिपोर्ट।',
    sampleLead: '',
    lead: 'एक कीमत में तीन रिपोर्ट: इस व्यक्ति की पूरी कुंडली रिपोर्ट और सालाना रिपोर्ट, और किन्हीं भी दो लोगों के लिए कभी भी एक कुंडली मिलान रिपोर्ट।',
    bullets: ['पूरी कुंडली रिपोर्ट — कुंडली का हर अध्याय, अगले 10 साल', 'सालाना रिपोर्ट — इस कुंडली से साल का हर महीना', 'एक कुंडली मिलान रिपोर्ट — जब भी दो कुंडलियाँ मिलाएँ, तब शुरू करें', 'हमेशा आपकी; काम की न लगे तो 7 दिन में रिफ़ंड'],
  },
};

export default function KundliReportPage({ sampleKind, lang = 'en' }: { sampleKind?: 'match_report' | 'year_report'; lang?: Lang } = {}) {
  const hi = lang === 'hi';
  const T = U[lang];
  const rp = hi ? '/hi' : '';
  const { slug } = useParams<{ slug?: string }>();
  const sample = !slug;
  const slugKind = kindOfSlug(slug);
  const kind: 'kundli_report' | 'match_report' | 'year_report' | 'bundle' = sample ? (sampleKind ?? 'kundli_report')
    : slugKind === 'match_report' || slugKind === 'year_report' || slugKind === 'bundle' ? slugKind : 'kundli_report';
  const K = hi ? { ...KIND_COPY[kind], ...KIND_COPY_HI[kind] } : KIND_COPY[kind];
  const { user, profile } = useAuth() as any;
  const { trackFunnel } = useAnalytics();
  const navigate = useNavigate();
  const [data, setData] = useState<Resp | null>(null);
  const [failed, setFailed] = useState(false);
  const [regionOpen, setRegionOpen] = useState(false);
  const [msg, setMsg] = useState('');
  const [credits, setCredits] = useState(0);
  const [currency, setCurrency] = useState<'INR' | 'USD'>(resolveCurrency(undefined));

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${sample ? K.sampleApi : `/api/kundli-report?slug=${encodeURIComponent(slug!)}`}&lang=${lang}`, { headers: await authJsonHeaders() });
      if (!res.ok) throw new Error(String(res.status));
      setData(await res.json());
    } catch { setFailed(true); }
  }, [slug, sample, K.sampleApi, lang]);
  useEffect(() => { void load(); }, [load, user?.id]);
  useEffect(() => { detectCountry().then(i => setCurrency(resolveCurrency(i.isIndia ? 'INR' : 'USD'))).catch(() => {}); }, []);
  useEffect(() => {
    if (!user?.id || sample) return;
    fetch(`/api/get-credits?userId=${encodeURIComponent(user.id)}`).then(r => r.json()).then(d => { if (typeof d.credits === 'number') setCredits(d.credits); }).catch(() => {});
  }, [user?.id, sample]);

  const pay = (sel: RegionSelection) => {
    if (!slug || !user) return;
    trackFunnel('checkout_opened', { slug, product: kind, currency: sel.currency });
    initiateOrderPayment({
      product: kind, reportSlug: slug, currency: sel.currency, userId: user.id, userEmail: user.email ?? '',
      buyerCountry: sel.buyerCountry, buyerState: sel.buyerState, buyerStateCode: sel.buyerStateCode, taxMode: sel.taxMode,
      onSuccess: () => { trackFunnel('purchase_completed', { slug, product: kind, currency: sel.currency }); setMsg(T.paid); void load(); },
      onError: m => setMsg(m),
      onDismiss: () => {},
    });
  };
  const useCredit = async () => {
    if (!slug) return;
    const res = await fetch('/api/redeem-credit', { method: 'POST', headers: await authJsonHeaders(), body: JSON.stringify({ reportSlug: slug }) });
    const b = await res.json().catch(() => ({}));
    if (res.ok) { setCredits(typeof b.creditsRemaining === 'number' ? b.creditsRemaining : Math.max(0, credits - 1)); setMsg(T.unlockedCredit); void load(); }
    else setMsg(b.error ?? T.creditFail);
  };

  const r = data?.report;
  const unlocked = sample || !!data?.unlocked;
  // Dec 2026: the last funnel step — a buyer's full report really on screen (never the sample).
  const deliveredSent = useRef(false);
  useEffect(() => {
    if (sample || deliveredSent.current || !data?.unlocked || !data.report) return;
    deliveredSent.current = true;
    trackFunnel('report_delivered', { product: kind });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sample, data]);
  const price = paidPriceLabel(kind, currency);
  const activeSub = profile?.subscription_status === 'active' && kind !== 'bundle';
  const yr = data?.year ?? reportYear();
  const shareUrl = typeof window !== 'undefined' && slug ? `${window.location.origin}${rp}/kundli-report/${slug}/` : '';
  const otherLangUrl = slug ? `${hi ? '' : '/hi'}/kundli-report/${slug}/` : `${hi ? K.base.replace(/^\/hi/, '') : `/hi${K.base}`}/`;

  return (
    <PajPage
      theme="vedic" variant="editorial" testId="kundli-report-page"
      seo={sample
        ? <SEO title={K.seoTitle} description={K.seoDesc} canonicalUrl={K.base} ogType="website"
            hreflang={kind === 'bundle' ? undefined : [{ lang: 'en', url: `https://bornclock.com${KIND_COPY[kind].base}/` }, { lang: 'hi', url: `https://bornclock.com${KIND_COPY_HI[kind].base}/` }]} />
        : <SEO title={T.yourTitle(K.name)} description={T.yourTitle(K.name)} canonicalUrl={`${rp}/kundli-report/${slug}`} noindex />}
      breadcrumb={{ trail: [{ label: T.crumbVedic, to: '/vedic-astrology/' }, { label: kind === 'match_report' ? T.crumbMatch : T.crumbKundali, to: K.free }], current: kind === 'year_report' ? `${yr} ${K.name}` : K.name, edition: T.edition }}
    >
      <section className="section">
        <div className="section-head">
          <div><span className="eyebrow">{sample ? T.eyebrowSample : unlocked ? T.eyebrowMine : T.eyebrowPreview}</span>
            <h1 className="kundali-h1">{sample ? T.the(`${kind === 'year_report' ? `${yr} ` : ''}${K.name}`) : kind === 'match_report' ? T.matchTitle(data?.name || undefined, K.name) : T.yours(data?.name || undefined, `${kind === 'year_report' ? `${yr} ` : ''}${K.name}`)}</h1></div>
          <p className="kundali-lead">
            {sample ? K.sampleLead : K.lead}
          </p>
        </div>
        <p className="small" style={{ marginBottom: 8 }}><a className="underline" data-testid="kr-lang-switch" href={otherLangUrl} lang={hi ? 'en' : 'hi'}>{T.switchLang}</a></p>
        {r && (
          <p className="small" data-testid="kr-summary">{kind === 'match_report'
            ? T.sumMatch(r.summary.lagna, r.summary.moonSign, String(r.summary.mahadasha), String(r.summary.antardasha))
            : T.sum(r.summary.lagna, r.summary.moonSign, r.summary.nakshatra, r.summary.pada, r.summary.mahadasha ? `${r.summary.mahadasha}–${r.summary.antardasha}` : '')}</p>
        )}
        {msg && <p className="result-annotation" data-testid="kr-msg" style={{ marginTop: 12 }}>{msg}</p>}
        {data?.gift && (
          <div className="rounded-xl border-2 border-border p-4 bg-muted" data-testid="kr-gift-card" style={{ marginTop: 16 }}>
            <p style={{ fontWeight: 700 }}>{T.giftFor(data.name ?? '', data.gift.from)}</p>
            {data.gift.note && <p style={{ marginTop: 6, fontStyle: 'italic' }}>“{data.gift.note}”</p>}
          </div>
        )}
        {data?.gift && data.is_owner && unlocked && (
          <div className="rounded-xl border border-border p-4" data-testid="kr-gift-share" style={{ marginTop: 12 }}>
            <p className="small" style={{ marginBottom: 8 }}>{T.giftReady(data.name ?? '')}</p>
            <a className="btn" data-testid="kr-gift-whatsapp" target="_blank" rel="noopener noreferrer"
              href={`https://wa.me/?text=${encodeURIComponent(T.giftWa(data.gift.from, kind === 'year_report' ? T.yr(yr) : T.kr, shareUrl))}`} style={{ marginRight: 8 }}>{T.wa}</a>
            <button type="button" className="btn secondary" data-testid="kr-gift-copy" onClick={() => { void navigator.clipboard?.writeText(shareUrl); setMsg(T.copied); }}>{T.copy}</button>
          </div>
        )}
        {kind === 'bundle' && data && unlocked && data.parts && (
          <div className="rounded-xl border-2 border-border p-4" data-testid="kr-bundle-parts" style={{ marginTop: 16 }}>
            <h2 style={{ fontSize: 20, marginBottom: 8 }}>{T.three}</h2>
            <ol style={{ listStyle: 'decimal', marginLeft: 18 }} className="space-y-2">
              <li>{data.parts.kundli ? <Link className="underline" data-testid="kr-bundle-kundli" to={`${rp}/kundli-report/${data.parts.kundli}/`}>{T.kr} →</Link> : `${T.kr} ${T.preparing}`}</li>
              <li>{data.parts.year ? <Link className="underline" data-testid="kr-bundle-year" to={`${rp}/kundli-report/${data.parts.year}/`}>{T.yr(data.year ?? yr)} →</Link> : `${T.yr(data.year ?? yr)} ${T.preparing}`}</li>
              <li>{data.parts.match
                ? <Link className="underline" data-testid="kr-bundle-match" to={`${rp}/kundli-report/${data.parts.match}/`}>{T.mr} →</Link>
                : <span data-testid="kr-bundle-match-open">{T.matchOpen}</span>}</li>
            </ol>
          </div>
        )}

        {!sample && data && !unlocked && (
          <div className="rounded-xl border-2 border-border p-4" data-testid="kr-paywall" style={{ marginTop: 16 }}>
            <h2 style={{ fontSize: 20 }}>{kind === 'bundle' ? T.payAll(price) : T.payOne(price)}</h2>
            <ul className="small" style={{ margin: '8px 0 12px 18px', listStyle: 'disc' }}>
              {K.bullets.map(b => <li key={b}>{b}</li>)}
            </ul>
            {data.is_owner ? (
              <>
                {activeSub && credits > 0 && (
                  <button type="button" className="btn" data-testid="kr-use-credit" onClick={() => void useCredit()} style={{ marginRight: 8 }}>{T.credit(credits)}</button>
                )}
                <button type="button" className="btn" data-testid="kr-pay" onClick={() => setRegionOpen(true)}>{T.pay(price)}</button>
              </>
            ) : (
              <p className="small">{T.onlyOwner} <Link className="underline" to={K.free}>{K.freeLabel} →</Link></p>
            )}
            <p className="small muted" style={{ marginTop: 8 }}>
              {kind === 'kundli_report' && krIsLaunch() ? T.launch(hi ? KR_LAUNCH_ENDS_LABEL.hi : KR_LAUNCH_ENDS_LABEL.en) : ''}{T.fine}
            </p>
          </div>
        )}
        {sample && (
          <p style={{ marginTop: 12 }}><Link className="btn" to={K.free}>{K.freeLabel} — {T.thenGet(price)} →</Link></p>
        )}
        {failed && <p className="subtle" style={{ marginTop: 12 }}>{T.failed}</p>}
      </section>

      {sample && kind !== 'match_report' && (
        <section className="section white" data-testid="kr-sample-form">
          <div className="form-band">
            <div>
              <h3>{kind === 'year_report' ? (hi ? `अपना ${reportYear()} का पहला महीना मुफ़्त देखें` : `See your own first month of ${reportYear()}, free`) : (hi ? 'अपनी कुंडली मुफ़्त बनाएँ' : 'Make your own Kundli, free')}</h3>
              <p className="small muted">{hi ? 'जन्म की जानकारी भरें। कुंडली मुफ़्त बनती है; रिपोर्ट लेना आपकी मर्ज़ी है।' : 'Enter your birth details. The Kundli is free; the report is your choice.'}</p>
            </div>
            <BirthDetailsForm
              lang={hi ? 'hi' : 'en'} testIdPrefix="kr-sample"
              submitLabel={hi ? 'मेरी कुंडली बनाएँ — मुफ़्त' : 'Make my Kundli — free'}
              onSubmit={d => {
                const q = new URLSearchParams({ dob: d.dob, time: d.time, place: d.city.name, lat: String(d.city.lat), lon: String(d.city.lon), tz: String(d.city.tz) });
                if (d.name) q.set('name', d.name);
                if (d.city.manualTimezone && d.city.timezone) q.set('tzid', d.city.timezone);
                saveChart(q.toString());
                navigate(`${hi ? '/hi' : ''}/kundali/?use=chart${kind === 'year_report' ? '&for=year-report' : ''}`);
              }}
            />
          </div>
        </section>
      )}

      {sample && kind !== 'match_report' && (
        <section className="section" data-testid="kr-sample-compare">
          <div className="section-head"><div><h2>{hi ? 'मुफ़्त कुंडली, सालाना रिपोर्ट और पूरी कुंडली रिपोर्ट में फ़र्क़' : 'Free Kundli, Year-Ahead and Complete Kundli: the difference'}</h2></div></div>
          <ReportCompare lang={hi ? 'hi' : 'en'} currency={currency} />
        </section>
      )}

      {r && !(kind === 'bundle' && unlocked) && (
        <section className="section white">
          <div className="space-y-4" style={{ display: 'grid', gap: 16 }}>
            {r.sections.map(s => <Section key={s.id} s={s} lang={hi ? 'hi' : 'en'} />)}
          </div>
          {unlocked && (
            <p style={{ marginTop: 16 }}><button type="button" className="btn secondary" data-testid="kr-print" onClick={() => window.print()}>{T.print}</button></p>
          )}
          <p className="small muted" style={{ marginTop: 16 }}>
            {T.disclaimer}
          </p>
        </section>
      )}

      <CheckoutRegionModal lang={lang} open={regionOpen} onOpenChange={setRegionOpen} priceForCurrency={c => paidPriceLabel(kind, c)}
        onConfirm={sel => { setRegionOpen(false); pay(sel); }} />
    </PajPage>
  );
}
