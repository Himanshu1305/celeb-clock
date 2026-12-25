/** Dec 2026 — names and plain notes for the Panchang extras (no engine imports: safe for the client bundle). */
export type SpecialYogaKey = 'sarvarthaSiddhi' | 'amritSiddhi' | 'guruPushya' | 'raviPushya' | 'dwipushkar' | 'tripushkar' | 'raviYoga';
export type PanchakaKind = 'good' | 'mrityu' | 'agni' | 'raja' | 'chora' | 'roga';

export const SPECIAL_YOGA_INFO: Record<SpecialYogaKey, { en: string; hi: string; note: string; noteHi: string }> = {
  sarvarthaSiddhi: { en: 'Sarvartha Siddhi Yoga', hi: 'सर्वार्थ सिद्धि योग', note: 'good for starting almost any work', noteHi: 'लगभग हर शुभ काम शुरू करने के लिए अच्छा' },
  amritSiddhi: { en: 'Amrit Siddhi Yoga', hi: 'अमृत सिद्धि योग', note: 'very good for new starts and purchases', noteHi: 'नई शुरुआत और खरीदारी के लिए बहुत अच्छा' },
  guruPushya: { en: 'Guru Pushya Yoga', hi: 'गुरु पुष्य योग', note: 'traditionally the best time to buy gold, property or start study', noteHi: 'सोना, संपत्ति खरीदने या पढ़ाई शुरू करने का सबसे शुभ समय माना जाता है' },
  raviPushya: { en: 'Ravi Pushya Yoga', hi: 'रवि पुष्य योग', note: 'good for buying, medicine and new starts', noteHi: 'खरीदारी, दवा और नई शुरुआत के लिए अच्छा' },
  dwipushkar: { en: 'Dwipushkar Yoga', hi: 'द्विपुष्कर योग', note: 'what you do now tends to repeat — good for gains, avoid losses and sad tasks', noteHi: 'इस समय किया काम दोहराता है — लाभ के काम करें, नुकसान वाले काम टालें' },
  tripushkar: { en: 'Tripushkar Yoga', hi: 'त्रिपुष्कर योग', note: 'what you do now tends to repeat three times — good for gains, avoid losses', noteHi: 'इस समय किया काम तीन बार दोहराता है — लाभ के काम करें, नुकसान वाले काम टालें' },
  raviYoga: { en: 'Ravi Yoga', hi: 'रवि योग', note: 'removes many faults of the day — good for important work', noteHi: 'दिन के कई दोष दूर करता है — ज़रूरी काम के लिए अच्छा' },
};
export const PANCHAKA_INFO: Record<PanchakaKind, { en: string; hi: string }> = {
  good: { en: 'Good Muhurta', hi: 'शुभ मुहूर्त' },
  mrityu: { en: 'Mrityu Panchaka', hi: 'मृत्यु पंचक' },
  agni: { en: 'Agni Panchaka', hi: 'अग्नि पंचक' },
  raja: { en: 'Raja Panchaka', hi: 'राज पंचक' },
  chora: { en: 'Chora Panchaka', hi: 'चोर पंचक' },
  roga: { en: 'Roga Panchaka', hi: 'रोग पंचक' },
};
