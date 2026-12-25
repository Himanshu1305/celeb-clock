/**
 * Lucky profile for each Mulank (birth-day number) — the "favourable" block Indian
 * calculators show. Favourable days, numbers, dates and fast day follow AstroSage's
 * Cheiro/Chaldean numerology calculator (astrosage.com/numerology/calculator.asp, run for
 * birth days 1–9 on 25 Dec 2026), so a user checking us against the market leader sees
 * the same lists. Planet, colour, direction, deity and the planet's beej mantra are the
 * classical associations of the ruling planet (4 = Rahu, 7 = Ketu).
 * Where we differ on purpose: for 3 (Jupiter) AstroSage lists Blue Sapphire / Cat's Eye;
 * the classical gem of Jupiter is Yellow Sapphire (Pukhraj), which we show.
 * Gems are optional remedies — a gem should be worn only after checking the full chart.
 */
export interface LuckyProfile {
  planet: string; planetHi: string;
  days: string[]; daysHi: string[];
  numbers: number[];
  dates: number[];
  colour: string; colourHi: string;
  gem: string; gemHi: string;
  direction: string; directionHi: string;
  deity: string; deityHi: string;
  fast: string; fastHi: string;
  mantra: string; mantraHi: string;
}

export const LUCKY_PROFILE: Record<number, LuckyProfile> = {
  1: {
    planet: 'Sun', planetHi: 'सूर्य',
    days: ["Sunday", "Monday"], daysHi: ["रविवार", "सोमवार"],
    numbers: [1, 4, 7],
    dates: [1, 2, 4, 7, 10, 11, 13, 16, 19, 20, 22, 25, 28, 29, 31],
    colour: 'Red, orange, golden', colourHi: 'लाल, नारंगी, सुनहरा',
    gem: "Ruby (Manik)", gemHi: 'माणिक्य',
    direction: 'East', directionHi: 'पूर्व',
    deity: 'Lord Shiva and Surya', deityHi: 'भगवान शिव और सूर्य देव',
    fast: 'Sunday', fastHi: 'रविवार',
    mantra: 'Om Hraam Hreem Hraum Sah Suryaya Namah', mantraHi: 'ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः',
  },
  2: {
    planet: 'Moon', planetHi: 'चंद्र',
    days: ["Monday", "Sunday", "Friday"], daysHi: ["सोमवार", "रविवार", "शुक्रवार"],
    numbers: [2],
    dates: [1, 2, 4, 7, 10, 11, 13, 16, 19, 20, 22, 25, 28, 29, 31],
    colour: 'White, cream', colourHi: 'सफ़ेद, क्रीम',
    gem: "Pearl (Moti)", gemHi: 'मोती',
    direction: 'North-West', directionHi: 'उत्तर-पश्चिम',
    deity: 'Lord Shiva and Goddess Durga', deityHi: 'भगवान शिव और मां दुर्गा',
    fast: 'Monday', fastHi: 'सोमवार',
    mantra: 'Om Shraam Shreem Shraum Sah Chandramase Namah', mantraHi: 'ॐ श्रां श्रीं श्रौं सः चंद्रमसे नमः',
  },
  3: {
    planet: 'Jupiter', planetHi: 'गुरु (बृहस्पति)',
    days: ["Thursday", "Tuesday", "Friday"], daysHi: ["गुरुवार", "मंगलवार", "शुक्रवार"],
    numbers: [6, 9],
    dates: [3, 6, 9, 12, 15, 18, 21, 24, 27, 30],
    colour: 'Yellow', colourHi: 'पीला',
    gem: "Yellow Sapphire (Pukhraj)", gemHi: 'पुखराज',
    direction: 'North-East', directionHi: 'उत्तर-पूर्व (ईशान)',
    deity: 'Lord Vishnu', deityHi: 'भगवान विष्णु',
    fast: 'Thursday', fastHi: 'गुरुवार',
    mantra: 'Om Graam Greem Graum Sah Gurave Namah', mantraHi: 'ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः',
  },
  4: {
    planet: 'Rahu', planetHi: 'राहु',
    days: ["Saturday", "Sunday", "Monday"], daysHi: ["शनिवार", "रविवार", "सोमवार"],
    numbers: [4],
    dates: [1, 2, 4, 7, 10, 11, 13, 16, 19, 20, 22, 25, 28, 29, 31],
    colour: 'Blue, grey', colourHi: 'नीला, स्लेटी',
    gem: "Hessonite (Gomed)", gemHi: 'गोमेद',
    direction: 'East', directionHi: 'पूर्व',
    deity: 'Goddess Durga', deityHi: 'मां दुर्गा',
    fast: 'Saturday', fastHi: 'शनिवार',
    mantra: 'Om Bhraam Bhreem Bhraum Sah Rahave Namah', mantraHi: 'ॐ भ्रां भ्रीं भ्रौं सः राहवे नमः',
  },
  5: {
    planet: 'Mercury', planetHi: 'बुध',
    days: ["Wednesday", "Thursday", "Friday"], daysHi: ["बुधवार", "गुरुवार", "शुक्रवार"],
    numbers: [1, 3, 5],
    dates: [5, 14, 23],
    colour: 'Green', colourHi: 'हरा',
    gem: "Emerald (Panna)", gemHi: 'पन्ना',
    direction: 'North', directionHi: 'उत्तर',
    deity: 'Lord Vishnu', deityHi: 'भगवान विष्णु',
    fast: 'Wednesday', fastHi: 'बुधवार',
    mantra: 'Om Braam Breem Braum Sah Budhaya Namah', mantraHi: 'ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः',
  },
  6: {
    planet: 'Venus', planetHi: 'शुक्र',
    days: ["Friday", "Tuesday", "Thursday"], daysHi: ["शुक्रवार", "मंगलवार", "गुरुवार"],
    numbers: [3, 9],
    dates: [3, 6, 9, 12, 15, 18, 21, 24, 27, 30],
    colour: 'White, light pink', colourHi: 'सफ़ेद, हल्का गुलाबी',
    gem: "Diamond (Heera) or White Sapphire", gemHi: 'हीरा या सफ़ेद पुखराज',
    direction: 'South-East', directionHi: 'दक्षिण-पूर्व (आग्नेय)',
    deity: 'Goddess Durga / Lakshmi', deityHi: 'मां दुर्गा / लक्ष्मी',
    fast: 'Friday', fastHi: 'शुक्रवार',
    mantra: 'Om Draam Dreem Draum Sah Shukraya Namah', mantraHi: 'ॐ द्रां द्रीं द्रौं सः शुक्राय नमः',
  },
  7: {
    planet: 'Ketu', planetHi: 'केतु',
    days: ["Sunday", "Monday"], daysHi: ["रविवार", "सोमवार"],
    numbers: [1],
    dates: [1, 2, 4, 7, 10, 11, 13, 16, 19, 20, 22, 25, 28, 29, 31],
    colour: 'Multicolour, light shades', colourHi: 'चितकबरा, हल्के रंग',
    gem: "Cat's Eye (Lahsuniya)", gemHi: 'लहसुनिया',
    direction: 'North-East', directionHi: 'उत्तर-पूर्व (ईशान)',
    deity: 'Lord Ganesha', deityHi: 'भगवान गणेश',
    fast: 'Tuesday', fastHi: 'मंगलवार',
    mantra: 'Om Sraam Sreem Sraum Sah Ketave Namah', mantraHi: 'ॐ स्रां स्रीं स्रौं सः केतवे नमः',
  },
  8: {
    planet: 'Saturn', planetHi: 'शनि',
    days: ["Saturday", "Sunday", "Monday"], daysHi: ["शनिवार", "रविवार", "सोमवार"],
    numbers: [8],
    dates: [8, 17, 26],
    colour: 'Black, dark blue', colourHi: 'काला, गहरा नीला',
    gem: "Blue Sapphire (Neelam)", gemHi: 'नीलम',
    direction: 'West', directionHi: 'पश्चिम',
    deity: 'Lord Shani, Hanuman and Bhairav', deityHi: 'शनि देव, हनुमान जी और भैरव',
    fast: 'Saturday', fastHi: 'शनिवार',
    mantra: 'Om Praam Preem Praum Sah Shanaischaraya Namah', mantraHi: 'ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः',
  },
  9: {
    planet: 'Mars', planetHi: 'मंगल',
    days: ["Tuesday", "Thursday", "Friday"], daysHi: ["मंगलवार", "गुरुवार", "शुक्रवार"],
    numbers: [9],
    dates: [3, 6, 9, 12, 15, 18, 21, 24, 27, 30],
    colour: 'Red', colourHi: 'लाल',
    gem: "Red Coral (Moonga)", gemHi: 'मूंगा',
    direction: 'South', directionHi: 'दक्षिण',
    deity: 'Lord Hanuman', deityHi: 'हनुमान जी',
    fast: 'Tuesday', fastHi: 'मंगलवार',
    mantra: 'Om Kraam Kreem Kraum Sah Bhaumaya Namah', mantraHi: 'ॐ क्रां क्रीं क्रौं सः भौमाय नमः',
  },
};
