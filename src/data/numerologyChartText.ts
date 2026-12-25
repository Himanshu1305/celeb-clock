/**
 * Plain-language text for /numerology-chart. Our own wording: short tendencies for
 * reflection, never predictions or fate. Numbers 11/22/33 are the Western master numbers.
 */
import type { CoreKey } from '@/lib/numerologyChart';

export const CORE_INFO: Record<CoreKey, { label: string; from: string; what: string }> = {
  lifePath: { label: 'Life Path', from: 'your full date of birth', what: 'The main road of your life — the lessons and the kind of path that fits you.' },
  expression: { label: 'Destiny (Expression)', from: 'every letter of your full name', what: 'Your natural talents and the way you get things done. Prokerala calls this the Destiny Number.' },
  soulUrge: { label: 'Soul Urge (Heart’s Desire)', from: 'the vowels of your name', what: 'What you want deep down — what makes you feel fulfilled.' },
  personality: { label: 'Personality', from: 'the consonants of your name', what: 'How others see you at first — the face you show the world.' },
  birthday: { label: 'Birthday', from: 'your day of birth', what: 'A special gift you bring, a smaller talent that supports your Life Path.' },
  maturity: { label: 'Maturity', from: 'Life Path + Destiny', what: 'What grows stronger after about age 35–40 — where your life is heading.' },
  balance: { label: 'Balance', from: 'the initials of your name', what: 'How you can steady yourself when things get hard.' },
};

/** One-line trait per number, used for the core numbers. */
export const NUMBER_TRAIT: Record<number, string> = {
  1: 'leader and self-starter — independent, original, wants to go first',
  2: 'peacemaker — sensitive, patient, at its best in partnership',
  3: 'communicator — creative, expressive, social and optimistic',
  4: 'builder — practical, disciplined, steady and reliable',
  5: 'free spirit — curious, adaptable, loves change and travel',
  6: 'carer — responsible, loving, focused on home and family',
  7: 'thinker — analytical, private, drawn to deeper questions',
  8: 'achiever — ambitious, good with money and authority',
  9: 'humanitarian — generous, idealistic, wants to help widely',
  11: 'master number 11 — intuitive and inspiring, with a highly sensitive streak',
  22: 'master number 22 — the master builder; big, practical plans',
  33: 'master number 33 — the master teacher; care and service on a large scale',
};

export const PINNACLE_TEXT: Record<number, string> = {
  1: 'A stretch for standing on your own feet — starting things, taking charge, building confidence.',
  2: 'A stretch for patience and partnership — progress comes through cooperation and tact.',
  3: 'A stretch for self-expression — creativity, friends, speaking and writing open doors.',
  4: 'A stretch for hard work and foundations — steady effort, order and responsibility pay off.',
  5: 'A stretch of change and freedom — moves, travel and new experiences; adaptability is key.',
  6: 'A stretch centred on home and duty — family, marriage, care for others and community.',
  7: 'A stretch for study and inner growth — specialised knowledge, reflection, some solitude.',
  8: 'A stretch for career and money — ambition, authority and material results.',
  9: 'A stretch for giving and completing — broad interests, generosity and letting go of the old.',
  11: 'A master-number stretch — intuition, inspiration and public influence, with strong nerves needed.',
  22: 'A master-number stretch — the chance to build something large and lasting.',
};

export const CHALLENGE_TEXT: Record<number, string> = {
  0: 'The choice challenge — no single weakness is marked, so you face all of them and must choose your own direction.',
  1: 'Learning to stand up for yourself without becoming stubborn or bossy.',
  2: 'Learning not to be over-sensitive — trust yourself instead of waiting for others’ approval.',
  3: 'Learning to express yourself freely instead of scattering energy or hiding feelings.',
  4: 'Learning discipline and patience — finishing the work instead of resisting routine.',
  5: 'Learning to use freedom well — avoiding restlessness and excess.',
  6: 'Learning balance in responsibility — caring without controlling or carrying everyone.',
  7: 'Learning to trust and open up — not shutting yourself away or doubting everything.',
  8: 'Learning a healthy relationship with money and power — neither chasing nor fearing them.',
};

export const KARMIC_TEXT: Record<number, string> = {
  1: 'Building self-confidence and the courage to act on your own.',
  2: 'Learning tact, patience and teamwork.',
  3: 'Learning to express yourself and enjoy life.',
  4: 'Learning order, routine and steady hard work.',
  5: 'Learning to welcome change and new experiences.',
  6: 'Learning to accept responsibility for family and others.',
  7: 'Learning to look deeper — study, faith and trust in your own judgement.',
  8: 'Learning to handle money, authority and practical matters.',
  9: 'Learning compassion and a wider view beyond yourself.',
};

export const CYCLE_TEXT: Record<number, string> = {
  1: 'independence and self-reliance', 2: 'cooperation, relationships and patience', 3: 'creativity, friends and self-expression',
  4: 'work, structure and building', 5: 'change, travel and freedom', 6: 'home, family and responsibility',
  7: 'learning, reflection and inner growth', 8: 'career, money and achievement', 9: 'service, completion and a wider view',
  11: 'intuition and inspiration (master 11)', 22: 'big practical achievements (master 22)', 33: 'teaching and caring for many (master 33)',
};
