/**
 * Dec 2026 — the Kundli planet table with Nakshatra (pada), status (exalted / debilitated /
 * own / Moolatrikona …, degree-aware) and combust markers. English and Hindi.
 * `hideHouse` is used for the birth-time-unknown Chandra Kundli (houses would be a guess).
 */
import { TermTip } from '@/components/vedic/TermTip';
import { formatDegreeInSign } from '@/lib/vedic/formatDegree';
import { nakshatraAt, planetDignity, isCombust, DIGNITY_SHORT, NAKSHATRA_HI, PLANET_HI, RASHI_HI } from '@/lib/vedic/planetTableExtras';

interface P { name: string; sign: string; signIndex: number; house: number; longitude: number; retrograde: boolean; combust?: boolean }

const TONE: Record<string, React.CSSProperties> = {
  good: { background: '#e7f4ea', color: '#1d5b2c', border: '1px solid #b7dcc0' },
  plain: { background: 'transparent', color: 'inherit', border: '1px solid var(--line, #ddd)' },
  care: { background: '#fdf3e1', color: '#7a4b06', border: '1px solid #f0d3a0' },
};
const pill: React.CSSProperties = { display: 'inline-block', borderRadius: 999, padding: '1px 8px', fontSize: 12, marginRight: 4, whiteSpace: 'nowrap' };

export function PlanetTable({ planets, lang = 'en', hideHouse = false }: { planets: P[]; lang?: 'en' | 'hi'; hideHouse?: boolean }) {
  const hi = lang === 'hi';
  const sun = planets.find(p => p.name === 'Sun');
  return (
    <div className="table-scroll" style={{ marginTop: 16 }}>
      <table data-testid="planet-table" className="data-table" style={{ width: '100%' }}>
        <thead>
          <tr>
            <th><TermTip id="graha" lang={lang}>{hi ? 'ग्रह' : 'Planet'}</TermTip></th>
            <th>{hi ? 'राशि' : 'Sign'}</th>
            {!hideHouse && <th><TermTip id="bhava" lang={lang}>{hi ? 'भाव' : 'House'}</TermTip></th>}
            <th><TermTip id="planetDegree" lang={lang}>{hi ? 'अंश' : 'Degrees'}</TermTip></th>
            <th><TermTip id="nakshatra" lang={lang}>{hi ? 'नक्षत्र (चरण)' : 'Nakshatra (pada)'}</TermTip></th>
            <th><TermTip id="dignity" lang={lang}>{hi ? 'स्थिति' : 'Status'}</TermTip></th>
          </tr>
        </thead>
        <tbody>
          {planets.map(p => {
            const nk = nakshatraAt(p.longitude);
            const dig = planetDignity(p.name, p.longitude);
            const d = dig ? DIGNITY_SHORT[dig] : null;
            const combust = p.combust ?? (sun && p.name !== 'Sun' ? isCombust(p.name, p.longitude, sun.longitude, p.retrograde) : false);
            const node = p.name === 'Rahu' || p.name === 'Ketu';
            return (
              <tr key={p.name} data-testid={`planet-row-${p.name}`}>
                <td>
                  {node ? <TermTip id={p.name.toLowerCase()} lang={lang}>{hi ? PLANET_HI[p.name] : p.name}</TermTip> : (hi ? PLANET_HI[p.name] ?? p.name : p.name)}
                  {p.retrograde && !node ? <> (<TermTip id="retrograde" lang={lang}>{hi ? 'व' : 'R'}</TermTip>)</> : ''}
                </td>
                <td>{hi ? RASHI_HI[p.signIndex - 1] ?? p.sign : p.sign}</td>
                {!hideHouse && <td>{p.house}</td>}
                <td>{formatDegreeInSign(p.longitude)}</td>
                <td data-testid={`planet-nakshatra-${p.name}`}>
                  <a className="underline" href={`/nakshatra/${nk.slug}/`}>{hi ? NAKSHATRA_HI[nk.name] ?? nk.name : nk.name}</a> ({nk.pada})
                </td>
                <td data-testid={`planet-status-${p.name}`}>
                  {d && d.en !== '—' && <span style={{ ...pill, ...TONE[d.tone] }}>{hi ? d.hi : d.en}</span>}
                  {combust && <span data-testid={`planet-combust-${p.name}`} style={{ ...pill, ...TONE.plain }}><TermTip id="combust" lang={lang}>{hi ? 'अस्त' : 'Combust'}</TermTip></span>}
                  {p.retrograde && !node && <span style={{ ...pill, ...TONE.plain }}>{hi ? 'वक्री' : 'Retrograde'}</span>}
                  {(!d || d.en === '—') && !combust && !(p.retrograde && !node) && <span className="muted">—</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default PlanetTable;
