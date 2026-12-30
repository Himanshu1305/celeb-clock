import { useState, useEffect, useRef } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { Link } from '@/components/seo/CanonicalLink';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/hooks/useAuth';
import { UtilityLayout } from '@/components/central';
import { Sparkles, ArrowLeft, MapPin } from 'lucide-react';
import { countries } from '@/data/countries';
import { useResolvedCurrency } from '@/hooks/useCurrency';
import { subscriptionPrice } from '@/lib/pricing';
import { FreeWeekPanel } from '@/components/FreeWeekPanel';
import { RETURN_KEY } from '@/hooks/useAuth';
import { uiLangOf } from '@/lib/lang/chrome';
import { usePageLang } from '@/lib/lang/pref';

/** Dec 2026: the sign-up page speaks the visitor's language and says why it is
 *  asking — most people reach it from a "buy report" button on a Kundli. */
const AUTH_TEXT = {
  en: {
    signIn: 'Sign In', create: 'Create Account',
    leadUp: 'One free account keeps your charts and reports in one place.',
    leadUpBuy: 'One quick step before payment — your report is saved to this account, so you can open it again any time.',
    leadIn: 'Welcome back.',
    back: 'Go back',
    first: 'First Name', last: 'Last Name', firstPh: 'First name', lastPh: 'Last name',
    country: 'Country', countryPh: 'Select your country',
    detected: (c: string) => <>We set your country to <strong className="text-foreground">{c}</strong> from your location. Change it if it is wrong.</>,
    email: 'Email', emailPh: 'Enter your email', password: 'Password', passwordPh: 'At least 6 characters',
    news: 'Send me the monthly newsletter',
    creating: 'Creating Account...', signingIn: 'Signing In...',
    have: 'Already have an account?', none: "Don't have an account?",
    sentTitle: 'Check your email',
    sent: (e: string) => <>We sent a link to <strong>{e}</strong>. Open it on this phone to confirm your account.</>,
    sentBuy: 'The link brings you straight back to your report.',
    sentSpam: 'Not there in a minute? Look in Spam or Promotions.',
  },
  hi: {
    signIn: 'साइन इन', create: 'खाता बनाएँ',
    leadUp: 'एक मुफ़्त खाता — आपकी कुंडली और रिपोर्ट एक ही जगह सुरक्षित।',
    leadUpBuy: 'भुगतान से पहले बस एक छोटा कदम — आपकी रिपोर्ट इसी खाते में सुरक्षित रहेगी, जब चाहें दोबारा खोलें।',
    leadIn: 'वापसी पर स्वागत है।',
    back: 'वापस जाएँ',
    first: 'नाम', last: 'उपनाम', firstPh: 'नाम', lastPh: 'उपनाम',
    country: 'देश', countryPh: 'अपना देश चुनें',
    detected: (c: string) => <>आपकी जगह के हिसाब से देश <strong className="text-foreground">{c}</strong> चुना गया है। गलत हो तो बदल लें।</>,
    email: 'ईमेल', emailPh: 'अपना ईमेल लिखें', password: 'पासवर्ड', passwordPh: 'कम से कम 6 अक्षर',
    news: 'मुझे महीने का न्यूज़लेटर भेजें',
    creating: 'खाता बन रहा है...', signingIn: 'साइन इन हो रहा है...',
    have: 'पहले से खाता है?', none: 'खाता नहीं है?',
    sentTitle: 'अपना ईमेल देखें',
    sent: (e: string) => <>हमने <strong>{e}</strong> पर एक लिंक भेजा है। खाता पक्का करने के लिए उसे इसी फ़ोन पर खोलें।</>,
    sentBuy: 'लिंक खोलते ही आप सीधे अपनी रिपोर्ट पर लौट आएँगे।',
    sentSpam: 'एक मिनट में न आए तो Spam या Promotions में देखें।',
  },
} as const;

/**
 * Dec 2026: the sign-up form in the eight regional languages (short UI labels, machine-assisted
 * like the menu labels — docs/review/chrome-labels.csv). {c} = country, {e} = email address.
 */
type AuthPlain = { signIn: string; create: string; leadUp: string; leadUpBuy: string; leadIn: string; back: string; first: string; last: string; country: string; countryPh: string; detected: string; email: string; emailPh: string; password: string; passwordPh: string; news: string; creating: string; signingIn: string; have: string; none: string; sentTitle: string; sent: string; sentBuy: string; sentSpam: string };
const AUTH_REGIONAL: Record<string, AuthPlain> = {
  ta: { signIn: 'உள்நுழை', create: 'கணக்கை உருவாக்கு', leadUp: 'ஒரு இலவசக் கணக்கு — உங்கள் ஜாதகங்களும் அறிக்கைகளும் ஒரே இடத்தில்.', leadUpBuy: 'பணம் செலுத்துவதற்கு முன் ஒரு சிறிய படி — உங்கள் அறிக்கை இந்தக் கணக்கில் சேமிக்கப்படும்; எப்போது வேண்டுமானாலும் திறக்கலாம்.', leadIn: 'மீண்டும் வரவேற்கிறோம்.', back: 'திரும்பிச் செல்', first: 'பெயர்', last: 'குடும்பப் பெயர்', country: 'நாடு', countryPh: 'உங்கள் நாட்டைத் தேர்ந்தெடுக்கவும்', detected: 'உங்கள் இருப்பிடத்தின்படி நாடு {c} எனத் தேர்ந்தெடுக்கப்பட்டது. தவறானால் மாற்றுங்கள்.', email: 'மின்னஞ்சல்', emailPh: 'உங்கள் மின்னஞ்சலை உள்ளிடவும்', password: 'கடவுச்சொல்', passwordPh: 'குறைந்தது 6 எழுத்துகள்', news: 'மாதாந்திர செய்திமடலை எனக்கு அனுப்பவும்', creating: 'கணக்கு உருவாகிறது...', signingIn: 'உள்நுழைகிறது...', have: 'ஏற்கெனவே கணக்கு உள்ளதா?', none: 'கணக்கு இல்லையா?', sentTitle: 'உங்கள் மின்னஞ்சலைப் பாருங்கள்', sent: '{e} என்ற முகவரிக்கு ஒரு இணைப்பை அனுப்பியுள்ளோம். கணக்கை உறுதிப்படுத்த அதை இதே போனில் திறக்கவும்.', sentBuy: 'இணைப்பைத் திறந்ததும் நேராக உங்கள் அறிக்கைக்குத் திரும்புவீர்கள்.', sentSpam: 'ஒரு நிமிடத்தில் வரவில்லையா? Spam அல்லது Promotions-இல் பாருங்கள்.' },
  te: { signIn: 'సైన్ ఇన్', create: 'ఖాతా సృష్టించండి', leadUp: 'ఒక ఉచిత ఖాతా — మీ జాతకాలు, నివేదికలు ఒకే చోట.', leadUpBuy: 'చెల్లింపుకు ముందు ఒక చిన్న అడుగు — మీ నివేదిక ఈ ఖాతాలో భద్రంగా ఉంటుంది; ఎప్పుడైనా మళ్లీ తెరవవచ్చు.', leadIn: 'మళ్లీ స్వాగతం.', back: 'వెనక్కి వెళ్లండి', first: 'పేరు', last: 'ఇంటిపేరు', country: 'దేశం', countryPh: 'మీ దేశాన్ని ఎంచుకోండి', detected: 'మీ స్థానం ఆధారంగా దేశం {c} గా ఎంచుకున్నాం. తప్పైతే మార్చండి.', email: 'ఈమెయిల్', emailPh: 'మీ ఈమెయిల్ నమోదు చేయండి', password: 'పాస్‌వర్డ్', passwordPh: 'కనీసం 6 అక్షరాలు', news: 'నెలవారీ న్యూస్‌లెటర్ నాకు పంపండి', creating: 'ఖాతా సృష్టిస్తోంది...', signingIn: 'సైన్ ఇన్ అవుతోంది...', have: 'ఇప్పటికే ఖాతా ఉందా?', none: 'ఖాతా లేదా?', sentTitle: 'మీ ఈమెయిల్ చూడండి', sent: '{e} కు ఒక లింక్ పంపాం. ఖాతాను నిర్ధారించడానికి దాన్ని ఇదే ఫోన్‌లో తెరవండి.', sentBuy: 'లింక్ తెరవగానే నేరుగా మీ నివేదికకు తిరిగి వస్తారు.', sentSpam: 'ఒక నిమిషంలో రాలేదా? Spam లేదా Promotions లో చూడండి.' },
  bn: { signIn: 'সাইন ইন', create: 'অ্যাকাউন্ট তৈরি করুন', leadUp: 'একটি বিনামূল্যের অ্যাকাউন্ট — আপনার কোষ্ঠী ও রিপোর্ট এক জায়গায়।', leadUpBuy: 'পেমেন্টের আগে একটি ছোট ধাপ — আপনার রিপোর্ট এই অ্যাকাউন্টে থাকবে, যখন খুশি আবার খুলতে পারবেন।', leadIn: 'আবার স্বাগত।', back: 'ফিরে যান', first: 'নাম', last: 'পদবি', country: 'দেশ', countryPh: 'আপনার দেশ বেছে নিন', detected: 'আপনার অবস্থান অনুযায়ী দেশ {c} বেছে নেওয়া হয়েছে। ভুল হলে বদলে নিন।', email: 'ইমেল', emailPh: 'আপনার ইমেল লিখুন', password: 'পাসওয়ার্ড', passwordPh: 'কমপক্ষে ৬টি অক্ষর', news: 'আমাকে মাসিক নিউজলেটার পাঠান', creating: 'অ্যাকাউন্ট তৈরি হচ্ছে...', signingIn: 'সাইন ইন হচ্ছে...', have: 'আগে থেকেই অ্যাকাউন্ট আছে?', none: 'অ্যাকাউন্ট নেই?', sentTitle: 'আপনার ইমেল দেখুন', sent: '{e} ঠিকানায় একটি লিঙ্ক পাঠিয়েছি। অ্যাকাউন্ট নিশ্চিত করতে এই ফোনেই সেটি খুলুন।', sentBuy: 'লিঙ্ক খুললেই সরাসরি আপনার রিপোর্টে ফিরে আসবেন।', sentSpam: 'এক মিনিটে না এলে Spam বা Promotions দেখুন।' },
  mr: { signIn: 'साइन इन', create: 'खाते तयार करा', leadUp: 'एक मोफत खाते — तुमच्या कुंडल्या आणि अहवाल एकाच ठिकाणी.', leadUpBuy: 'पेमेंटपूर्वी एक छोटी पायरी — तुमचा अहवाल याच खात्यात सुरक्षित राहील; हवा तेव्हा पुन्हा उघडा.', leadIn: 'पुन्हा स्वागत.', back: 'मागे जा', first: 'नाव', last: 'आडनाव', country: 'देश', countryPh: 'तुमचा देश निवडा', detected: 'तुमच्या ठिकाणानुसार देश {c} निवडला आहे. चुकीचा असल्यास बदला.', email: 'ईमेल', emailPh: 'तुमचा ईमेल लिहा', password: 'पासवर्ड', passwordPh: 'किमान 6 अक्षरे', news: 'मला मासिक न्यूजलेटर पाठवा', creating: 'खाते तयार होत आहे...', signingIn: 'साइन इन होत आहे...', have: 'आधीच खाते आहे?', none: 'खाते नाही?', sentTitle: 'तुमचा ईमेल पाहा', sent: 'आम्ही {e} वर एक लिंक पाठवली आहे. खाते निश्चित करण्यासाठी ती याच फोनवर उघडा.', sentBuy: 'लिंक उघडताच तुम्ही थेट तुमच्या अहवालावर परत याल.', sentSpam: 'एका मिनिटात आली नाही? Spam किंवा Promotions मध्ये पाहा.' },
  gu: { signIn: 'સાઇન ઇન', create: 'ખાતું બનાવો', leadUp: 'એક મફત ખાતું — તમારી કુંડળીઓ અને રિપોર્ટ એક જ જગ્યાએ.', leadUpBuy: 'ચુકવણી પહેલાં એક નાનું પગલું — તમારો રિપોર્ટ આ ખાતામાં સચવાશે; જ્યારે ઇચ્છો ત્યારે ફરી ખોલો.', leadIn: 'ફરી સ્વાગત છે.', back: 'પાછા જાઓ', first: 'નામ', last: 'અટક', country: 'દેશ', countryPh: 'તમારો દેશ પસંદ કરો', detected: 'તમારા સ્થાન પ્રમાણે દેશ {c} પસંદ કર્યો છે. ખોટો હોય તો બદલો.', email: 'ઇમેલ', emailPh: 'તમારો ઇમેલ લખો', password: 'પાસવર્ડ', passwordPh: 'ઓછામાં ઓછા 6 અક્ષર', news: 'મને માસિક ન્યૂઝલેટર મોકલો', creating: 'ખાતું બની રહ્યું છે...', signingIn: 'સાઇન ઇન થઈ રહ્યું છે...', have: 'પહેલેથી ખાતું છે?', none: 'ખાતું નથી?', sentTitle: 'તમારો ઇમેલ જુઓ', sent: 'અમે {e} પર એક લિંક મોકલી છે. ખાતું પાકું કરવા તેને આ જ ફોન પર ખોલો.', sentBuy: 'લિંક ખોલતાં જ તમે સીધા તમારા રિપોર્ટ પર પાછા આવશો.', sentSpam: 'એક મિનિટમાં ન આવે તો Spam અથવા Promotions માં જુઓ.' },
  kn: { signIn: 'ಸೈನ್ ಇನ್', create: 'ಖಾತೆ ರಚಿಸಿ', leadUp: 'ಒಂದು ಉಚಿತ ಖಾತೆ — ನಿಮ್ಮ ಜಾತಕಗಳು ಮತ್ತು ವರದಿಗಳು ಒಂದೇ ಕಡೆ.', leadUpBuy: 'ಪಾವತಿಗೆ ಮೊದಲು ಒಂದು ಚಿಕ್ಕ ಹೆಜ್ಜೆ — ನಿಮ್ಮ ವರದಿ ಈ ಖಾತೆಯಲ್ಲಿ ಉಳಿಯುತ್ತದೆ; ಬೇಕಾದಾಗ ಮತ್ತೆ ತೆರೆಯಬಹುದು.', leadIn: 'ಮತ್ತೆ ಸ್ವಾಗತ.', back: 'ಹಿಂದೆ ಹೋಗಿ', first: 'ಹೆಸರು', last: 'ಉಪನಾಮ', country: 'ದೇಶ', countryPh: 'ನಿಮ್ಮ ದೇಶವನ್ನು ಆಯ್ಕೆಮಾಡಿ', detected: 'ನಿಮ್ಮ ಸ್ಥಳದ ಪ್ರಕಾರ ದೇಶ {c} ಎಂದು ಆಯ್ಕೆ ಮಾಡಲಾಗಿದೆ. ತಪ್ಪಿದ್ದರೆ ಬದಲಿಸಿ.', email: 'ಇಮೇಲ್', emailPh: 'ನಿಮ್ಮ ಇಮೇಲ್ ನಮೂದಿಸಿ', password: 'ಪಾಸ್‌ವರ್ಡ್', passwordPh: 'ಕನಿಷ್ಠ 6 ಅಕ್ಷರಗಳು', news: 'ನನಗೆ ಮಾಸಿಕ ನ್ಯೂಸ್‌ಲೆಟರ್ ಕಳುಹಿಸಿ', creating: 'ಖಾತೆ ರಚಿಸಲಾಗುತ್ತಿದೆ...', signingIn: 'ಸೈನ್ ಇನ್ ಆಗುತ್ತಿದೆ...', have: 'ಈಗಾಗಲೇ ಖಾತೆ ಇದೆಯೇ?', none: 'ಖಾತೆ ಇಲ್ಲವೇ?', sentTitle: 'ನಿಮ್ಮ ಇಮೇಲ್ ನೋಡಿ', sent: '{e} ಗೆ ಒಂದು ಲಿಂಕ್ ಕಳುಹಿಸಿದ್ದೇವೆ. ಖಾತೆಯನ್ನು ದೃಢೀಕರಿಸಲು ಅದನ್ನು ಇದೇ ಫೋನ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ.', sentBuy: 'ಲಿಂಕ್ ತೆರೆದ ತಕ್ಷಣ ನೇರವಾಗಿ ನಿಮ್ಮ ವರದಿಗೆ ಮರಳುತ್ತೀರಿ.', sentSpam: 'ಒಂದು ನಿಮಿಷದಲ್ಲಿ ಬರದಿದ್ದರೆ Spam ಅಥವಾ Promotions ನೋಡಿ.' },
  ml: { signIn: 'സൈൻ ഇൻ', create: 'അക്കൗണ്ട് സൃഷ്ടിക്കുക', leadUp: 'ഒരു സൗജന്യ അക്കൗണ്ട് — നിങ്ങളുടെ ജാതകങ്ങളും റിപ്പോർട്ടുകളും ഒരിടത്ത്.', leadUpBuy: 'പണമടയ്ക്കുന്നതിന് മുമ്പ് ഒരു ചെറിയ ഘട്ടം — നിങ്ങളുടെ റിപ്പോർട്ട് ഈ അക്കൗണ്ടിൽ സൂക്ഷിക്കും; എപ്പോൾ വേണമെങ്കിലും വീണ്ടും തുറക്കാം.', leadIn: 'വീണ്ടും സ്വാഗതം.', back: 'തിരികെ പോകുക', first: 'പേര്', last: 'കുടുംബപ്പേര്', country: 'രാജ്യം', countryPh: 'നിങ്ങളുടെ രാജ്യം തിരഞ്ഞെടുക്കുക', detected: 'നിങ്ങളുടെ സ്ഥലം അനുസരിച്ച് രാജ്യം {c} എന്ന് തിരഞ്ഞെടുത്തു. തെറ്റാണെങ്കിൽ മാറ്റുക.', email: 'ഇമെയിൽ', emailPh: 'നിങ്ങളുടെ ഇമെയിൽ നൽകുക', password: 'പാസ്‌വേഡ്', passwordPh: 'കുറഞ്ഞത് 6 അക്ഷരങ്ങൾ', news: 'പ്രതിമാസ ന്യൂസ്‌ലെറ്റർ എനിക്ക് അയയ്ക്കുക', creating: 'അക്കൗണ്ട് സൃഷ്ടിക്കുന്നു...', signingIn: 'സൈൻ ഇൻ ചെയ്യുന്നു...', have: 'ഇതിനകം അക്കൗണ്ട് ഉണ്ടോ?', none: 'അക്കൗണ്ട് ഇല്ലേ?', sentTitle: 'നിങ്ങളുടെ ഇമെയിൽ നോക്കുക', sent: '{e} എന്ന വിലാസത്തിലേക്ക് ഒരു ലിങ്ക് അയച്ചു. അക്കൗണ്ട് സ്ഥിരീകരിക്കാൻ അത് ഇതേ ഫോണിൽ തുറക്കുക.', sentBuy: 'ലിങ്ക് തുറന്നാലുടൻ നേരെ നിങ്ങളുടെ റിപ്പോർട്ടിലേക്ക് മടങ്ങും.', sentSpam: 'ഒരു മിനിറ്റിൽ വന്നില്ലേ? Spam അല്ലെങ്കിൽ Promotions നോക്കുക.' },
  pa: { signIn: 'ਸਾਈਨ ਇਨ', create: 'ਖਾਤਾ ਬਣਾਓ', leadUp: 'ਇੱਕ ਮੁਫ਼ਤ ਖਾਤਾ — ਤੁਹਾਡੀਆਂ ਕੁੰਡਲੀਆਂ ਅਤੇ ਰਿਪੋਰਟਾਂ ਇੱਕੋ ਥਾਂ।', leadUpBuy: 'ਭੁਗਤਾਨ ਤੋਂ ਪਹਿਲਾਂ ਇੱਕ ਛੋਟਾ ਕਦਮ — ਤੁਹਾਡੀ ਰਿਪੋਰਟ ਇਸੇ ਖਾਤੇ ਵਿੱਚ ਸੁਰੱਖਿਅਤ ਰਹੇਗੀ; ਜਦੋਂ ਚਾਹੋ ਦੁਬਾਰਾ ਖੋਲ੍ਹੋ।', leadIn: 'ਮੁੜ ਜੀ ਆਇਆਂ ਨੂੰ।', back: 'ਵਾਪਸ ਜਾਓ', first: 'ਨਾਮ', last: 'ਗੋਤ', country: 'ਦੇਸ਼', countryPh: 'ਆਪਣਾ ਦੇਸ਼ ਚੁਣੋ', detected: 'ਤੁਹਾਡੀ ਥਾਂ ਮੁਤਾਬਕ ਦੇਸ਼ {c} ਚੁਣਿਆ ਗਿਆ ਹੈ। ਗ਼ਲਤ ਹੋਵੇ ਤਾਂ ਬਦਲ ਲਓ।', email: 'ਈਮੇਲ', emailPh: 'ਆਪਣਾ ਈਮੇਲ ਲਿਖੋ', password: 'ਪਾਸਵਰਡ', passwordPh: 'ਘੱਟੋ-ਘੱਟ 6 ਅੱਖਰ', news: 'ਮੈਨੂੰ ਮਹੀਨਾਵਾਰ ਨਿਊਜ਼ਲੈਟਰ ਭੇਜੋ', creating: 'ਖਾਤਾ ਬਣ ਰਿਹਾ ਹੈ...', signingIn: 'ਸਾਈਨ ਇਨ ਹੋ ਰਿਹਾ ਹੈ...', have: 'ਪਹਿਲਾਂ ਤੋਂ ਖਾਤਾ ਹੈ?', none: 'ਖਾਤਾ ਨਹੀਂ ਹੈ?', sentTitle: 'ਆਪਣਾ ਈਮੇਲ ਵੇਖੋ', sent: 'ਅਸੀਂ {e} ਉੱਤੇ ਇੱਕ ਲਿੰਕ ਭੇਜਿਆ ਹੈ। ਖਾਤਾ ਪੱਕਾ ਕਰਨ ਲਈ ਇਸਨੂੰ ਇਸੇ ਫ਼ੋਨ ਉੱਤੇ ਖੋਲ੍ਹੋ।', sentBuy: 'ਲਿੰਕ ਖੋਲ੍ਹਦੇ ਹੀ ਤੁਸੀਂ ਸਿੱਧੇ ਆਪਣੀ ਰਿਪੋਰਟ ਉੱਤੇ ਵਾਪਸ ਆ ਜਾਓਗੇ।', sentSpam: 'ਇੱਕ ਮਿੰਟ ਵਿੱਚ ਨਾ ਆਵੇ ਤਾਂ Spam ਜਾਂ Promotions ਵਿੱਚ ਵੇਖੋ।' },
};
const fill = (tpl: string, mark: string, value: string) => {
  const [a, b = ''] = tpl.split(mark);
  return <>{a}<strong className="text-foreground">{value}</strong>{b}</>;
};
/** The form's wording for a language: English, Hindi, or one of the regional sets. */
export function authText(lang: string) {
  if (lang === 'hi') return AUTH_TEXT.hi;
  const r = AUTH_REGIONAL[lang];
  if (!r) return AUTH_TEXT.en;
  return { ...r, firstPh: r.first, lastPh: r.last, detected: (c: string) => fill(r.detected, '{c}', c), sent: (e: string) => fill(r.sent, '{e}', e) };
}

/** Same-site path only; anything else falls back to the home page. */
export function safeReturnTo(raw: string | null): string {
  return raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/';
}

export default function Auth() {
  const [searchParams] = useSearchParams();
  const [isSignUp, setIsSignUp] = useState(searchParams.get('signup') === 'true');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [country, setCountry] = useState('');
  const [detectedCountry, setDetectedCountry] = useState('');
  const [blogSubscription, setBlogSubscription] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [sentTo, setSentTo] = useState('');
  const returnTo = safeReturnTo(searchParams.get('returnTo'));
  // Dec 2026: the form's language = where they came from (a language page), else the language
  // they chose earlier on this device.
  const prefLang = usePageLang('all');
  const fromLang = /[?&]krlang=hi\b/.test(returnTo) ? 'hi' : uiLangOf(returnTo);
  const formLang = fromLang !== 'en' ? fromLang : prefLang;
  const buying = /[?&]krbuy=/.test(returnTo) || /-report\//.test(returnTo);
  const t = authText(formLang);
  // "Go back" must not carry the buy flag, or the page would send them here again.
  const backTo = returnTo.replace(/([?&])krbuy=[^&]*&?/, '$1').replace(/[?&]$/, '');
  // Synchronous guard against double form submission (fast double-click / Enter+
  // click). Two signUp calls = two Supabase confirmation emails, and the second
  // invalidates the first link — the cause of the "double email + only the second
  // link works" bug. Set before the async call, cleared in finally.
  const submittingRef = useRef(false);
  const { user, signUp, signIn } = useAuth();
  // Truthful pricing sourced from pricing.ts — there is no "$9.99 lifetime" plan.
  const currency = useResolvedCurrency();

  // Auto-detect country on signup page load
  useEffect(() => {
    if (!isSignUp) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/geo');
        const json = await res.json();
        if (!cancelled && json.country_name && countries.includes(json.country_name)) {
          setDetectedCountry(json.country_name);
          setCountry(prev => prev || json.country_name);
        }
      } catch {
        // silently fail — geolocation is best-effort
      }
    })();
    return () => { cancelled = true; };
  }, [isSignUp]);

  // Redirect if already authenticated — honour returnTo so locked reports land correctly
  if (user) {
    try { localStorage.removeItem(RETURN_KEY); } catch { /* ignore */ }
    return <Navigate to={returnTo} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;   // ignore a second submit for this attempt
    submittingRef.current = true;
    setIsLoading(true);

    try {
      if (isSignUp) {
        const { error } = await signUp(email, password, firstName, lastName, country, returnTo === '/' ? undefined : returnTo);
        if (!error) setSentTo(email);
      } else {
        await signIn(email, password);
      }
    } finally {
      setIsLoading(false);
      submittingRef.current = false;
    }
  };

  return (
    <UtilityLayout
      theme="neutral"
      testId="auth-page"
      breadcrumb={{ current: t.signIn }}
      h1={isSignUp ? t.create : t.signIn}
      lead={isSignUp ? (buying ? t.leadUpBuy : t.leadUp) : t.leadIn}
    >
      <div className="flex flex-col items-center justify-center p-4">
        <div className="text-center mb-6">
          <Link
            to={backTo}
            className="inline-flex items-center gap-2 text-primary hover:text-primary/80 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.back}
          </Link>
        </div>

      {sentTo && (
        <Card className="w-full max-w-md mb-6 border-primary/40" data-testid="auth-check-email" role="status">
          <CardHeader className="text-center">
            <CardTitle className="text-xl">{t.sentTitle}</CardTitle>
            <CardDescription className="text-base text-foreground">
              {t.sent(sentTo)} {buying && t.sentBuy}
            </CardDescription>
            <p className="text-sm text-muted-foreground">{t.sentSpam}</p>
          </CardHeader>
        </Card>
      )}

      {/* Auth Form */}
      <Card className="w-full max-w-md backdrop-blur-sm bg-background/80 border-primary/20">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">
            {isSignUp ? t.create : t.signIn}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">{t.first}</Label>
                    <Input
                      id="firstName"
                      type="text"
                      placeholder={t.firstPh}
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      required={isSignUp}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">{t.last}</Label>
                    <Input
                      id="lastName"
                      type="text"
                      placeholder={t.lastPh}
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      required={isSignUp}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="country">{t.country}</Label>
                  <Select value={country} onValueChange={setCountry} required>
                    <SelectTrigger>
                      <SelectValue placeholder={t.countryPh} />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      {countries.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {detectedCountry && (
                    <p className="text-xs text-muted-foreground flex items-start gap-1.5 bg-muted/50 px-3 py-2 rounded-md">
                      <MapPin className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-primary" />
                      <span>{t.detected(detectedCountry)}</span>
                    </p>
                  )}
                </div>
              </>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="email">{t.email}</Label>
              <Input
                id="email"
                type="email"
                placeholder={t.emailPh}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password">{t.password}</Label>
              <Input
                id="password"
                type="password"
                placeholder={isSignUp ? t.passwordPh : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>

            {isSignUp && (
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="blogSubscription"
                  checked={blogSubscription}
                  onCheckedChange={(checked) => setBlogSubscription(checked === true)}
                />
                <Label htmlFor="blogSubscription" className="text-sm font-normal cursor-pointer">
                  {t.news}
                </Label>
              </div>
            )}

            <Button 
              type="submit" 
              className="w-full" 
              disabled={isLoading}
            >
              {isLoading 
                ? (isSignUp ? t.creating : t.signingIn)
                : (isSignUp ? t.create : t.signIn)
              }
            </Button>
          </form>

          <Separator className="my-6" />

          <div className="text-center">
            <p className="text-sm text-muted-foreground">
              {isSignUp ? t.have : t.none}
            </p>
            <Button
              variant="link"
              className="p-0 h-auto font-semibold"
              onClick={() => setIsSignUp(!isSignUp)}
            >
              {isSignUp ? t.signIn : t.create}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Dec 2026: what the free week includes — the same panel as /pricing#free-week. */}
      {isSignUp && !buying && formLang === 'en' && <div className="w-full max-w-md mt-6"><FreeWeekPanel compact showCta={false} /></div>}

      {/* Premium Features Preview — not shown to someone in the middle of buying a report */}
      {!buying && formLang === 'en' && <Card className="w-full max-w-md mt-6 backdrop-blur-sm bg-background/50 border-accent/30">
        <CardContent className="pt-6">
          <h3 className="font-semibold text-center mb-4 text-accent">Premium Features</h3>
          <div className="space-y-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Sparkles className="w-3 h-3 text-accent" />
              <span>1,000+ Celebrity Birthday Matches</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-3 h-3 text-accent" />
              <span>Life Expectancy Calculator</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-3 h-3 text-accent" />
              <span>Export Reports as PDF/Image</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-3 h-3 text-accent" />
              <span>Birthday Twin Email Notifications</span>
            </div>
          </div>
          <p className="text-center text-xs text-muted-foreground mt-4">
            Free for your first 7 days · no card, no auto-charge · then Premium is {subscriptionPrice('monthly', currency)}/mo only if you choose it
          </p>
        </CardContent>
      </Card>}
      </div>
    </UtilityLayout>
  );
}
