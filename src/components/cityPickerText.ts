/**
 * Dec 2026 — the birth-place picker's own wording in the eight regional languages.
 * (English and Hindi stay inline in CityPicker.tsx.) Before this, a Tamil or Bengali matching
 * page showed "Born in … · time zone … on that date", "Edit" and "Advanced: set timezone
 * manually" in English. Short UI labels, machine-assisted like the menu labels.
 */
export interface CityText {
  notListed: string;   // {q} = what was typed
  searching: string;
  pick: string;
  searchMore: string;
  born: string;        // {p} place · {z} zone · {o} offset
  onDate: string;      // "on that date"
  today: string;       // "today — enter the birth date to see that day's offset"
  manual: string;      // "chosen by hand"
  edit: string;
  advanced: string;
  automatic: string;
  offset: string;
  mapData: string;
}

export const CITY_TEXT: Record<string, CityText> = {
  ta: { notListed: 'பட்டியலில் இல்லையா? “{q}” என்ற பெயரில் மேலும் இடங்களைத் தேடுங்கள்', searching: 'தேடுகிறது…', pick: 'சரியான இடமும் நேர மண்டலமும் பயன்பட, பட்டியலிலிருந்து உங்கள் இடத்தைத் தேர்ந்தெடுக்கவும்.', searchMore: 'மேலும் இடங்களைத் தேடு', born: 'பிறந்த இடம்: {p} · நேர மண்டலம் {z} ({o} {d})', onDate: 'அந்தத் தேதியில்', today: 'இன்று — அந்த நாளின் வேறுபாட்டைக் காண பிறந்த தேதியை உள்ளிடவும்', manual: 'நீங்களே தேர்ந்தெடுத்தது', edit: 'மாற்று', advanced: 'மேம்பட்டது: நேர மண்டலத்தை நீங்களே தேர்ந்தெடுக்க', automatic: 'தானாக (பிறந்த இடத்திலிருந்து)', offset: 'நேர மண்டலம்', mapData: 'வரைபடத் தரவு' },
  te: { notListed: 'జాబితాలో లేదా? “{q}” పేరుతో మరిన్ని ప్రదేశాలు వెతకండి', searching: 'వెతుకుతోంది…', pick: 'సరైన ప్రదేశం, టైమ్ జోన్ వర్తించేలా జాబితా నుండి మీ ప్రదేశాన్ని ఎంచుకోండి.', searchMore: 'మరిన్ని ప్రదేశాలు వెతకండి', born: 'జన్మ స్థలం: {p} · టైమ్ జోన్ {z} ({o} {d})', onDate: 'ఆ తేదీన', today: 'ఈ రోజు — ఆ రోజు తేడా చూడటానికి పుట్టిన తేదీ నమోదు చేయండి', manual: 'మీరే ఎంచుకున్నది', edit: 'మార్చండి', advanced: 'అధునాతనం: టైమ్ జోన్ మీరే ఎంచుకోండి', automatic: 'ఆటోమేటిక్ (జన్మ స్థలం నుండి)', offset: 'టైమ్ జోన్', mapData: 'మ్యాప్ డేటా' },
  bn: { notListed: 'তালিকায় নেই? “{q}” নামে আরও জায়গা খুঁজুন', searching: 'খোঁজা হচ্ছে…', pick: 'সঠিক জায়গা ও সময় অঞ্চল ব্যবহার করতে তালিকা থেকে আপনার জায়গা বেছে নিন।', searchMore: 'আরও জায়গা খুঁজুন', born: 'জন্মস্থান: {p} · সময় অঞ্চল {z} ({o} {d})', onDate: 'ওই তারিখে', today: 'আজ — ওই দিনের পার্থক্য দেখতে জন্মতারিখ দিন', manual: 'নিজে বেছে নেওয়া', edit: 'বদলান', advanced: 'উন্নত: সময় অঞ্চল নিজে বেছে নিন', automatic: 'স্বয়ংক্রিয় (জন্মস্থান থেকে)', offset: 'সময় অঞ্চল', mapData: 'মানচিত্রের তথ্য' },
  mr: { notListed: 'यादीत नाही? “{q}” नावाची आणखी ठिकाणे शोधा', searching: 'शोधत आहे…', pick: 'योग्य ठिकाण आणि वेळ क्षेत्र लागू होण्यासाठी यादीतून तुमचे ठिकाण निवडा.', searchMore: 'आणखी ठिकाणे शोधा', born: 'जन्मस्थान: {p} · वेळ क्षेत्र {z} ({o} {d})', onDate: 'त्या तारखेला', today: 'आज — त्या दिवसाचा फरक पाहण्यासाठी जन्मतारीख भरा', manual: 'स्वतः निवडलेले', edit: 'बदला', advanced: 'प्रगत: वेळ क्षेत्र स्वतः निवडा', automatic: 'आपोआप (जन्मस्थानावरून)', offset: 'वेळ क्षेत्र', mapData: 'नकाशा माहिती' },
  gu: { notListed: 'યાદીમાં નથી? “{q}” નામની વધુ જગ્યાઓ શોધો', searching: 'શોધી રહ્યું છે…', pick: 'સાચી જગ્યા અને સમય ઝોન લાગુ થાય તે માટે યાદીમાંથી તમારી જગ્યા પસંદ કરો.', searchMore: 'વધુ જગ્યાઓ શોધો', born: 'જન્મ સ્થળ: {p} · સમય ઝોન {z} ({o} {d})', onDate: 'તે તારીખે', today: 'આજે — તે દિવસનો તફાવત જોવા જન્મતારીખ લખો', manual: 'જાતે પસંદ કરેલ', edit: 'બદલો', advanced: 'એડવાન્સ: સમય ઝોન જાતે પસંદ કરો', automatic: 'આપોઆપ (જન્મ સ્થળ પરથી)', offset: 'સમય ઝોન', mapData: 'નકશા ડેટા' },
  kn: { notListed: 'ಪಟ್ಟಿಯಲ್ಲಿ ಇಲ್ಲವೇ? “{q}” ಹೆಸರಿನ ಇನ್ನಷ್ಟು ಸ್ಥಳಗಳನ್ನು ಹುಡುಕಿ', searching: 'ಹುಡುಕಲಾಗುತ್ತಿದೆ…', pick: 'ಸರಿಯಾದ ಸ್ಥಳ ಮತ್ತು ಸಮಯ ವಲಯ ಬಳಕೆಯಾಗಲು ಪಟ್ಟಿಯಿಂದ ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ಆಯ್ಕೆಮಾಡಿ.', searchMore: 'ಇನ್ನಷ್ಟು ಸ್ಥಳಗಳನ್ನು ಹುಡುಕಿ', born: 'ಜನ್ಮ ಸ್ಥಳ: {p} · ಸಮಯ ವಲಯ {z} ({o} {d})', onDate: 'ಆ ದಿನಾಂಕದಂದು', today: 'ಇಂದು — ಆ ದಿನದ ವ್ಯತ್ಯಾಸ ನೋಡಲು ಜನ್ಮ ದಿನಾಂಕ ನಮೂದಿಸಿ', manual: 'ನೀವೇ ಆಯ್ಕೆ ಮಾಡಿದ್ದು', edit: 'ಬದಲಿಸಿ', advanced: 'ಸುಧಾರಿತ: ಸಮಯ ವಲಯವನ್ನು ನೀವೇ ಆಯ್ಕೆಮಾಡಿ', automatic: 'ಸ್ವಯಂಚಾಲಿತ (ಜನ್ಮ ಸ್ಥಳದಿಂದ)', offset: 'ಸಮಯ ವಲಯ', mapData: 'ನಕ್ಷೆ ಮಾಹಿತಿ' },
  ml: { notListed: 'പട്ടികയിൽ ഇല്ലേ? “{q}” എന്ന പേരിൽ കൂടുതൽ സ്ഥലങ്ങൾ തിരയുക', searching: 'തിരയുന്നു…', pick: 'ശരിയായ സ്ഥലവും സമയ മേഖലയും ഉപയോഗിക്കാൻ പട്ടികയിൽ നിന്ന് നിങ്ങളുടെ സ്ഥലം തിരഞ്ഞെടുക്കുക.', searchMore: 'കൂടുതൽ സ്ഥലങ്ങൾ തിരയുക', born: 'ജന്മസ്ഥലം: {p} · സമയ മേഖല {z} ({o} {d})', onDate: 'ആ തീയതിയിൽ', today: 'ഇന്ന് — ആ ദിവസത്തെ വ്യത്യാസം കാണാൻ ജനനത്തീയതി നൽകുക', manual: 'നിങ്ങൾ തിരഞ്ഞെടുത്തത്', edit: 'മാറ്റുക', advanced: 'വിപുലം: സമയ മേഖല സ്വയം തിരഞ്ഞെടുക്കുക', automatic: 'സ്വയമേവ (ജന്മസ്ഥലത്തിൽ നിന്ന്)', offset: 'സമയ മേഖല', mapData: 'മാപ്പ് ഡാറ്റ' },
  pa: { notListed: 'ਸੂਚੀ ਵਿੱਚ ਨਹੀਂ? “{q}” ਨਾਂ ਦੀਆਂ ਹੋਰ ਥਾਵਾਂ ਲੱਭੋ', searching: 'ਲੱਭ ਰਿਹਾ ਹੈ…', pick: 'ਸਹੀ ਥਾਂ ਅਤੇ ਸਮਾਂ ਖੇਤਰ ਲੱਗਣ ਲਈ ਸੂਚੀ ਵਿੱਚੋਂ ਆਪਣੀ ਥਾਂ ਚੁਣੋ।', searchMore: 'ਹੋਰ ਥਾਵਾਂ ਲੱਭੋ', born: 'ਜਨਮ ਸਥਾਨ: {p} · ਸਮਾਂ ਖੇਤਰ {z} ({o} {d})', onDate: 'ਉਸ ਤਾਰੀਖ਼ ਨੂੰ', today: 'ਅੱਜ — ਉਸ ਦਿਨ ਦਾ ਫ਼ਰਕ ਵੇਖਣ ਲਈ ਜਨਮ ਤਾਰੀਖ਼ ਭਰੋ', manual: 'ਖ਼ੁਦ ਚੁਣਿਆ', edit: 'ਬਦਲੋ', advanced: 'ਐਡਵਾਂਸ: ਸਮਾਂ ਖੇਤਰ ਖ਼ੁਦ ਚੁਣੋ', automatic: 'ਆਪਣੇ-ਆਪ (ਜਨਮ ਸਥਾਨ ਤੋਂ)', offset: 'ਸਮਾਂ ਖੇਤਰ', mapData: 'ਨਕਸ਼ਾ ਡੇਟਾ' },
};

/** The confirm line: "<Born at>: Pune · time zone Asia/Kolkata (UTC+5:30 on that date)". */
export function cityBornLine(tx: CityText, place: string, zone: string, offset: string, today: boolean, manual: boolean): string {
  return tx.born.replace('{p}', place).replace('{z}', zone).replace('{o}', offset).replace('{d}', today ? tx.today : tx.onDate) + (manual ? ` · ${tx.manual}` : '');
}
