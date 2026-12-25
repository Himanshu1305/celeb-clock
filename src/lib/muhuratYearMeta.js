// @ts-check
/**
 * Year muhurat pages (/muhurat/:type/:year, batch 9b) — slugs, titles and descriptions.
 * Plain ES module (no TS, no path aliases) so the page, vitest AND the Node prerender
 * scripts (scripts/prerender-routes.mjs, scripts/prerender-titles.mjs) share one copy:
 * the prerendered <title> must equal the live one.
 */

/** URL slug → engine occasion id. */
export const MUHURAT_YEAR_SLUGS = /** @type {const} */ ({
  marriage: 'marriage',
  'griha-pravesh': 'griha-pravesh',
  'vehicle-purchase': 'vehicle',
  mundan: 'mundan',
  naamkaran: 'naamkaran',
  'property-purchase': 'property',
});

/** Years with a precomputed list. */
export const MUHURAT_YEAR_YEARS = [2026, 2027];

/** @type {Record<string, { name: string; short: string; title: (y: number) => string; description: (y: number) => string; h1: (y: number) => string }>} */
export const MUHURAT_YEAR_META = {
  marriage: {
    name: 'Shubh Vivah (marriage)',
    short: 'Marriage',
    h1: y => `Shubh Vivah Muhurat ${y}: Marriage Dates & Timings`,
    title: y => `Shubh Vivah Muhurat ${y} — Marriage Dates & Times | BornClock`,
    description: y => `Every auspicious marriage (vivah) muhurat in ${y}, month by month, with the time window, Nakshatra and Tithi for New Delhi or your own city — and why there are no weddings in Kharmas, Chaturmas or Guru/Shukra Asta.`,
  },
  'griha-pravesh': {
    name: 'Griha Pravesh (house-warming)',
    short: 'Griha Pravesh',
    h1: y => `Griha Pravesh Muhurat ${y}: House-Warming Dates`,
    title: y => `Griha Pravesh Muhurat ${y} — House-Warming Dates | BornClock`,
    description: y => `Auspicious Griha Pravesh (house-warming / new home entry) muhurat dates for ${y}, month by month, with the time window, Nakshatra and Tithi for New Delhi or your own city, and the rules used to choose them.`,
  },
  'vehicle-purchase': {
    name: 'vehicle purchase (car or bike)',
    short: 'Vehicle purchase',
    h1: y => `Vehicle Purchase Muhurat ${y}: Car & Bike Dates`,
    title: y => `Vehicle Purchase Muhurat ${y} — Car & Bike Dates | BornClock`,
    description: y => `Auspicious days and times to buy a car, bike or any vehicle in ${y}, month by month, with Nakshatra and Tithi for New Delhi or your own city — computed from the Panchang.`,
  },
  mundan: {
    name: 'Mundan (first haircut)',
    short: 'Mundan',
    h1: y => `Mundan Muhurat ${y}: Auspicious Dates & Times`,
    title: y => `Mundan Muhurat ${y} — Chudakarana Dates & Times | BornClock`,
    description: y => `Auspicious Mundan (Chudakarana, a child's first haircut) muhurat dates for ${y}, with daytime windows, Nakshatra and Tithi for New Delhi or your own city, and the classical rules behind them.`,
  },
  naamkaran: {
    name: 'Naamkaran (naming ceremony)',
    short: 'Naamkaran',
    h1: y => `Naamkaran Muhurat ${y}: Naming Ceremony Dates`,
    title: y => `Naamkaran Muhurat ${y} — Naming Ceremony Dates | BornClock`,
    description: y => `Auspicious Naamkaran (baby naming ceremony) muhurat dates for ${y}, with forenoon windows, Nakshatra and Tithi for New Delhi or your own city, and the rules used to choose them.`,
  },
  'property-purchase': {
    name: 'property purchase and registration',
    short: 'Property purchase',
    h1: y => `Property Purchase & Registration Muhurat ${y}: Auspicious Dates`,
    title: y => `Property Purchase Muhurat ${y} — Registration Dates | BornClock`,
    description: y => `Every auspicious date in ${y} to buy or register a flat, house, plot or land — Thursday and Friday windows with the Nakshatra and Tithi, for New Delhi or your own city, checked against Drik Panchang.`,
  },
};

/** Hindi titles for /hi/muhurat/:type/:year (simple spoken Hindi). */
/** @type {Record<string, { name: string; short: string; title: (y: number) => string; description: (y: number) => string; h1: (y: number) => string }>} */
export const MUHURAT_YEAR_META_HI = {
  marriage: {
    name: 'शादी (विवाह)',
    short: 'विवाह',
    h1: y => `विवाह मुहूर्त ${y}: शादी की शुभ तारीखें और समय`,
    title: y => `विवाह मुहूर्त ${y} — शादी की शुभ तारीखें, समय | BornClock`,
    description: y => `${y} में शादी के सभी शुभ मुहूर्त, महीने के हिसाब से — समय, नक्षत्र और तिथि के साथ, दिल्ली या अपने शहर के लिए। खरमास, चातुर्मास और गुरु-शुक्र अस्त में शादी क्यों नहीं होती, यह भी।`,
  },
  'griha-pravesh': {
    name: 'गृह प्रवेश',
    short: 'गृह प्रवेश',
    h1: y => `गृह प्रवेश मुहूर्त ${y}: नए घर में जाने की शुभ तारीखें`,
    title: y => `गृह प्रवेश मुहूर्त ${y} — नए घर की शुभ तारीखें | BornClock`,
    description: y => `${y} में गृह प्रवेश (नए घर में पहली बार जाने) के सभी शुभ मुहूर्त — समय, नक्षत्र और तिथि के साथ, दिल्ली या अपने शहर के लिए। द्रिक पंचांग से मिलान किया हुआ।`,
  },
  'vehicle-purchase': {
    name: 'गाड़ी खरीदने',
    short: 'वाहन खरीद',
    h1: y => `वाहन खरीद मुहूर्त ${y}: कार और बाइक खरीदने के शुभ दिन`,
    title: y => `वाहन खरीद मुहूर्त ${y} — कार, बाइक के शुभ दिन | BornClock`,
    description: y => `${y} में कार, बाइक या कोई भी गाड़ी खरीदने के शुभ दिन और समय — नक्षत्र और तिथि के साथ, दिल्ली या अपने शहर के लिए।`,
  },
  mundan: {
    name: 'मुंडन',
    short: 'मुंडन',
    h1: y => `मुंडन मुहूर्त ${y}: बच्चे के मुंडन की शुभ तारीखें`,
    title: y => `मुंडन मुहूर्त ${y} — मुंडन संस्कार की शुभ तारीखें | BornClock`,
    description: y => `${y} में मुंडन (बच्चे के पहले बाल उतारने) के शुभ मुहूर्त — दिन का समय, नक्षत्र और तिथि, दिल्ली या अपने शहर के लिए।`,
  },
  naamkaran: {
    name: 'नामकरण',
    short: 'नामकरण',
    h1: y => `नामकरण मुहूर्त ${y}: बच्चे के नामकरण की शुभ तारीखें`,
    title: y => `नामकरण मुहूर्त ${y} — नामकरण संस्कार की तारीखें | BornClock`,
    description: y => `${y} में नामकरण संस्कार के शुभ मुहूर्त — सुबह का समय, नक्षत्र और तिथि, दिल्ली या अपने शहर के लिए।`,
  },
  'property-purchase': {
    name: 'प्रॉपर्टी खरीदने और रजिस्ट्री',
    short: 'प्रॉपर्टी खरीद',
    h1: y => `प्रॉपर्टी खरीद और रजिस्ट्री मुहूर्त ${y}: शुभ तारीखें`,
    title: y => `प्रॉपर्टी खरीद मुहूर्त ${y} — रजिस्ट्री की शुभ तारीखें | BornClock`,
    description: y => `${y} में फ्लैट, मकान, प्लॉट या ज़मीन खरीदने और रजिस्ट्री के सभी शुभ दिन — गुरुवार और शुक्रवार का समय, नक्षत्र के साथ, दिल्ली या अपने शहर के लिए। द्रिक पंचांग से मिलान किया हुआ।`,
  },
};

/** Every prerendered year-muhurat route (English). */
export function muhuratYearRoutes() {
  return Object.keys(MUHURAT_YEAR_SLUGS).flatMap(s => MUHURAT_YEAR_YEARS.map(y => `/muhurat/${s}/${y}`));
}

/** Every prerendered Hindi year-muhurat route. */
export function muhuratYearRoutesHi() {
  return muhuratYearRoutes().map(r => `/hi${r}`);
}
