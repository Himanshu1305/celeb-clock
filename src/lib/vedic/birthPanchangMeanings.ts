/**
 * Dec 2026 (Prokerala-parity) — what each birth Panchang item traditionally says about a person,
 * in plain words. Balanced on purpose: each line names a strength and, where the tradition does,
 * one thing to watch — never poverty, illness or doom (BornClock tone rules). English + simple Hindi.
 */
export interface Meaning { en: string; hi: string }

export const WEEKDAY_MEANING: Meaning[] = [
  { en: 'Sunday (Sun): confident and independent, with a natural pull towards leadership and respect. Watch pride and a short temper.', hi: 'रविवार (सूर्य): आत्मविश्वासी और स्वतंत्र, नेतृत्व और सम्मान की ओर झुकाव। अहंकार और जल्दी गुस्से से बचें।' },
  { en: 'Monday (Moon): gentle, caring and good with people; moods can change quickly, so routine and rest help.', hi: 'सोमवार (चंद्र): कोमल, परवाह करने वाले और लोगों से अच्छा मेल। मन जल्दी बदलता है, इसलिए नियमित दिनचर्या और आराम मदद करते हैं।' },
  { en: 'Tuesday (Mars): brave, direct and hard-working, good in a crisis. Count to ten before reacting.', hi: 'मंगलवार (मंगल): साहसी, सीधे और मेहनती, मुश्किल में काम आने वाले। प्रतिक्रिया देने से पहले रुकें।' },
  { en: 'Wednesday (Mercury): quick-minded, good with words, numbers and trade. Finish what you start.', hi: 'बुधवार (बुध): तेज़ दिमाग, शब्दों, हिसाब और व्यापार में अच्छे। जो शुरू करें, पूरा करें।' },
  { en: 'Thursday (Jupiter): wise, respected and helpful, drawn to learning and teaching. Avoid over-promising.', hi: 'गुरुवार (गुरु): समझदार, सम्मानित और मददगार, पढ़ने-पढ़ाने की ओर झुकाव। ज़्यादा वादे करने से बचें।' },
  { en: 'Friday (Venus): warm, artistic and fond of comfort and beauty; good at relationships. Keep spending in check.', hi: 'शुक्रवार (शुक्र): स्नेही, कलात्मक, सुख-सुविधा पसंद और रिश्तों में अच्छे। खर्च पर नज़र रखें।' },
  { en: 'Saturday (Saturn): patient, disciplined and steady; success comes slowly but lasts. Make time for rest and joy.', hi: 'शनिवार (शनि): धैर्यवान, अनुशासित और स्थिर; सफलता धीरे आती है पर टिकती है। आराम और खुशी के लिए भी समय रखें।' },
];

/** Tithi meaning by number within the paksha (1 = Pratipada … 15 = Purnima / Amavasya, see TITHI_15). */
export const TITHI_MEANING: Meaning[] = [
  { en: 'Pratipada (1st): a starter — eager to begin new things; learn to see them through.', hi: 'प्रतिपदा: नई शुरुआत करने वाले; काम पूरा करने की आदत डालें।' },
  { en: 'Dwitiya (2nd): steady and practical, good at building things step by step.', hi: 'द्वितीया: स्थिर और व्यावहारिक, धीरे-धीरे चीज़ें बनाने में अच्छे।' },
  { en: 'Tritiya (3rd): sociable and cheerful, with a talent for arts and conversation.', hi: 'तृतीया: मिलनसार और खुशमिज़ाज, कला और बातचीत में अच्छे।' },
  { en: 'Chaturthi (4th): clever and determined, good at solving problems; avoid needless arguments.', hi: 'चतुर्थी: चतुर और दृढ़, समस्या सुलझाने में अच्छे; बेवजह बहस से बचें।' },
  { en: 'Panchami (5th): bright and studious, drawn to knowledge and the scriptures; generous to others.', hi: 'पंचमी: बुद्धिमान और पढ़ाई में रुचि, ज्ञान की ओर झुकाव; दूसरों के प्रति उदार।' },
  { en: 'Shashthi (6th): energetic and competitive, good in service and in tough jobs.', hi: 'षष्ठी: ऊर्जावान और प्रतिस्पर्धी, सेवा और कठिन कामों में अच्छे।' },
  { en: 'Saptami (7th): sincere and cooperative, good in partnerships and travel.', hi: 'सप्तमी: ईमानदार और सहयोगी, साझेदारी और यात्रा में अच्छे।' },
  { en: 'Ashtami (8th): deep and resilient, with strong inner strength; learn to trust others.', hi: 'अष्टमी: गहरे और मज़बूत, भीतर से शक्तिशाली; दूसरों पर भरोसा करना सीखें।' },
  { en: 'Navami (9th): bold and protective, ready to fight for what is right; keep anger in check.', hi: 'नवमी: साहसी और रक्षा करने वाले, सही के लिए लड़ने को तैयार; गुस्से पर काबू रखें।' },
  { en: 'Dashami (10th): dutiful and successful in work, respected for doing the right thing.', hi: 'दशमी: कर्तव्यनिष्ठ और काम में सफल, सही करने के लिए सम्मान पाते हैं।' },
  { en: 'Ekadashi (11th): devoted and disciplined, with a spiritual streak and good self-control.', hi: 'एकादशी: श्रद्धालु और अनुशासित, आध्यात्मिक झुकाव और अच्छा संयम।' },
  { en: 'Dwadashi (12th): generous and kind, happy giving to others; save a little for yourself too.', hi: 'द्वादशी: उदार और दयालु, दूसरों को देकर खुश; थोड़ा अपने लिए भी बचाएँ।' },
  { en: 'Trayodashi (13th): charming and lucky in friendships, fond of comfort and good things.', hi: 'त्रयोदशी: आकर्षक, दोस्ती में भाग्यशाली, सुख-सुविधा पसंद।' },
  { en: 'Chaturdashi (14th): strong-willed and intense, able to finish hard tasks; rest well.', hi: 'चतुर्दशी: दृढ़ इच्छाशक्ति वाले, कठिन काम पूरा करने में सक्षम; आराम भी ज़रूरी।' },
  { en: 'Purnima (full moon): bright, popular and complete in nature — warm-hearted and generous.', hi: 'पूर्णिमा: तेजस्वी, लोकप्रिय और संपूर्ण स्वभाव — स्नेही और उदार।' },
  { en: 'Amavasya (new moon): private, intuitive and spiritual, with deep inner strength; let others help you.', hi: 'अमावस्या: एकांतप्रिय, अंतर्ज्ञानी और आध्यात्मिक, भीतर से मज़बूत; दूसरों की मदद लेने दें।' },
];
export function tithiMeaning(tithiName: string): Meaning | null {
  const n = tithiName.toLowerCase();
  const order = ['pratipada', 'dwitiya', 'tritiya', 'chaturthi', 'panchami', 'shashthi', 'saptami', 'ashtami', 'navami', 'dashami', 'ekadashi', 'dwadashi', 'trayodashi', 'chaturdashi', 'purnima', 'amavasya'];
  const i = order.findIndex(o => n.includes(o));
  return i >= 0 ? TITHI_MEANING[i] : null;
}

/** The 27 Panchang yogas (Vishkambha → Vaidhriti). */
export const YOGA_MEANING: Record<string, Meaning> = {
  Vishkambha: { en: 'Vishkambha: strong and able to overcome obstacles; a winner when challenged.', hi: 'विष्कुंभ: मज़बूत, बाधाओं को पार करने वाले।' },
  Priti: { en: 'Priti: loving and well-liked, good at keeping relationships warm.', hi: 'प्रीति: प्रेमपूर्ण और लोकप्रिय, रिश्ते निभाने में अच्छे।' },
  Ayushman: { en: 'Ayushman: healthy, energetic and steady through life.', hi: 'आयुष्मान: ऊर्जावान और जीवन में स्थिर।' },
  Saubhagya: { en: 'Saubhagya: fortunate and cheerful, with good family happiness.', hi: 'सौभाग्य: भाग्यशाली और प्रसन्न, परिवार का सुख।' },
  Shobhana: { en: 'Shobhana: graceful and attractive, fond of beauty and order.', hi: 'शोभन: सुंदर और आकर्षक, सुंदरता और व्यवस्था पसंद।' },
  Atiganda: { en: 'Atiganda: determined and tough when it counts; patience brings the best results.', hi: 'अतिगंड: ज़रूरत पड़ने पर दृढ़ और मज़बूत; धैर्य से सबसे अच्छे परिणाम।' },
  Sukarma: { en: 'Sukarma: does good work and is respected for it; generous in deeds.', hi: 'सुकर्मा: अच्छे काम करने वाले, इसके लिए सम्मान पाते हैं।' },
  Dhriti: { en: 'Dhriti: patient and steady, keeps going when others stop.', hi: 'धृति: धैर्यवान और स्थिर, दूसरों के रुकने पर भी चलते रहते हैं।' },
  Shula: { en: 'Shula: sharp, focused and truthful; can be quick to anger — calm words open more doors.', hi: 'शूल: तेज़, केंद्रित और सच्चे; गुस्सा जल्दी आ सकता है — शांत शब्द ज़्यादा दरवाज़े खोलते हैं।' },
  Ganda: { en: 'Ganda: strong-minded and principled; learn to bend a little in relationships.', hi: 'गंड: दृढ़ और सिद्धांतवादी; रिश्तों में थोड़ा झुकना सीखें।' },
  Vriddhi: { en: 'Vriddhi: growth-minded — wealth, knowledge and family tend to grow steadily.', hi: 'वृद्धि: बढ़ोतरी वाले — धन, ज्ञान और परिवार धीरे-धीरे बढ़ते हैं।' },
  Dhruva: { en: 'Dhruva: stable and reliable, with fixed goals and loyal friendships.', hi: 'ध्रुव: स्थिर और भरोसेमंद, तय लक्ष्य और पक्की दोस्ती।' },
  Vyaghata: { en: 'Vyaghata: bold and direct; choose words with care to keep peace.', hi: 'व्याघात: साहसी और सीधे; शांति के लिए शब्द सोच-समझकर चुनें।' },
  Harshana: { en: 'Harshana: joyful and good-humoured, spreads happiness around.', hi: 'हर्षण: खुशमिज़ाज, आसपास खुशी फैलाते हैं।' },
  Vajra: { en: 'Vajra: strong as a diamond — firm, hard-working and protective.', hi: 'वज्र: हीरे जैसे मज़बूत — दृढ़, मेहनती और रक्षा करने वाले।' },
  Siddhi: { en: 'Siddhi: capable and skilled, often succeeds at what they set out to do.', hi: 'सिद्धि: सक्षम और कुशल, जो ठानते हैं अक्सर पूरा करते हैं।' },
  Vyatipata: { en: 'Vyatipata: resourceful in hard times; take big decisions slowly and with advice.', hi: 'व्यतीपात: मुश्किल में भी उपाय निकालने वाले; बड़े फैसले धीरे और सलाह से लें।' },
  Variyana: { en: 'Variyana: comfort-loving and generous, enjoys the good things of life.', hi: 'वरीयान: सुख-प्रिय और उदार, जीवन की अच्छी चीज़ों का आनंद लेते हैं।' },
  Parigha: { en: 'Parigha: persistent and able to push through barriers; patience pays.', hi: 'परिघ: लगनशील, रुकावटें पार करने वाले; धैर्य का फल मिलता है।' },
  Shiva: { en: 'Shiva: calm, spiritual and kind, respected for wisdom.', hi: 'शिव: शांत, आध्यात्मिक और दयालु, समझदारी के लिए सम्मानित।' },
  Siddha: { en: 'Siddha: accomplished and practical, good at getting things done.', hi: 'सिद्ध: कुशल और व्यावहारिक, काम पूरा करने में अच्छे।' },
  Sadhya: { en: 'Sadhya: disciplined and well-mannered, achieves goals through effort.', hi: 'साध्य: अनुशासित और विनम्र, मेहनत से लक्ष्य पाते हैं।' },
  Shubha: { en: 'Shubha: auspicious and good-natured, brings luck to family.', hi: 'शुभ: शुभ और अच्छे स्वभाव वाले, परिवार के लिए भाग्यशाली।' },
  Shukla: { en: 'Shukla: honest and clear-minded, with a clean, simple way of living.', hi: 'शुक्ल: ईमानदार और साफ़ सोच वाले, सादा जीवन।' },
  Brahma: { en: 'Brahma: thoughtful and learned, drawn to knowledge and good advice.', hi: 'ब्रह्म: विचारशील और ज्ञानी, अच्छी सलाह देने वाले।' },
  Indra: { en: 'Indra: ambitious and commanding, with a taste for leadership and comfort.', hi: 'इंद्र: महत्वाकांक्षी, नेतृत्व और सुख-सुविधा की चाह।' },
  Vaidhriti: { en: 'Vaidhriti: independent and strong-willed; teamwork brings the best results.', hi: 'वैधृति: स्वतंत्र और दृढ़; मिलकर काम करने से सबसे अच्छे परिणाम।' },
};
export function yogaMeaning(name: string): Meaning | null {
  const k = Object.keys(YOGA_MEANING).find(y => y.toLowerCase() === name.toLowerCase() || (name.toLowerCase() === 'soola' && y === 'Shula') || (name.toLowerCase() === 'sula' && y === 'Shula'));
  return k ? YOGA_MEANING[k] : null;
}

/** The 11 Karanas. */
export const KARANA_MEANING: Record<string, Meaning> = {
  Bava: { en: 'Bava: confident and hard-working, does well in steady jobs.', hi: 'बव: आत्मविश्वासी और मेहनती, स्थिर काम में अच्छे।' },
  Balava: { en: 'Balava: learned and religious-minded, respected in the family.', hi: 'बालव: ज्ञानी और धार्मिक विचार वाले, परिवार में सम्मानित।' },
  Kaulava: { en: 'Kaulava: friendly and loving, good at keeping friends for life.', hi: 'कौलव: मित्रवत और प्रेमपूर्ण, जीवन भर दोस्ती निभाने वाले।' },
  Taitila: { en: 'Taitila: charming, soft-spoken and artistic, with a quick mind.', hi: 'तैतिल: आकर्षक, मधुरभाषी और कलात्मक, तेज़ दिमाग।' },
  Garaja: { en: 'Garaja: hard-working and home-loving, good with land and farming.', hi: 'गरज: मेहनती और घर-प्रिय, ज़मीन और खेती में अच्छे।' },
  Vanija: { en: 'Vanija: a natural trader — practical and good with money and deals.', hi: 'वणिज: स्वाभाविक व्यापारी — व्यावहारिक, पैसे और सौदों में अच्छे।' },
  Vishti: { en: 'Vishti (Bhadra): bold and energetic; channel the energy into useful work.', hi: 'विष्टि (भद्रा): साहसी और ऊर्जावान; ऊर्जा को अच्छे काम में लगाएँ।' },
  Shakuni: { en: 'Shakuni: clever and strategic, good at advising and planning.', hi: 'शकुनि: चतुर और रणनीतिक, सलाह और योजना में अच्छे।' },
  Chatushpada: { en: 'Chatushpada: dutiful and caring, fond of animals and nature.', hi: 'चतुष्पद: कर्तव्यनिष्ठ और परवाह करने वाले, पशु और प्रकृति प्रेमी।' },
  Naga: { en: 'Naga: determined and resilient, with strong survival instincts.', hi: 'नाग: दृढ़ और मज़बूत, कठिनाई में टिके रहने वाले।' },
  Kimstughna: { en: 'Kimstughna: thoughtful and good at finishing what others leave half-done.', hi: 'किंस्तुघ्न: विचारशील, दूसरों के अधूरे काम पूरे करने में अच्छे।' },
};
export function karanaMeaning(name: string): Meaning | null {
  const n = name.toLowerCase();
  const k = Object.keys(KARANA_MEANING).find(y => n.startsWith(y.toLowerCase()) || (n.startsWith('vishti') && y === 'Vishti') || (n.includes('kinstughna') && y === 'Kimstughna') || (n === 'gara' && y === 'Garaja'));
  return k ? KARANA_MEANING[k] : null;
}
