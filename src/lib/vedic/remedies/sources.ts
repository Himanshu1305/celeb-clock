/**
 * Source labels for remedies. Each remedy cites ONE of these. Where a practice
 * has no classical text behind it, it is labelled honestly as popular practice
 * rather than attributed to a book it does not come from.
 *
 * Mantra texts were checked on 24 Oct 2026: the nine beej mantras and their
 * traditional japa counts against vedicmarga.com/navagraha-beej-mantras (Shani
 * also against drikpanchang.com shani-mantras); the Navagraha Stotra attribution
 * ("iti shri vyasa virachitam navagraha stotram") against sanskritdocuments.org;
 * the Maha Mrityunjaya mantra as Rigveda 7.59.12 against Wikipedia; Aditya
 * Hridayam as Valmiki Ramayana, Yuddha Kanda sarga 105 against valmikiramayan.net.
 */
export const SRC = {
  beej: 'Navagraha beej mantra (traditional graha-japa manuals)',
  navagrahaStotra: 'Navagraha Stotra, attributed to Vyasa',
  mahaMrityunjaya: 'Maha Mrityunjaya mantra — Rigveda 7.59.12 (also in the Yajurveda)',
  hanumanChalisa: 'Hanuman Chalisa — Goswami Tulsidas',
  adityaHridayam: 'Aditya Hridayam — Valmiki Ramayana, Yuddha Kanda (sarga 105)',
  panchakshari: 'Om Namah Shivaya (Panchakshari) — Shaiva tradition (Sri Rudram, Yajurveda)',
  vara: 'Weekday (vara) vrat tradition — each weekday is ruled by its planet',
  daan: 'Navagraha daan tradition (graha-shanti practice)',
  lalKitab: 'Lal Kitab (folk remedy tradition)',
  grahaShanti: 'Graha Shanti / Navagraha puja tradition (Parashari remedial practice, BPHS)',
  devata: 'Popular graha–devata tradition (each planet paired with a deity)',
  shraddha: 'Shraddha and Pitru Paksha tradition (Puranic and Dharmashastra)',
  temple: 'Temple tradition (verified temple list)',
  matching: 'Popular Jyotish practice for Ashtakoota matching',
  bphs: 'Brihat Parashara Hora Shastra (BPHS)',
  gemTradition: 'Ratna (gemstone) tradition — read through the full chart, as on /gemstones',
  dasharathaShani: 'Shani Stotra attributed to King Dasharatha (traditional recitation)',
  ganesha: 'Om Gam Ganapataye Namah — Ganapati tradition',
  gandamool: 'Gandamool Shanti custom — 27th day after birth or the next recurrence of the birth nakshatra (as given by Drik Panchang)',
  sense: 'Practical, constructive habit (no special source needed)',
} as const;

/**
 * The same source labels in Hindi, for the Hindi remedy pages (/hi/upay, /hi/sade-sati …),
 * which showed these English labels under every remedy. Book and deity names are kept as
 * Hindi readers know them.
 */
export const SRC_HI: Record<string, string> = {
  [SRC.beej]: 'नवग्रह बीज मंत्र (पारंपरिक ग्रह-जप ग्रंथ)',
  [SRC.navagrahaStotra]: 'नवग्रह स्तोत्र, महर्षि व्यास रचित',
  [SRC.mahaMrityunjaya]: 'महामृत्युंजय मंत्र — ऋग्वेद 7.59.12 (यजुर्वेद में भी)',
  [SRC.hanumanChalisa]: 'हनुमान चालीसा — गोस्वामी तुलसीदास',
  [SRC.adityaHridayam]: 'आदित्य हृदय स्तोत्र — वाल्मीकि रामायण, युद्ध कांड (सर्ग 105)',
  [SRC.panchakshari]: 'ॐ नमः शिवाय (पंचाक्षरी) — शैव परंपरा (श्री रुद्रम्, यजुर्वेद)',
  [SRC.vara]: 'वार-व्रत परंपरा — हर वार का स्वामी एक ग्रह',
  [SRC.daan]: 'नवग्रह दान परंपरा (ग्रह-शांति)',
  [SRC.lalKitab]: 'लाल किताब (लोक-उपाय परंपरा)',
  [SRC.grahaShanti]: 'ग्रह शांति / नवग्रह पूजा परंपरा (पाराशरी उपाय, बृहत् पाराशर होरा शास्त्र)',
  [SRC.devata]: 'लोक-प्रचलित ग्रह–देवता परंपरा (हर ग्रह के साथ एक देवता)',
  [SRC.shraddha]: 'श्राद्ध और पितृ पक्ष परंपरा (पुराण और धर्मशास्त्र)',
  [SRC.temple]: 'मंदिर परंपरा (सत्यापित मंदिर सूची)',
  [SRC.matching]: 'अष्टकूट मिलान की प्रचलित ज्योतिष पद्धति',
  [SRC.bphs]: 'बृहत् पाराशर होरा शास्त्र',
  [SRC.gemTradition]: 'रत्न परंपरा — पूरी कुंडली देखकर, जैसा /gemstones पर',
  [SRC.dasharathaShani]: 'राजा दशरथ कृत शनि स्तोत्र (पारंपरिक पाठ)',
  [SRC.ganesha]: 'ॐ गं गणपतये नमः — गणपति परंपरा',
  [SRC.gandamool]: 'गंडमूल शांति — जन्म के 27वें दिन या जन्म-नक्षत्र के अगले आगमन पर (द्रिक पंचांग के अनुसार)',
  [SRC.sense]: 'व्यावहारिक, रचनात्मक आदत (किसी विशेष ग्रंथ की आवश्यकता नहीं)',
};
