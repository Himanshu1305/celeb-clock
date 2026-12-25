import { Suspense } from "react";
import { PageFallback } from "@/lib/servedPage";
import { lazyWithReload, ChunkErrorBoundary } from "@/lib/lazyWithRetry";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { LegacyRedirect } from "@/components/LegacyRedirect";
import { HelmetProvider } from "react-helmet-async";

// Core Page Imports
import Index from "./pages/Index";
import { LANGS, langRoutePatterns } from '@/lib/lang/langs.js';
const BirthdayResults = lazyWithReload(() => import("./pages/BirthdayResults"));
const Auth = lazyWithReload(() => import("./pages/Auth"));
const Profile = lazyWithReload(() => import("./pages/Profile"));
const DashboardPage = lazyWithReload(() => import("./pages/DashboardPage"));
const Admin = lazyWithReload(() => import("./pages/Admin"));
const AccuracyDashboard = lazyWithReload(() => import("./pages/admin/AccuracyDashboard"));
const Upgrade = lazyWithReload(() => import("./pages/Upgrade"));
const Pricing = lazyWithReload(() => import("./pages/Pricing"));
const Zodiac = lazyWithReload(() => import("./pages/Zodiac"));
const Birthstone = lazyWithReload(() => import("./pages/Birthstone"));
const MonthHub = lazyWithReload(() => import("./pages/MonthHub"));
const MonthsHubPage = lazyWithReload(() => import("./pages/MonthsHubPage"));
import { MONTH_HUB_DATA } from "./data/monthHubData";
const FitnessRhythmPage = lazyWithReload(() => import("./pages/FitnessRhythmPage"));
import { FITNESS_PAGES } from "./data/fitnessPages";
const LifeExpectancy = lazyWithReload(() => import("./pages/LifeExpectancy"));
const LifeExpectancyFactorPage = lazyWithReload(() => import("./pages/LifeExpectancyFactorPage"));
const LongevityCalculatorPage = lazyWithReload(() => import("./pages/LongevityCalculatorPage"));
const HowLongWillILivePage = lazyWithReload(() => import("./pages/HowLongWillILivePage"));
const CelebrityPage = lazyWithReload(() => import("./pages/CelebrityPage"));
const CelebrityIndexPage = lazyWithReload(() => import("./pages/CelebrityIndexPage"));
const CelebrityHubPage = lazyWithReload(() => import("./pages/CelebrityHubPage"));
const Blog = lazyWithReload(() => import("./pages/Blog"));
const BlogPost = lazyWithReload(() => import("./pages/BlogPost"));
const About = lazyWithReload(() => import("./pages/About"));
const Privacy = lazyWithReload(() => import("./pages/Privacy"));
const Terms = lazyWithReload(() => import("./pages/Terms"));
const FAQ = lazyWithReload(() => import("./pages/FAQ"));
const Contact = lazyWithReload(() => import("./pages/Contact"));
const NotFound = lazyWithReload(() => import("./pages/NotFound"));
const AgeCalculatorPage = lazyWithReload(() => import("./pages/AgeCalculatorPage"));
const AgeInDays = lazyWithReload(() => import("./pages/AgeInDays"));
const AgeInSeconds = lazyWithReload(() => import("./pages/AgeInSeconds"));
const BirthdayCountdown = lazyWithReload(() => import("./pages/BirthdayCountdown"));
const LifeExpectancyIndiaVsUsa = lazyWithReload(() => import("./pages/LifeExpectancyIndiaVsUsa"));
const LifeExpectancyIndia = lazyWithReload(() => import("./pages/LifeExpectancyIndia"));
const LifeExpectancyUSA = lazyWithReload(() => import("./pages/LifeExpectancyUSA"));
const LifeExpectancyJapan = lazyWithReload(() => import("./pages/LifeExpectancyJapan"));
const LifeExpectancyUK = lazyWithReload(() => import("./pages/LifeExpectancyUK"));
const LifeExpectancyAustralia = lazyWithReload(() => import("./pages/LifeExpectancyAustralia"));
const LifeExpectancyCanada = lazyWithReload(() => import("./pages/LifeExpectancyCanada"));
const LifeExpectancyGermany = lazyWithReload(() => import("./pages/LifeExpectancyGermany"));
const LifeExpectancyChina = lazyWithReload(() => import("./pages/LifeExpectancyChina"));
const LifeExpectancySingapore = lazyWithReload(() => import("./pages/LifeExpectancySingapore"));
const LifeExpectancyBrazil = lazyWithReload(() => import("./pages/LifeExpectancyBrazil"));
const HindiAgeCalculator = lazyWithReload(() => import("./pages/HindiAgeCalculator"));
const HindiLifeExpectancy = lazyWithReload(() => import("./pages/HindiLifeExpectancy"));
const HindiZodiac = lazyWithReload(() => import("./pages/HindiZodiac"));
const HindiBiologicalAge = lazyWithReload(() => import("./pages/HindiBiologicalAge"));
const Widget = lazyWithReload(() => import("./pages/Widget"));
const EmbedPage = lazyWithReload(() => import("./pages/EmbedPage"));
const SunVsMoonSign = lazyWithReload(() => import("./pages/SunVsMoonSign"));
const TodaysBirthdaysPage = lazyWithReload(() => import("./pages/TodaysBirthdaysPage"));
const TodaysBirthdaysIndiaPage = lazyWithReload(() => import("./pages/TodaysBirthdaysIndiaPage"));
const ZodiacCelebritiesPage = lazyWithReload(() => import("./pages/ZodiacCelebritiesPage"));
const NumerologyPage = lazyWithReload(() => import("./pages/NumerologyPage"));
const PlanetaryAgePage = lazyWithReload(() => import("./pages/PlanetaryAgePage"));
const WeightOnPlanetsPage = lazyWithReload(() => import("./pages/WeightOnPlanetsPage"));
const Methodology = lazyWithReload(() => import("./pages/Methodology"));
const EditorialPolicy = lazyWithReload(() => import("./pages/EditorialPolicy"));
const Featured = lazyWithReload(() => import("./pages/Featured"));
const AccuracyPage = lazyWithReload(() => import("./pages/AccuracyPage"));
const BestKundliMatchingSitePage = lazyWithReload(() => import("./pages/BestKundliMatchingSitePage"));
const BestAiForKundliPage = lazyWithReload(() => import("./pages/BestAiForKundliPage"));
const MeloohaReviewPage = lazyWithReload(() => import("./pages/MeloohaReviewPage"));
const NumerologyChartPage = lazyWithReload(() => import("./pages/NumerologyChartPage"));
const WhyBornClockPage = lazyWithReload(() => import("./pages/WhyBornClockPage"));
const ZodiacSign = lazyWithReload(() => import("./pages/ZodiacSign"));
const ZodiacToday = lazyWithReload(() => import("./pages/ZodiacToday"));
const BirthstonePage = lazyWithReload(() => import("./pages/BirthstonePage"));
const NumerologyNumber = lazyWithReload(() => import("./pages/NumerologyNumber"));
const GenerationPage = lazyWithReload(() => import("./pages/Generation"));
const BirthdayHub = lazyWithReload(() => import("./pages/BirthdayHub"));
const BirthdayMonthPage = lazyWithReload(() => import("./pages/BirthdayMonthPage"));
const BirthdayDatePage = lazyWithReload(() => import("./pages/BirthdayDatePage"));
const Leaderboard = lazyWithReload(() => import("./pages/Leaderboard"));
const FamilyDashboard = lazyWithReload(() => import("./pages/FamilyDashboard"));
const GiftReport = lazyWithReload(() => import("./pages/GiftReport"));
const CoachLandingPage = lazyWithReload(() => import("./pages/CoachLandingPage"));
const BiologicalAge = lazyWithReload(() => import("./pages/BiologicalAge"));
const CountryComparison = lazyWithReload(() => import("./pages/CountryComparison"));
const BirthdayReport = lazyWithReload(() => import("./pages/BirthdayReport"));
const SampleReportPage = lazyWithReload(() => import("./pages/SampleReportPage"));
const NumerologyArticle = lazyWithReload(() => import("./pages/articles/NumerologyArticle"));
const MoonSignArticle = lazyWithReload(() => import("./pages/articles/MoonSignArticle"));
const LifeExpectancyByCountryArticle = lazyWithReload(() => import("./pages/articles/LifeExpectancyByCountryArticle"));
const LifeExpectancyIndiaArticle = lazyWithReload(() => import("./pages/articles/LifeExpectancyIndiaArticle"));
const BiologicalAgeArticle = lazyWithReload(() => import("./pages/articles/BiologicalAgeArticle"));
const VedicAstrologyArticle = lazyWithReload(() => import("./pages/articles/VedicAstrologyArticle"));
const LongevityQuizArticle = lazyWithReload(() => import("./pages/articles/LongevityQuizArticle"));
const BryanJohnsonArticle = lazyWithReload(() => import("./pages/articles/BryanJohnsonArticle"));
const HowToLiveTo100Article = lazyWithReload(() => import("./pages/articles/HowToLiveTo100Article"));
const ExerciseLongevityArticle = lazyWithReload(() => import("./pages/articles/ExerciseLongevityArticle"));
const BlueZonesDietArticle = lazyWithReload(() => import("./pages/articles/BlueZonesDietArticle"));
const NakshatraArticle = lazyWithReload(() => import("./pages/articles/NakshatraArticle"));
const LongevityFoodsIndiaArticle = lazyWithReload(() => import("./pages/articles/LongevityFoodsIndiaArticle"));
const LifePathCompatibilityArticle = lazyWithReload(() => import("./pages/articles/LifePathCompatibilityArticle"));
const DeathClockAlternativeArticle = lazyWithReload(() => import("./pages/articles/DeathClockAlternativeArticle"));
const RetirementLifeExpectancyArticle = lazyWithReload(() => import("./pages/articles/RetirementLifeExpectancyArticle"));
const ZodiacCompatibilityArticle = lazyWithReload(() => import("./pages/articles/ZodiacCompatibilityArticle"));
const BiorhythmArticle = lazyWithReload(() => import("./pages/articles/BiorhythmArticle"));
const TarotByDateOfBirthArticle = lazyWithReload(() => import("./pages/articles/TarotByDateOfBirthArticle"));
const ChineseZodiacArticle = lazyWithReload(() => import("./pages/articles/ChineseZodiacArticle"));
const BirthMonthPersonalityArticle = lazyWithReload(() => import("./pages/articles/BirthMonthPersonalityArticle"));
const EpigeneticsArticle = lazyWithReload(() => import("./pages/articles/EpigeneticsArticle"));
const LongevitySupplementsArticle = lazyWithReload(() => import("./pages/articles/LongevitySupplementsArticle"));
const IndianCelebritiesFitnessArticle = lazyWithReload(() => import("./pages/articles/IndianCelebritiesFitnessArticle"));
const FamousPeopleLivedTo100Article = lazyWithReload(() => import("./pages/articles/FamousPeopleLivedTo100Article"));
const FamousIndiansBornInJanuary = lazyWithReload(() => import("./pages/articles/FamousIndiansBornInJanuary"));
const FamousIndiansBornInFebruary = lazyWithReload(() => import("./pages/articles/FamousIndiansBornInFebruary"));
const FamousIndiansBornInMarch = lazyWithReload(() => import("./pages/articles/FamousIndiansBornInMarch"));
const FamousIndiansBornInApril = lazyWithReload(() => import("./pages/articles/FamousIndiansBornInApril"));
const FamousIndiansBornInMay = lazyWithReload(() => import("./pages/articles/FamousIndiansBornInMay"));
const FamousIndiansBornInJune = lazyWithReload(() => import("./pages/articles/FamousIndiansBornInJune"));
const FamousIndiansBornInJuly = lazyWithReload(() => import("./pages/articles/FamousIndiansBornInJuly"));
const FamousIndiansBornInAugust = lazyWithReload(() => import("./pages/articles/FamousIndiansBornInAugust"));
const FamousIndiansBornInSeptember = lazyWithReload(() => import("./pages/articles/FamousIndiansBornInSeptember"));
const FamousIndiansBornInOctober = lazyWithReload(() => import("./pages/articles/FamousIndiansBornInOctober"));
const FamousIndiansBornInNovember = lazyWithReload(() => import("./pages/articles/FamousIndiansBornInNovember"));
const FamousIndiansBornInDecember = lazyWithReload(() => import("./pages/articles/FamousIndiansBornInDecember"));
const AgeDaysHoursMinutesArticle = lazyWithReload(() => import("./pages/articles/AgeDaysHoursMinutesArticle"));
const LifeExpectancyHowCalculatedArticle = lazyWithReload(() => import("./pages/articles/LifeExpectancyHowCalculatedArticle"));
const RetirementAgeIndiaArticle = lazyWithReload(() => import("./pages/articles/RetirementAgeIndiaArticle"));
const BillionaireLongevityArticle = lazyWithReload(() => import("./pages/articles/BillionaireLongevityArticle"));
const ArticlesIndexPage = lazyWithReload(() => import("./pages/ArticlesIndexPage"));
const HindiLifeExpectancyArticle = lazyWithReload(() => import("./pages/articles/HindiLifeExpectancyArticle"));
const HindiNumerologyArticle = lazyWithReload(() => import("./pages/articles/HindiNumerologyArticle"));
const HindiJeevanPratyashaPage = lazyWithReload(() => import("./pages/articles/HindiJeevanPratyashaPage"));
const LifeExpectancySingaporeUAEPage = lazyWithReload(() => import("./pages/LifeExpectancySingaporeUAEPage"));
const OnThisDayEvents = lazyWithReload(() => import("./pages/OnThisDayEvents"));
const ReportView = lazyWithReload(() => import("./pages/ReportView"));
const ChineseZodiac = lazyWithReload(() => import("./pages/ChineseZodiac"));
const ChineseZodiacSign = lazyWithReload(() => import("./pages/ChineseZodiacSign"));
const WesternBirthChart = lazyWithReload(() => import("./pages/WesternBirthChart"));
const ChineseHoroscope = lazyWithReload(() => import("./pages/ChineseHoroscope"));
const VedicZodiac = lazyWithReload(() => import("./pages/VedicZodiac"));
const VedicAstrologyLanding = lazyWithReload(() => import("./pages/VedicAstrologyLanding"));
const ScienceLongevityLanding = lazyWithReload(() => import("./pages/ScienceLongevityLanding"));
const BirthdayFunLanding = lazyWithReload(() => import("./pages/BirthdayFunLanding"));
const MysticCornerLanding = lazyWithReload(() => import("./pages/MysticCornerLanding"));
const BirthdayCelebrityLanding = lazyWithReload(() => import("./pages/BirthdayCelebrityLanding"));
const VedicZodiacSign = lazyWithReload(() => import("./pages/VedicZodiacSign"));
const HowLongWillILive = lazyWithReload(() => import('@/pages/answers/HowLongWillILive'));
const WhatIsMyBiologicalAge = lazyWithReload(() => import('@/pages/answers/WhatIsMyBiologicalAge'));
const HowOldAmIOnMars = lazyWithReload(() => import('@/pages/answers/HowOldAmIOnMars'));
const WhatIsMyZodiacSign = lazyWithReload(() => import('@/pages/answers/WhatIsMyZodiacSign'));
const WhatIsMyLifePathNumber = lazyWithReload(() => import('@/pages/answers/WhatIsMyLifePathNumber'));
const HowToCalculateAge = lazyWithReload(() => import('@/pages/answers/HowToCalculateAge'));
const WhatGenerationAmI = lazyWithReload(() => import('@/pages/answers/WhatGenerationAmI'));
const HowToLiveLonger = lazyWithReload(() => import('@/pages/answers/HowToLiveLonger'));
const WhatIsBMI = lazyWithReload(() => import('@/pages/answers/WhatIsBMI'));
const WhatIsLifeExpectancy = lazyWithReload(() => import('@/pages/answers/WhatIsLifeExpectancy'));
const HowDoesStressAffectLifeExpectancy = lazyWithReload(() => import('@/pages/answers/HowDoesStressAffectLifeExpectancy'));
const HowManyDaysUntilMyBirthday = lazyWithReload(() => import('@/pages/answers/HowManyDaysUntilMyBirthday'));
const WhatIsMyMoonSign = lazyWithReload(() => import('@/pages/answers/WhatIsMyMoonSign'));
const WhatAffectsLifeExpectancyMost = lazyWithReload(() => import('@/pages/answers/WhatAffectsLifeExpectancyMost'));
const WhatIsEpigeneticAge = lazyWithReload(() => import('@/pages/answers/WhatIsEpigeneticAge'));
const WhatIsVedicAstrology = lazyWithReload(() => import('@/pages/answers/WhatIsVedicAstrology'));
const TarotByBirthday = lazyWithReload(() => import('@/pages/TarotByBirthday'));
const TarotReading = lazyWithReload(() => import('@/pages/TarotReading'));
const TarotCardPage = lazyWithReload(() => import('@/pages/TarotCardPage'));
const MoonSignPage = lazyWithReload(() => import('@/pages/MoonSignPage'));
const NameNumerologyPage = lazyWithReload(() => import('@/pages/NameNumerologyPage'));
const BiorhythmPage = lazyWithReload(() => import('@/pages/BiorhythmPage'));
const CompatibilityPage = lazyWithReload(() => import('@/pages/CompatibilityPage'));
const BirthdayWishPage = lazyWithReload(() => import('@/pages/BirthdayWishPage'));
const BirthdayReportGiftPage = lazyWithReload(() => import('@/pages/BirthdayReportGiftPage'));
const ForBusinessPage = lazyWithReload(() => import('@/pages/ForBusinessPage'));
const KundaliPage = lazyWithReload(() => import('@/pages/KundaliPage'));
const KundliReportPage = lazyWithReload(() => import('@/pages/KundliReportPage'));
const GiftKundliReportPage = lazyWithReload(() => import('@/pages/GiftKundliReportPage'));
const KundaliMatchPage = lazyWithReload(() => import('@/pages/KundaliMatchPage'));
const VarshphalPage = lazyWithReload(() => import('@/pages/VarshphalPage'));
// B18: Lal Kitab Kundli (English + Hindi).
const LalKitabPage = lazyWithReload(() => import('@/pages/LalKitabPage'));
const AstrologerPage = lazyWithReload(() => import('@/pages/AstrologerPage'));
const SadeSatiPage = lazyWithReload(() => import('@/pages/SadeSatiPage'));
const SadeSatiRashiPage = lazyWithReload(() => import('@/pages/SadeSatiRashiPage'));
const ManglikPage = lazyWithReload(() => import('@/pages/ManglikPage'));
const KaalSarpDoshaPage = lazyWithReload(() => import('@/pages/KaalSarpDoshaPage'));
const PersonalYearNumberPage = lazyWithReload(() => import('@/pages/PersonalYearNumberPage'));
const AngelNumbersPage = lazyWithReload(() => import('@/pages/AngelNumbersPage'));
const AngelNumberPage = lazyWithReload(() => import('@/pages/AngelNumberPage'));
const DashaCalculatorPage = lazyWithReload(() => import('@/pages/DashaCalculatorPage'));
const MuhuratPage = lazyWithReload(() => import('@/pages/MuhuratPage'));
const MuhuratYearPage = lazyWithReload(() => import('@/pages/MuhuratYearPage'));
const CareerReportPage = lazyWithReload(() => import('@/pages/CareerReportPage'));
const GemstonePage = lazyWithReload(() => import('@/pages/GemstonePage'));
const BabyNamesPage = lazyWithReload(() => import('@/pages/BabyNamesPage'));
const BabyNamesNakshatraPage = lazyWithReload(() => import('@/pages/BabyNamesNakshatraPage'));
const RashifalPage = lazyWithReload(() => import('@/pages/hi/RashifalPage'));
const HindiPanchangPage = lazyWithReload(() => import('@/pages/hi/PanchangPage'));
// Batch 9b: Hindi Kundli milan + Kundli milan by name (English + Hindi).
const HindiKundliMilanPage = lazyWithReload(() => import('@/pages/hi/KundliMilanPage'));
// B18 — regional-language pages (Tamil … Punjabi); routes built from src/lib/lang/langs.js.
const LangLandingPage = lazyWithReload(() => import('@/pages/lang/LangLandingPage'));
const LangRashifalPage = lazyWithReload(() => import('@/pages/lang/LangRashifalPage'));
const LangYearPage = lazyWithReload(() => import('@/pages/lang/LangYearPage'));
const LangYearHubPage = lazyWithReload(() => import('@/pages/lang/LangYearPage').then(m => ({ default: m.LangYearHubPage })));
const LangPanchangPage = lazyWithReload(() => import('@/pages/lang/LangPanchangPage'));
const LangKundaliPage = lazyWithReload(() => import('@/pages/lang/LangKundaliPage'));
const KundliMilanByNamePage = lazyWithReload(() => import('@/pages/KundliMilanByNamePage'));
const RashifalIndex = lazyWithReload(() => import('@/pages/RashifalIndex'));
const RashifalSign = lazyWithReload(() => import('@/pages/RashifalSign'));
const NakshatraIndex = lazyWithReload(() => import('@/pages/NakshatraIndex'));
const NakshatraPage = lazyWithReload(() => import('@/pages/NakshatraPage'));
const TransitIndex = lazyWithReload(() => import('@/pages/TransitIndex'));
const TransitYearPage = lazyWithReload(() => import('@/pages/TransitYearPage'));
const MercuryRetrograde = lazyWithReload(() => import('@/pages/MercuryRetrograde'));
const FestivalsPage = lazyWithReload(() => import('@/pages/FestivalsPage'));
// B14: 2027 pages — yearly rashifal / horoscope, festival dates, tithi lists, calendar,
// numerology and Chinese horoscope (routes = year2027Routes() in src/lib/year2027/meta.js).
const YearForecastPage = lazyWithReload(() => import('@/pages/year2027/YearForecastPage'));
const YearHubPage = lazyWithReload(() => import('@/pages/year2027/YearHubPage'));
const FestivalDatePage = lazyWithReload(() => import('@/pages/year2027/FestivalDatePage'));
const TithiListPage = lazyWithReload(() => import('@/pages/year2027/TithiListPage'));
const PradoshVrat2027 = lazyWithReload(() => import('@/pages/year2027/PradoshVrat2027'));
const HinduCalendar2027 = lazyWithReload(() => import('@/pages/year2027/HinduCalendar2027'));
const Numerology2027 = lazyWithReload(() => import('@/pages/year2027/Numerology2027'));
const ChineseHoroscope2027 = lazyWithReload(() => import('@/pages/year2027/ChineseHoroscope2027'));
const VratPage = lazyWithReload(() => import('@/pages/VratPage'));
const PlanetInSignPage = lazyWithReload(() => import('@/pages/PlanetInSignPage'));
const PlanetInHousePage = lazyWithReload(() => import('@/pages/PlanetInHousePage'));
const YogaPage = lazyWithReload(() => import('@/pages/YogaPage'));
const RemediesPage = lazyWithReload(() => import('@/pages/RemediesPage'));
const DivisionalChartPage = lazyWithReload(() => import('@/pages/DivisionalChartPage'));
const AttitudeNumberPage = lazyWithReload(() => import('@/pages/AttitudeNumberPage'));
const ChaldeanNumerologyPage = lazyWithReload(() => import('@/pages/ChaldeanNumerologyPage'));
const NameCorrectionPage = lazyWithReload(() => import('@/pages/NameCorrectionPage'));
const BusinessNameNumerologyPage = lazyWithReload(() => import('@/pages/BusinessNameNumerologyPage'));
const MobileNumberNumerologyPage = lazyWithReload(() => import('@/pages/MobileNumberNumerologyPage'));
// Batch 10 tools
const VehicleNumberNumerologyPage = lazyWithReload(() => import('@/pages/VehicleNumberNumerologyPage'));
const LoShuGridPage = lazyWithReload(() => import('@/pages/LoShuGridPage'));
const KuaNumberPage = lazyWithReload(() => import('@/pages/KuaNumberPage'));
const LoveCalculatorPage = lazyWithReload(() => import('@/pages/LoveCalculatorPage'));
const JanmaTithiPage = lazyWithReload(() => import('@/pages/JanmaTithiPage'));
const PrashnaPage = lazyWithReload(() => import('@/pages/PrashnaPage'));
const MarriageBiodataPage = lazyWithReload(() => import('@/pages/MarriageBiodataPage'));
const HouseNumberNumerologyPage = lazyWithReload(() => import('@/pages/HouseNumberNumerologyPage'));
const DoshaCheckPage = lazyWithReload(() => import('@/pages/DoshaCheckPage'));
const LifeReportPage = lazyWithReload(() => import('@/pages/LifeReportPage'));
const ChildKundliPage = lazyWithReload(() => import('@/pages/ChildKundliPage'));
const BlueZonesIndex = lazyWithReload(() => import('@/pages/BlueZonesIndex'));
const BlueZonesFactor = lazyWithReload(() => import('@/pages/BlueZonesFactor'));
const PanchangPage = lazyWithReload(() => import('@/pages/PanchangPage'));
// Batch 10: monthly Panchang calendar, planets today, Moon phase, eclipses 2026–2030.
const PanchangCalendarPage = lazyWithReload(() => import('@/pages/PanchangCalendarPage'));
const PlanetsTodayPage = lazyWithReload(() => import('@/pages/PlanetsTodayPage'));
const MoonPhasePage = lazyWithReload(() => import('@/pages/MoonPhasePage'));
const EclipsesPage = lazyWithReload(() => import('@/pages/EclipsesPage'));
const RahuKaalPage = lazyWithReload(() => import('@/pages/RahuKaalPage'));
const ChoghadiyaPage = lazyWithReload(() => import('@/pages/ChoghadiyaPage'));
const GlossaryPage = lazyWithReload(() => import('@/pages/GlossaryPage'));
const RemindersPage = lazyWithReload(() => import('@/pages/RemindersPage'));
const KundaliCompatArticle = lazyWithReload(() => import('@/pages/articles/KundaliCompatArticle'));
const DiwaliGiftPage = lazyWithReload(() => import('@/pages/DiwaliGiftPage'));
const RashiRatnaPage = lazyWithReload(() => import('@/pages/RashiRatnaPage'));
const BornOnDay = lazyWithReload(() => import('@/pages/BornOnDay'));
const BornOnDayIndia = lazyWithReload(() => import('@/pages/BornOnDayIndia'));
const BornOnIndex = lazyWithReload(() => import('@/pages/BornOnIndex'));
const BornOnIndiaIndex = lazyWithReload(() => import('@/pages/BornOnIndiaIndex'));
const AnswersIndex = lazyWithReload(() => import('@/pages/AnswersIndex'));
import { AdminRoute } from "@/components/AdminRoute";
import { ScrollToTop } from "@/components/ScrollToTop";
import { FunnelVisitBeacon } from "@/components/FunnelVisitBeacon";
import { HtmlLang } from "@/components/HtmlLang";
import { CurrencyAdminToggle } from "@/components/CurrencyAdminToggle";
import { BirthdayDiscountBanner } from "@/components/BirthdayDiscountBanner";
import { MissingStateModal } from "@/components/MissingStateModal";
import { CookieConsent } from "@/components/CookieConsent";
import { WebVitalsReporter } from "@/components/WebVitalsReporter";
import { ProfileConflictNotice } from "@/components/ProfileConflictNotice";
import { BirthDateProvider } from "./context/BirthDateContext";

const queryClient = new QueryClient();

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <CookieConsent />
        <WebVitalsReporter />
        <ProfileConflictNotice />
        <BirthDateProvider>
          <BrowserRouter>
            <ScrollToTop />
            <FunnelVisitBeacon />
            <HtmlLang />
            <CurrencyAdminToggle />
            <BirthdayDiscountBanner />
            {/* One-time GST place-of-supply capture. Self-gates: renders only for a
                logged-in premium user with no buyer_state_code (radix portals to
                body, so it overlays everything). Invisible during prerender (no session). */}
            <MissingStateModal />
            <ChunkErrorBoundary>
            {/* data-bc-page marks the page's own markup for the no-flash fallback (src/lib/servedPage). */}
            <div data-bc-page="" style={{ display: 'contents' }}>
            <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/results" element={<BirthdayResults />} />
              <Route path="/age-calculator" element={<AgeCalculatorPage />} />
              <Route path="/age-in-days" element={<AgeInDays />} />
              <Route path="/age-in-seconds" element={<AgeInSeconds />} />
              <Route path="/birthday-countdown" element={<BirthdayCountdown />} />
              {/* Batch 6 SEO: the richer article now lives at the clean URL; /articles/… 301s here. */}
              <Route path="/biological-age-vs-chronological-age" element={<BiologicalAgeArticle />} />
              <Route path="/life-expectancy-india-vs-usa" element={<LifeExpectancyIndiaVsUsa />} />
              <Route path="/life-expectancy-india" element={<LifeExpectancyIndia />} />
              <Route path="/life-expectancy-usa" element={<LifeExpectancyUSA />} />
              <Route path="/life-expectancy-japan" element={<LifeExpectancyJapan />} />
              <Route path="/life-expectancy-uk" element={<LifeExpectancyUK />} />
              <Route path="/life-expectancy-australia" element={<LifeExpectancyAustralia />} />
              <Route path="/life-expectancy-canada" element={<LifeExpectancyCanada />} />
              <Route path="/life-expectancy-germany" element={<LifeExpectancyGermany />} />
              <Route path="/life-expectancy-china" element={<LifeExpectancyChina />} />
              <Route path="/life-expectancy-singapore" element={<LifeExpectancySingapore />} />
              <Route path="/life-expectancy-brazil" element={<LifeExpectancyBrazil />} />
              <Route path="/meri-umar-kitni-hai" element={<HindiAgeCalculator />} />
              <Route path="/jivan-kal-calculator" element={<HindiLifeExpectancy />} />
              {/* Batch 9: same intent as the Hindi Mulank/Bhagyank calculator → 301 there. */}
              <Route path="/numerology-hindi" element={<LegacyRedirect otherwise="/hi/numerology-by-date-of-birth/" />} />
              <Route path="/rashifal-by-date-of-birth" element={<HindiZodiac />} />
              <Route path="/biological-age-hindi" element={<HindiBiologicalAge />} />
              <Route path="/widget/age-calculator" element={<Widget />} />
              <Route path="/embed" element={<EmbedPage />} />
              <Route path="/sun-vs-moon-sign" element={<SunVsMoonSign />} />
              <Route path="/todays-birthdays" element={<TodaysBirthdaysPage />} />
              <Route path="/todays-birthdays/india" element={<TodaysBirthdaysIndiaPage />} />
              <Route path="/numerology" element={<NumerologyPage />} />
              <Route path="/numerology/:number" element={<NumerologyNumber />} />
              <Route path="/generation" element={<GenerationPage />} />
              <Route path="/planetary-age" element={<PlanetaryAgePage />} />
              <Route path="/weight-on-planets" element={<WeightOnPlanetsPage />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/admin" element={<AdminRoute><Admin /></AdminRoute>} />
              <Route path="/admin/accuracy" element={<AdminRoute><AccuracyDashboard /></AdminRoute>} />
              <Route path="/upgrade" element={<Upgrade />} />
              <Route path="/pricing" element={<Pricing />} />
              <Route path="/zodiac" element={<Zodiac />} />
              <Route path="/zodiac/:sign" element={<ZodiacSign />} />
              <Route path="/zodiac/:sign/today" element={<ZodiacToday />} />
              <Route path="/zodiac/:sign/tomorrow" element={<ZodiacToday when="tomorrow" />} />
              <Route path="/zodiac/:sign/celebrities" element={<ZodiacCelebritiesPage />} />
              <Route path="/birthstone" element={<Birthstone />} />
              <Route path="/birthstone/:month" element={<BirthstonePage />} />
              <Route path="/life-expectancy" element={<LifeExpectancy />} />
              <Route path="/life-expectancy/factors" element={<LifeExpectancyFactorPage />} />
              <Route path="/life-expectancy/factors/:factor" element={<LifeExpectancyFactorPage />} />
              <Route path="/longevity-calculator" element={<LongevityCalculatorPage />} />
              <Route path="/biological-age-calculator" element={<LegacyRedirect otherwise="/biological-age/" />} />
              <Route path="/how-long-will-i-live" element={<HowLongWillILivePage />} />
              {/* Celebrity pages (Day 8): index, explicit hubs, then individual slug. */}
              <Route path="/celebrity" element={<CelebrityIndexPage />} />
              <Route path="/celebrity/bollywood" element={<CelebrityHubPage />} />
              <Route path="/celebrity/cricket" element={<CelebrityHubPage />} />
              <Route path="/celebrity/politics" element={<CelebrityHubPage />} />
              <Route path="/celebrity/business" element={<CelebrityHubPage />} />
              <Route path="/celebrity/music" element={<CelebrityHubPage />} />
              <Route path="/celebrity/sports" element={<CelebrityHubPage />} />
              <Route path="/celebrity/:slug" element={<CelebrityPage />} />
              {/* Part AF: /celebrity-birthday is now the enhanced Birthday & Celebrity category
                  landing page (was a redirect to /celebrity/). Keeps its indexed traffic. */}
              <Route path="/celebrity-birthday" element={<BirthdayCelebrityLanding />} />
              <Route path="/birthday" element={<LegacyRedirect otherwise="/born-on/" />} />
              <Route path="/birthday/:month/:day" element={<LegacyRedirect fallback={<BirthdayDatePage />} />} />
              {/* /birthday/:month-:day (old celebrity list) is retired → /born-on/:month-:day/ (LegacyRedirect). */}
              <Route path="/birthday/:month" element={<LegacyRedirect fallback={<BirthdayMonthPage />} />} />
              <Route path="/blog" element={<Blog />} />
              <Route path="/blog/:slug" element={<BlogPost />} />
              <Route path="/about" element={<About />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/faq" element={<FAQ />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/how-it-works" element={<Methodology />} />
              {/* Legacy path — 301'd at the edge by the Worker; this client
                  fallback covers dev + any direct SPA nav so it never 404s. */}
              <Route path="/methodology" element={<Navigate to="/how-it-works/" replace />} />
              <Route path="/editorial-policy" element={<EditorialPolicy />} />
              <Route path="/featured" element={<Featured />} />
              {/* Batch 8: dated, evidence-backed accuracy page (src/lib/accuracy/evidence.ts). */}
              <Route path="/accuracy" element={<AccuracyPage />} />
              <Route path="/best-kundli-matching-site" element={<BestKundliMatchingSitePage />} />
              <Route path="/best-ai-for-kundli-analysis" element={<BestAiForKundliPage />} />
              <Route path="/melooha-review" element={<MeloohaReviewPage />} />
              <Route path="/numerology-chart" element={<NumerologyChartPage />} />
              <Route path="/why-bornclock" element={<WhyBornClockPage />} />
              <Route path="/leaderboard" element={<Leaderboard />} />
              <Route path="/family" element={<FamilyDashboard />} />
              <Route path="/gift" element={<GiftReport />} />
              <Route path="/coach" element={<CoachLandingPage />} />
              <Route path="/biological-age" element={<BiologicalAge />} />
              <Route path="/country-comparison" element={<CountryComparison />} />
              <Route path="/birthday-report/sample" element={<SampleReportPage />} />
              <Route path="/articles/numerology-by-date-of-birth" element={<NumerologyArticle />} />
              <Route path="/articles/moon-sign-by-date-of-birth" element={<MoonSignArticle />} />
              <Route path="/articles/life-expectancy-by-country-2026" element={<LifeExpectancyByCountryArticle />} />
              <Route path="/articles/how-long-will-i-live-in-india" element={<LifeExpectancyIndiaArticle />} />
              <Route path="/articles/biological-age-vs-chronological-age" element={<LegacyRedirect otherwise="/biological-age-vs-chronological-age/" />} />
              <Route path="/articles/vedic-astrology-birth-chart" element={<VedicAstrologyArticle />} />
              <Route path="/articles/longevity-quiz" element={<LongevityQuizArticle />} />
              <Route path="/articles/bryan-johnson-blueprint-alternative" element={<BryanJohnsonArticle />} />
              <Route path="/articles/how-to-live-to-100" element={<HowToLiveTo100Article />} />
              <Route path="/articles/exercise-and-longevity" element={<ExerciseLongevityArticle />} />
              <Route path="/articles/blue-zones-diet" element={<BlueZonesDietArticle />} />
              <Route path="/articles/nakshatra-by-date-of-birth" element={<NakshatraArticle />} />
              <Route path="/articles/longevity-foods-india" element={<LongevityFoodsIndiaArticle />} />
              <Route path="/articles/life-path-number-compatibility" element={<LifePathCompatibilityArticle />} />
              <Route path="/articles/death-clock-alternative" element={<DeathClockAlternativeArticle />} />
              <Route path="/articles/retirement-planning-life-expectancy" element={<RetirementLifeExpectancyArticle />} />
              <Route path="/life-expectancy-calculator-uk" element={<LegacyRedirect otherwise="/life-expectancy-uk/" />} />
              <Route path="/life-expectancy-calculator-australia" element={<LegacyRedirect otherwise="/life-expectancy-australia/" />} />
              <Route path="/life-expectancy-calculator-usa" element={<LegacyRedirect otherwise="/life-expectancy-usa/" />} />
              <Route path="/life-expectancy-calculator-canada" element={<LegacyRedirect otherwise="/life-expectancy-canada/" />} />
              <Route path="/articles/zodiac-compatibility" element={<ZodiacCompatibilityArticle />} />
              <Route path="/articles/biorhythm-calculator" element={<BiorhythmArticle />} />
              <Route path="/articles/tarot-card-by-date-of-birth" element={<TarotByDateOfBirthArticle />} />
              {/* Batch 7: same intent as /planetary-age (same title, same calculator) → 301 there. */}
              <Route path="/articles/planetary-age-calculator" element={<LegacyRedirect otherwise="/planetary-age/" />} />
              <Route path="/articles/chinese-zodiac-by-year" element={<ChineseZodiacArticle />} />
              <Route path="/articles/birth-month-personality" element={<BirthMonthPersonalityArticle />} />
              <Route path="/articles/epigenetics-and-longevity" element={<EpigeneticsArticle />} />
              <Route path="/articles/longevity-supplements" element={<LongevitySupplementsArticle />} />
              <Route path="/articles/how-indian-celebrities-stay-fit" element={<IndianCelebritiesFitnessArticle />} />
              <Route path="/articles/famous-people-lived-to-100" element={<FamousPeopleLivedTo100Article />} />
              <Route path="/articles/famous-indians-born-in-january" element={<FamousIndiansBornInJanuary />} />
              <Route path="/articles/famous-indians-born-in-february" element={<FamousIndiansBornInFebruary />} />
              <Route path="/articles/famous-indians-born-in-march" element={<FamousIndiansBornInMarch />} />
              <Route path="/articles/famous-indians-born-in-april" element={<FamousIndiansBornInApril />} />
              <Route path="/articles/famous-indians-born-in-may" element={<FamousIndiansBornInMay />} />
              <Route path="/articles/famous-indians-born-in-june" element={<FamousIndiansBornInJune />} />
              <Route path="/articles/famous-indians-born-in-july" element={<FamousIndiansBornInJuly />} />
              <Route path="/articles/famous-indians-born-in-august" element={<FamousIndiansBornInAugust />} />
              <Route path="/articles/famous-indians-born-in-september" element={<FamousIndiansBornInSeptember />} />
              <Route path="/articles/famous-indians-born-in-october" element={<FamousIndiansBornInOctober />} />
              <Route path="/articles/famous-indians-born-in-november" element={<FamousIndiansBornInNovember />} />
              <Route path="/articles/famous-indians-born-in-december" element={<FamousIndiansBornInDecember />} />
              <Route path="/articles/age-in-days-hours-minutes" element={<AgeDaysHoursMinutesArticle />} />
              <Route path="/articles/life-expectancy-how-it-is-calculated" element={<LifeExpectancyHowCalculatedArticle />} />
              <Route path="/articles/retirement-age-india-life-expectancy" element={<RetirementAgeIndiaArticle />} />
              <Route path="/articles/longevity-habits-of-indian-billionaires" element={<BillionaireLongevityArticle />} />
              <Route path="/articles" element={<ArticlesIndexPage />} />
              <Route path="/hi/life-expectancy-calculator" element={<HindiLifeExpectancyArticle />} />
              <Route path="/hi/numerology-by-date-of-birth" element={<HindiNumerologyArticle />} />
              <Route path="/hi/meri-jeevan-pratyasha" element={<HindiJeevanPratyashaPage />} />
              <Route path="/life-expectancy-calculator-singapore-uae" element={<LifeExpectancySingaporeUAEPage />} />
              <Route path="/born-on/:month/:day" element={<LegacyRedirect />} />
              <Route path="/on-this-day" element={<OnThisDayEvents />} />
              <Route path="/on-this-day/:month/:day" element={<OnThisDayEvents />} />
              <Route path="/birthday-report" element={<BirthdayReport />} />
              <Route path="/report/:slug" element={<ReportView />} />
              <Route path="/chinese-zodiac" element={<ChineseZodiac />} />
              <Route path="/chinese-zodiac/:animal" element={<ChineseZodiacSign />} />
              <Route path="/chinese-horoscope" element={<ChineseHoroscope />} />
              <Route path="/chinese-horoscope/:animal" element={<ChineseHoroscope />} />
              <Route path="/vedic-astrology" element={<VedicAstrologyLanding />} />
              <Route path="/science-longevity" element={<ScienceLongevityLanding />} />
              <Route path="/birthday-fun" element={<BirthdayFunLanding />} />
              <Route path="/mystic-corner" element={<MysticCornerLanding />} />
              <Route path="/vedic-zodiac" element={<VedicZodiac />} />
              <Route path="/vedic-zodiac/:rashi" element={<VedicZodiacSign />} />
              <Route path="/western-birth-chart" element={<WesternBirthChart />} />
              <Route path="/answers" element={<AnswersIndex />} />
              <Route path="/answers/how-long-will-i-live" element={<LegacyRedirect otherwise="/how-long-will-i-live/" />} />
              <Route path="/answers/what-is-my-biological-age" element={<WhatIsMyBiologicalAge />} />
              {/* Batch 11: retired duplicate of the finder — 301 in the Worker (duplicateRedirects). */}
              <Route path="/answers/who-shares-my-birthday" element={<LegacyRedirect otherwise="/celebrity-birthday/" />} />
              <Route path="/answers/how-old-am-i-on-mars" element={<LegacyRedirect otherwise="/planetary-age/" />} />
              <Route path="/answers/what-is-my-zodiac-sign" element={<WhatIsMyZodiacSign />} />
              <Route path="/answers/what-is-my-life-path-number" element={<WhatIsMyLifePathNumber />} />
              <Route path="/answers/how-to-calculate-age" element={<HowToCalculateAge />} />
              <Route path="/answers/what-generation-am-i" element={<LegacyRedirect otherwise="/generation/" />} />
              <Route path="/answers/how-to-live-longer" element={<HowToLiveLonger />} />
              <Route path="/answers/what-is-bmi" element={<WhatIsBMI />} />
              <Route path="/answers/what-is-life-expectancy" element={<WhatIsLifeExpectancy />} />
              <Route path="/answers/how-does-stress-affect-life-expectancy" element={<HowDoesStressAffectLifeExpectancy />} />
              <Route path="/answers/how-many-days-until-my-birthday" element={<HowManyDaysUntilMyBirthday />} />
              <Route path="/answers/what-is-my-moon-sign" element={<WhatIsMyMoonSign />} />
              <Route path="/answers/what-affects-life-expectancy-most" element={<WhatAffectsLifeExpectancyMost />} />
              <Route path="/answers/what-is-epigenetic-age" element={<WhatIsEpigeneticAge />} />
              <Route path="/answers/what-is-vedic-astrology" element={<WhatIsVedicAstrology />} />
              <Route path="/tarot-card-by-birthday" element={<TarotByBirthday />} />
              <Route path="/tarot-reading" element={<TarotReading />} />
              <Route path="/tarot/cards" element={<TarotCardPage />} />
              <Route path="/tarot/cards/:slug" element={<TarotCardPage />} />
              <Route path="/moon-sign" element={<MoonSignPage />} />
              <Route path="/name-numerology" element={<NameNumerologyPage />} />
              <Route path="/biorhythm" element={<BiorhythmPage />} />
              <Route path="/compatibility" element={<CompatibilityPage />} />
              <Route path="/wish" element={<BirthdayWishPage />} />
              <Route path="/birthday-report/gift" element={<BirthdayReportGiftPage />} />
              <Route path="/for-business" element={<ForBusinessPage />} />
              <Route path="/kundali" element={<KundaliPage />} />
              <Route path="/hi/kundali" element={<KundaliPage lang="hi" />} />
              <Route path="/kundli-report" element={<KundliReportPage />} />
              <Route path="/kundli-report/:slug" element={<KundliReportPage />} />
              <Route path="/kundli-match-report" element={<KundliReportPage sampleKind="match_report" />} />
              <Route path="/year-ahead-report" element={<KundliReportPage sampleKind="year_report" />} />
              <Route path="/gift-kundli-report" element={<GiftKundliReportPage />} />
              {/* Dec 2026: the paid reports in Hindi. */}
              <Route path="/hi/kundli-report" element={<KundliReportPage lang="hi" />} />
              <Route path="/hi/kundli-report/:slug" element={<KundliReportPage lang="hi" />} />
              <Route path="/hi/kundli-match-report" element={<KundliReportPage sampleKind="match_report" lang="hi" />} />
              <Route path="/hi/year-ahead-report" element={<KundliReportPage sampleKind="year_report" lang="hi" />} />
              <Route path="/hi/gift-kundli-report" element={<GiftKundliReportPage lang="hi" />} />
              <Route path="/kundali-match" element={<KundaliMatchPage />} />
              {/* B18: free Varshphal (Tajik annual chart), English + Hindi. */}
              <Route path="/varshphal" element={<VarshphalPage />} />
              <Route path="/hi/varshphal" element={<VarshphalPage lang="hi" />} />
              <Route path="/lal-kitab" element={<LalKitabPage />} />
              <Route path="/hi/lal-kitab" element={<LalKitabPage lang="hi" />} />
              <Route path="/kundli-milan-by-name" element={<KundliMilanByNamePage lang="en" />} />
              <Route path="/hi/kundli-milan" element={<HindiKundliMilanPage />} />
              <Route path="/hi/naam-se-kundli-milan" element={<KundliMilanByNamePage lang="hi" />} />
              <Route path="/astrologer" element={<AstrologerPage />} />
              <Route path="/sade-sati" element={<SadeSatiPage />} />
              <Route path="/sade-sati/:rashi" element={<SadeSatiRashiPage />} />
              <Route path="/hi/sade-sati/:rashi" element={<SadeSatiRashiPage lang="hi" />} />
              <Route path="/manglik" element={<ManglikPage />} />
              <Route path="/kaal-sarp-dosha" element={<KaalSarpDoshaPage />} />
              <Route path="/personal-year-number" element={<PersonalYearNumberPage />} />
              <Route path="/angel-numbers" element={<AngelNumbersPage />} />
              <Route path="/angel-numbers/:number" element={<AngelNumberPage />} />
              <Route path="/dasha-calculator" element={<DashaCalculatorPage />} />
              <Route path="/muhurat" element={<MuhuratPage />} />
              <Route path="/muhurat/:type/:year" element={<MuhuratYearPage />} />
              <Route path="/hi/muhurat/:type/:year" element={<MuhuratYearPage lang="hi" />} />
              <Route path="/career-report" element={<CareerReportPage />} />
              <Route path="/gemstones" element={<GemstonePage />} />
              <Route path="/baby-names" element={<BabyNamesPage />} />
              <Route path="/baby-names/nakshatra/:slug" element={<BabyNamesNakshatraPage />} />
              {/* B18 — regional languages: one route set per language (src/lib/lang/langs.js langRoutePatterns). */}
              {LANGS.flatMap(l => langRoutePatterns(l).map(r => {
                const C = { landing: LangLandingPage, rashifalHub: LangRashifalPage, rashifal: LangRashifalPage, yearHub: LangYearHubPage, year: LangYearPage, panchang: LangPanchangPage, panchangCity: LangPanchangPage, kundali: LangKundaliPage }[r.page];
                return <Route key={r.path} path={r.path} element={<C code={l.code} />} />;
              }))}
              <Route path="/hi/rashifal/:rashi" element={<RashifalPage />} />
              <Route path="/hi/rashifal" element={<RashifalPage />} />
              <Route path="/hi/panchang" element={<HindiPanchangPage />} />
              <Route path="/hi/panchang/:city" element={<HindiPanchangPage />} />
              {/* B14: 2027 pages (static "2027" segments outrank /rashifal/:rashi/:period) */}
              <Route path="/rashifal-2027" element={<YearHubPage system="vedic" />} />
              <Route path="/hi/rashifal-2027" element={<YearHubPage system="vedic" lang="hi" />} />
              <Route path="/horoscope-2027" element={<YearHubPage system="western" />} />
              <Route path="/rashifal/:sign/2027" element={<YearForecastPage system="vedic" />} />
              <Route path="/hi/rashifal/:sign/2027" element={<YearForecastPage system="vedic" lang="hi" />} />
              <Route path="/horoscope/:sign/2027" element={<YearForecastPage system="western" />} />
              <Route path="/festivals/2027/:slug" element={<FestivalDatePage />} />
              <Route path="/hi/festivals/2027/:slug" element={<FestivalDatePage lang="hi" />} />
              <Route path="/ekadashi-2027" element={<TithiListPage kind="ekadashi" />} />
              <Route path="/purnima-2027" element={<TithiListPage kind="purnima" />} />
              <Route path="/amavasya-2027" element={<TithiListPage kind="amavasya" />} />
              <Route path="/pradosh-vrat-2027" element={<PradoshVrat2027 />} />
              <Route path="/hindu-calendar-2027" element={<HinduCalendar2027 />} />
              <Route path="/numerology-2027" element={<Numerology2027 />} />
              <Route path="/chinese-horoscope-2027" element={<ChineseHoroscope2027 />} />
              <Route path="/rashifal" element={<RashifalIndex />} />
              <Route path="/rashifal/:rashi" element={<RashifalSign />} />
              <Route path="/rashifal/:rashi/:period" element={<RashifalSign />} />
              <Route path="/transit" element={<TransitIndex />} />
              <Route path="/transit/:planet/:year" element={<TransitYearPage />} />
              <Route path="/mercury-retrograde" element={<MercuryRetrograde />} />
              <Route path="/mercury-retrograde/:year" element={<MercuryRetrograde />} />
              <Route path="/festivals" element={<FestivalsPage />} />
              <Route path="/festivals/:year" element={<FestivalsPage />} />
              {/* Batch 10: vrat katha + puja vidhi (English + Hindi) */}
              <Route path="/vrat" element={<VratPage />} />
              <Route path="/vrat/:slug" element={<VratPage />} />
              <Route path="/hi/vrat" element={<VratPage lang="hi" />} />
              <Route path="/hi/vrat/:slug" element={<VratPage lang="hi" />} />
              <Route path="/planet-in-sign" element={<PlanetInSignPage />} />
              <Route path="/planet-in-sign/:planet/:sign" element={<PlanetInSignPage />} />
              <Route path="/planet-in-house" element={<PlanetInHousePage />} />
              <Route path="/planet-in-house/:planet/:house" element={<PlanetInHousePage />} />
              <Route path="/yoga" element={<YogaPage />} />
              <Route path="/yoga/:slug" element={<YogaPage />} />
              <Route path="/remedies" element={<RemediesPage />} />
              <Route path="/remedies/:slug" element={<RemediesPage />} />
              <Route path="/hi/upay" element={<RemediesPage lang="hi" />} />
              <Route path="/hi/upay/:slug" element={<RemediesPage lang="hi" />} />
              <Route path="/divisional-charts" element={<DivisionalChartPage />} />
              <Route path="/divisional-charts/:slug" element={<DivisionalChartPage />} />
              <Route path="/nakshatra" element={<NakshatraIndex />} />
              <Route path="/nakshatra/:slug" element={<NakshatraPage />} />
              <Route path="/attitude-number" element={<AttitudeNumberPage />} />
              <Route path="/chaldean-numerology" element={<ChaldeanNumerologyPage />} />
              <Route path="/name-correction" element={<NameCorrectionPage />} />
              <Route path="/business-name-numerology" element={<BusinessNameNumerologyPage />} />
              <Route path="/mobile-number-numerology" element={<MobileNumberNumerologyPage />} />
              {/* Batch 10 tools */}
              <Route path="/vehicle-number-numerology" element={<VehicleNumberNumerologyPage />} />
              <Route path="/lo-shu-grid-calculator" element={<LoShuGridPage />} />
              <Route path="/kua-number-calculator" element={<KuaNumberPage />} />
              <Route path="/love-calculator" element={<LoveCalculatorPage />} />
              <Route path="/janma-tithi-calculator" element={<JanmaTithiPage />} />
              <Route path="/prashna" element={<PrashnaPage />} />
              <Route path="/marriage-biodata-maker" element={<MarriageBiodataPage />} />
              <Route path="/house-number-numerology" element={<HouseNumberNumerologyPage />} />
              <Route path="/pitra-dosha" element={<DoshaCheckPage kind="pitra" />} />
              <Route path="/mool-dosha" element={<DoshaCheckPage kind="mool" />} />
              <Route path="/grahan-dosha" element={<DoshaCheckPage kind="grahan" />} />
              <Route path="/nadi-dosha" element={<DoshaCheckPage kind="nadi" />} />
              <Route path="/life-report" element={<LifeReportPage />} />
              <Route path="/child-kundli" element={<ChildKundliPage />} />
              <Route path="/blue-zones" element={<BlueZonesIndex />} />
              <Route path="/blue-zones/:factor" element={<BlueZonesFactor />} />
              <Route path="/glossary" element={<GlossaryPage />} />
              <Route path="/panchang" element={<PanchangPage />} />
              <Route path="/panchang/:city" element={<PanchangPage />} />
              <Route path="/panchang-calendar" element={<PanchangCalendarPage />} />
              <Route path="/planets-today" element={<PlanetsTodayPage />} />
              <Route path="/moon-phase" element={<MoonPhasePage />} />
              <Route path="/eclipses" element={<EclipsesPage />} />
              <Route path="/eclipses/:year" element={<EclipsesPage />} />
              <Route path="/rahu-kaal" element={<RahuKaalPage />} />
              <Route path="/rahu-kaal/:city" element={<RahuKaalPage />} />
              <Route path="/choghadiya" element={<ChoghadiyaPage />} />
              <Route path="/choghadiya/:city" element={<ChoghadiyaPage />} />
              <Route path="/born-on/:month/:day/personality" element={<LegacyRedirect />} />
              <Route path="/reminders" element={<RemindersPage />} />
              <Route path="/articles/kundali-compatibility" element={<KundaliCompatArticle />} />
              <Route path="/diwali-gift" element={<DiwaliGiftPage />} />
              <Route path="/compatibility/:sign1/:sign2" element={<CompatibilityPage />} />
              <Route path="/rashi-ratna" element={<RashiRatnaPage />} />
              {MONTH_HUB_DATA.map(m => (
                <Route key={m.slug} path={`/born-in-${m.slug}`} element={<MonthHub />} />
              ))}
              {FITNESS_PAGES.map(p => (
                <Route key={p.slug} path={`/${p.slug}`} element={<FitnessRhythmPage />} />
              ))}
              <Route path="/born-in" element={<MonthsHubPage />} />
              <Route path="/born-on" element={<BornOnIndex />} />
              <Route path="/born-on/india" element={<BornOnIndiaIndex />} />
              <Route path="/born-on/:slug/india" element={<LegacyRedirect fallback={<BornOnDayIndia />} />} />
              <Route path="/born-on/:slug" element={<LegacyRedirect fallback={<BornOnDay />} />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            </Suspense>
            </div>
            </ChunkErrorBoundary>
          </BrowserRouter>
        </BirthDateProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;