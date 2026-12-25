/**
 * Dec 2026 — "Ask the AI astrologer about this match" (KundliGPT-style).
 * Turns the /api/kundali-match result (the SAME numbers the page shows) into a MATCH FACTS block
 * for the chat system prompt, plus the month-years / exact days the reply may cite, so the chat's
 * date guards accept the joint windows. Pure function — no model, no I/O.
 */

export interface MatchChatContext {
  block: string;
  monthYears: string[];
  days: string[];
}

export interface PartnerSummary {
  planets?: string[];
  dasha?: string;
}

const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December';

/** Words that must never appear in a match-mode answer (fear / outcome talk about the couple). */
export const MATCH_BANNED_RE = /\b(divorce[ds]?|separation|separated|break\s?-?up|split\s+up|widow(?:ed|hood)?|failed marriage|marriage (?:will|would) fail)\b/gi;

export function scanMatchReply(text: string): string[] {
  return [...new Set((text.match(MATCH_BANNED_RE) || []).map(s => s.toLowerCase()))];
}

export function buildMatchChatContext(m: any, names: { a?: string; b?: string } = {}, partner: PartnerSummary = {}): MatchChatContext {
  const A = names.a && names.a !== 'Person A' ? `${names.a} (Person A)` : 'Person A';
  const B = names.b && names.b !== 'Person B' ? `${names.b} (Person B)` : 'Person B';
  const g = m?.groom === 'B' ? 'B' : 'A';
  const gm = m?.gunaMilan || {};
  const lines: string[] = [];
  lines.push('MATCH FACTS (computed — copy every number and date exactly; never invent one):');
  lines.push(`- The couple: ${A} is the ${g === 'A' ? 'groom (boy)' : 'bride (girl)'}; ${B} is the ${g === 'A' ? 'bride (girl)' : 'groom (boy)'}.`);
  const pp = m?.people || {};
  if (pp.a) lines.push(`- ${A}: Moon in ${pp.a.rashi}, ${pp.a.nakshatra} pada ${pp.a.pada}; Lagna ${pp.a.lagna}.`);
  if (pp.b) lines.push(`- ${B}: Moon in ${pp.b.rashi}, ${pp.b.nakshatra} pada ${pp.b.pada}; Lagna ${pp.b.lagna}.`);
  if (partner.dasha) lines.push(`- ${B} is running: ${partner.dasha}.`);
  if (partner.planets?.length) lines.push(`- ${B}'s planets: ${partner.planets.join(' | ')}`);
  lines.push(`- North Indian Guna Milan (Ashtakoota): ${gm.total}/36 (${gm.compatibility ?? ''}).`);
  if (Array.isArray(gm.kootas)) lines.push(`- The 8 kootas: ${gm.kootas.map((k: any) => `${k.label} ${k.score}/${k.max}`).join(', ')}.`);
  if (Array.isArray(gm.doshas)) {
    const ds = gm.doshas.filter((d: any) => d.present);
    lines.push(`- Doshas: ${ds.length ? ds.map((d: any) => `${d.name} present${d.cancelled ? ' but CANCELLED' : ' and not cancelled'}`).join('; ') : 'none present'}.`);
  }
  if (m?.manglik) lines.push(`- Manglik: ${m.manglik.note}`);
  if (m?.porutham) {
    const rj = m.porutham.poruthams?.find((p: any) => p.key === 'rajju');
    const vd = m.porutham.poruthams?.find((p: any) => p.key === 'vedha');
    lines.push(`- South Indian 10 Porutham: ${m.porutham.metCount}/10 met (${m.porutham.verdict}); Rajju ${rj?.met ? 'OK' : 'Rajju Dosha'}; Vedha ${vd?.met ? 'OK' : 'Vedha Dosha'}.`);
  }
  const ov = m?.timing?.overlaps || [];
  if (m?.warnings?.minor) {
    lines.push('- One or both people are under 18: give NO marriage timing at all.');
  } else {
    lines.push(`- Windows when BOTH are in a favourable marriage period: ${ov.length ? ov.map((o: any) => o.range).join('; ') : 'none in the near future'}.`);
    const wa = m?.timing?.personA?.windows?.[0]?.range, wb = m?.timing?.personB?.windows?.[0]?.range;
    if (wa) lines.push(`- ${A}'s own next favourable period: ${wa}.`);
    if (wb) lines.push(`- ${B}'s own next favourable period: ${wb}.`);
  }
  if (m?.synthesis?.verdict) lines.push(`- Overall reading shown on the page: ${m.synthesis.verdict}`);
  lines.push('');
  lines.push('MATCH MODE RULES:');
  lines.push('- The user is asking about this COUPLE. Answer about the two of them together, using the MATCH FACTS first, then each person\'s chart.');
  lines.push('- Refer to them as written above (names or Person A / Person B).');
  lines.push('- Never say the marriage will succeed or fail. Never use the words divorce, separation, break-up or widow. Say what the charts favour and what needs care, plainly.');
  lines.push('- Marriage timing: use ONLY the joint windows and each person\'s next period listed in MATCH FACTS — copy the month-year ranges exactly.');
  lines.push('- A cancelled dosha is a light point, not a red flag — say so when it comes up.');
  lines.push('- What to do: free, practical steps first (talking openly, a shared budget, regular check-ups); a prayer or puja only as optional ("if it suits your faith").');
  lines.push('- End with the usual NEXT: line — three short follow-up questions about the couple.');
  const block = lines.join('\n');
  const monthYears = [...new Set((block.match(new RegExp(`\\b(?:${MONTHS})\\s+\\d{4}\\b`, 'g')) || []))];
  const days = [...new Set((block.match(new RegExp(`\\b\\d{1,2}\\s+(?:${MONTHS})\\s+\\d{4}\\b`, 'g')) || []))];
  return { block, monthYears, days };
}
