/**
 * Dec 2026 — "Comparing with other software?" on /kundali and /hi/kundali.
 *
 * Users check our chart against Drik Panchang, AstroSage, Prokerala and others. Small
 * differences almost always come from a setting, not an error: the ayanamsa, mean vs true
 * Rahu, the birth time zone, or rounding. This box shows the exact settings this chart used
 * and how to match them, so a user can line the two up before deciding which is "right".
 */
import type { KundaliData } from '@/services/kundaliService';
import { TermTip } from '@/components/vedic/TermTip';

type Lang = 'en' | 'hi';

export interface CompareRow { label: string; value: string; key: keyof typeof COMPARE_TERM }

/** Glossary term per settings row (TermTip). */
export const COMPARE_TERM = {
  ayanamsa: 'ayanamsaChoice', node: 'nodeMethod', houses: 'wholeSignHouses', dasha: 'dashaYear', tz: 'birthTimeZone',
} as const;

const dms = (deg: number) => {
  const d = Math.floor(deg), mFloat = (deg - d) * 60, m = Math.floor(mFloat), s = Math.round((mFloat - m) * 60);
  return `${d}°${String(m).padStart(2, '0')}′${String(s === 60 ? 59 : s).padStart(2, '0')}″`;
};

/** The settings this chart was computed with (exported for tests). */
export function compareRows(data: KundaliData, lang: Lang = 'en'): CompareRow[] {
  const hi = lang === 'hi';
  const ay = data.ayanamsa && data.ayanamsa.id !== 'lahiri' ? data.ayanamsa : null;
  const ayValue = data.ayanamsa?.valueDeg ?? data.ayanamsaValueDeg;
  const ayName = ay ? ay.name : (hi ? 'लाहिड़ी (चित्रापक्ष) — भारत सरकार का मानक' : 'Lahiri (Chitrapaksha) — Government of India standard');
  const tz = data.birthTimezone;
  const trueNode = data.nodeMethod === 'true';
  const rows: CompareRow[] = [
    { label: hi ? 'अयनांश' : 'Ayanamsa', key: 'ayanamsa',  value: ay?.id === 'tropical' ? (hi ? 'सायन (बिना अयनांश)' : 'Tropical (none)') : `${ayName}${typeof ayValue === 'number' ? ` · ${dms(ayValue)}${hi ? ' आपके जन्म पर' : ' at your birth'}` : ''}` },
    { label: hi ? 'राहु-केतु' : 'Rahu/Ketu', key: 'node',  value: trueNode ? (hi ? 'सही (true node)' : 'True node') : (hi ? 'मध्यम (mean node)' : 'Mean node') },
    { label: hi ? 'भाव' : 'Houses', key: 'houses',  value: hi ? 'राशि = भाव (लग्न की राशि पहला भाव); भाव चलित (श्रीपति) अलग से नीचे' : 'Whole sign (the Lagna’s sign is house 1); Bhava Chalit (Sripati) shown separately below' },
    { label: hi ? 'दशा' : 'Dasha', key: 'dasha',  value: hi ? 'विंशोत्तरी, जन्म नक्षत्र से; 1 वर्ष = 365.25 दिन' : 'Vimshottari from the birth Nakshatra; 1 year = 365.25 days' },
  ];
  if (tz) rows.push({ label: hi ? 'समय क्षेत्र' : 'Time zone', key: 'tz',  value: `${tz.timezone} (${tz.utcOffsetLabel})` });
  return rows;
}

export function SoftwareCompareBox({ data, lang = 'en' }: { data: KundaliData; lang?: Lang }) {
  const hi = lang === 'hi';
  const rows = compareRows(data, lang);
  return (
    <details data-testid="kundali-compare-box" className="rounded-lg border border-border bg-muted/40 p-3 text-sm mb-3">
      <summary className="cursor-pointer font-semibold">{hi ? 'दूसरे सॉफ़्टवेयर से मिला रहे हैं?' : 'Comparing with other software?'}</summary>
      <p style={{ marginTop: 8 }}>
        {hi ? 'छोटे-मोटे फ़र्क लगभग हमेशा सेटिंग के कारण होते हैं, गलती के कारण नहीं। यह कुंडली इन सेटिंग से बनी है:'
          : 'Small differences almost always come from a setting, not a mistake. This chart was made with:'}
      </p>
      <table className="w-full text-left" style={{ marginTop: 6 }} data-testid="kundali-compare-rows">
        <tbody>
          {rows.map(r => (
            <tr key={r.label} className="border-t border-border/60 align-top">
              <th className="py-1 pr-3 font-medium whitespace-nowrap"><TermTip id={COMPARE_TERM[r.key]} lang={lang}>{r.label}</TermTip></th>
              <td className="py-1">{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="font-semibold" style={{ marginTop: 10 }}>{hi ? 'दूसरे सॉफ़्टवेयर से मिलान कैसे करें' : 'How to line it up'}</p>
      <ul className="list-disc pl-5" style={{ marginTop: 4 }}>
        {hi ? <>
          <li>दूसरे सॉफ़्टवेयर में अयनांश <strong>लाहिड़ी / चित्रापक्ष</strong> चुनें, और वही जन्म-समय और जन्म-स्थान डालें।</li>
          <li>राहु-केतु एक राशि या कुछ अंश अलग दिखें, तो ऊपर <strong>राहु-केतु</strong> में “सही राहु” चुनकर देखें — कई सॉफ़्टवेयर सही (true) राहु लेते हैं।</li>
          <li>ग्रहों के अंशों में 1–2 कला (arc-minute) का फ़र्क गोलाई के कारण आम है; पूरी राशि का फ़र्क हो तो अयनांश, राहु की सेटिंग या समय क्षेत्र (खासकर 1942–45 का युद्धकालीन समय) जाँचें।</li>
          <li>लग्न के अंश कुछ सॉफ़्टवेयर में 10 कला तक अलग हो सकते हैं (शहर के निर्देशांक या समय की गणना के फ़र्क से)। हमारा लग्न Swiss Ephemeris से मिलता है — ज़्यादातर ज्योतिष सॉफ़्टवेयर इसी पर बने हैं।</li>
          <li>नवांश जैसी वर्ग कुंडलियों में किनारे के पास वाले ग्रह पर हम अलग से “सॉफ़्टवेयर मिलान” नोट दिखाते हैं।</li>
        </> : <>
          <li>In the other software, choose the <strong>Lahiri / Chitrapaksha</strong> ayanamsa and enter the same birth time and place.</li>
          <li>If Rahu/Ketu differ by a degree or a sign, switch <strong>Rahu/Ketu</strong> above to “True node” — many programs use the true node.</li>
          <li>A difference of 1–2 arc-minutes in planet degrees is normal rounding. A whole-sign difference means a setting or the time zone differs (check war time, 1942–45, for Indian births).</li>
          <li>The Lagna degree can differ by up to about 10 arc-minutes between programs (different city coordinates or time handling). Our Lagna matches Swiss Ephemeris, the reference most astrology software is built on.</li>
          <li>In divisional charts such as the Navamsa, we flag any planet that sits close enough to an edge for other software to show the next sign.</li>
        </>}
      </ul>
    </details>
  );
}
