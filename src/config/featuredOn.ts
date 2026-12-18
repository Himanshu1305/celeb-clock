/**
 * "Featured on" links required by free directory listings.
 * The homepage footer shows the first three (lazy-loaded); the full list is on /featured/ (src/pages/Featured.tsx).
 * All links are followed (no rel nofollow/ugc/sponsored) — the directories check for that.
 *
 * - Entries WITH `img`: the directory checks the homepage for its own badge image → rendered as the badge.
 * - Entries WITHOUT `img`: a plain text link is enough.
 * `width`/`height` are the image's intrinsic size; it is rendered scaled to a uniform 28px height.
 * Badge code copied from each directory's badge page (same code is live and verified on hearlog.ai).
 * Tracker: Google Sheet "BornClock growth tracker" → Backlinks tab.
 */
export interface FeaturedOnLink {
  label: string;
  href: string;
  img?: string;
  width?: number;
  height?: number;
}

export const FEATURED_ON: FeaturedOnLink[] = [
  // Badge-image directories (status "needs-badge" in the tracker, 10–11 Dec 2026).
  { label: 'Startup Fame', href: 'https://startupfa.me/s/bornclock?utm_source=bornclock.com', img: 'https://startupfa.me/badge?t=classic&theme=default', width: 171, height: 54 },
  { label: 'Fazier', href: 'https://fazier.com', img: 'https://fazier.com/api/v1//public/badges/launch_badges.svg?badge_type=launched&theme=light', width: 103, height: 44 },
  { label: 'Twelve Tools', href: 'https://twelve.tools', img: 'https://twelve.tools/badge1-light.svg', width: 200, height: 54 },
  { label: 'Findly.tools', href: 'https://findly.tools/bornclock?utm_source=bornclock', img: 'https://findly.tools/badges/findly-tools-badge-light.svg', width: 139, height: 44 },
  { label: 'SaaSBison', href: 'https://saasbison.com', img: 'https://saasbison.com/badge.png', width: 834, height: 226 },
  { label: 'Postmake', href: 'https://www.postmake.io', img: 'https://www.postmake.io/postmake_badge_light.png', width: 606, height: 192 },
  // SubmitSaaS network (8 sites, one template).
  { label: 'Launch Scroll', href: 'https://launchscroll.com/product/bornclock', img: 'https://launchscroll.com/assets/images/badge.png', width: 204, height: 54 },
  { label: 'Startup Vessel', href: 'https://startupvessel.com/product/bornclock', img: 'https://startupvessel.com/assets/images/badge.png', width: 210, height: 54 },
  { label: 'SaaS Wheel', href: 'https://saaswheel.com/product/bornclock', img: 'https://saaswheel.com/assets/images/badge.png', width: 187, height: 54 },
  { label: 'Best Tool Vault', href: 'https://besttoolvault.com/tool/bornclock', img: 'https://besttoolvault.com/assets/images/badge.png', width: 215, height: 54 },
  { label: 'Hunt for Tools', href: 'https://huntfortools.com/tool/bornclock', img: 'https://huntfortools.com/assets/images/badge.png', width: 207, height: 54 },
  { label: 'Beam Tools', href: 'https://beamtools.com/tool/bornclock', img: 'https://beamtools.com/assets/images/badge.png', width: 185, height: 54 },
  { label: 'Top Trend Tools', href: 'https://toptrendtools.com/tool/bornclock', img: 'https://toptrendtools.com/assets/images/badge.png', width: 224, height: 54 },
  { label: 'Solver Tools', href: 'https://solvertools.com/tool/bornclock', img: 'https://solvertools.com/assets/images/badge.png', width: 192, height: 54 },
  // Waiting for this deploy (tracker, 14-16 Dec 2026). The first five are already submitted and wait on their badge.
  { label: 'Neeed Directory', href: 'https://neeed.directory/products/bornclock?utm_source=bornclock', img: 'https://neeed.directory/badges/neeed-badge-light.svg', width: 139, height: 44 },
  { label: 'TheSaaSDir', href: 'https://thesaasdir.com/product/bornclock?ref=badge', img: 'https://thesaasdir.com/badge/bornclock.svg', width: 182, height: 46 },
  { label: 'SaaSLineup', href: 'https://saaslineup.com/product/bornclock?ref=badge', img: 'https://saaslineup.com/badge/bornclock.svg', width: 182, height: 46 },
  { label: 'IndieLineup', href: 'https://indielineup.com/product/bornclock?ref=badge', img: 'https://indielineup.com/badge/bornclock.svg', width: 182, height: 46 },
  { label: 'TheMicroSaaSDir', href: 'https://themicrosaasdir.com/product/bornclock?ref=badge', img: 'https://themicrosaasdir.com/badge/bornclock.svg', width: 182, height: 46 },
  { label: 'SumoDir', href: 'https://sumodir.com', img: 'https://sumodir.com/badge.png', width: 834, height: 226 },
  { label: 'DodoDirectory', href: 'https://dododirectory.com', img: 'https://dododirectory.com/badge-light.png', width: 834, height: 226 },
  { label: 'CurlShip', href: 'https://curlship.com', img: 'https://curlship.com/badge.svg', width: 120, height: 20 },
  { label: 'Sell With Boost', href: 'https://sellwithboost.com', img: 'https://sellwithboost.com/badge/listing.svg', width: 160, height: 40 },
  { label: 'Smol Launch', href: 'https://smollaunch.com', img: 'https://smollaunch.com/badges/featured.svg', width: 250, height: 60 },
  { label: 'DeepLaunch', href: 'https://deeplaunch.io', img: 'https://deeplaunch.io/badge/badge_light.svg', width: 153, height: 44 },
  { label: 'Dofollow.Tools', href: 'https://dofollow.tools', img: 'https://dofollow.tools/badge/badge_light.svg', width: 153, height: 44 },
  { label: 'Firsto', href: 'https://firsto.co', img: 'https://firsto.co/images/badges/find-us-on-firsto.svg', width: 111, height: 43 },
  { label: 'Tools Rodeo', href: 'https://www.tools.rodeo/?ref=bornclock.com', img: 'https://www.tools.rodeo/badge/tools-rodeo-badge-dark-33368f08.svg', width: 216, height: 64 },
  { label: 'FastLaunch', href: 'https://fastlaunch.io', img: 'https://fastlaunch.io/images/badges/featured-light.svg', width: 221, height: 60 },
  { label: 'IndieHustles', href: 'https://indiehustles.com', img: 'https://indiehustles.com/badge/featured.svg', width: 220, height: 56 },
  { label: 'StartupBase', href: 'https://startupbase.io', img: 'https://statics.startupbase.io/site/badges/launched-on-sb.svg', width: 359, height: 100 },
  { label: 'Launch Llama Tools', href: 'https://tools.launchllama.co', img: 'https://tools.launchllama.co/featured-badge.png?v=2', width: 600, height: 159 },
  { label: 'SaaSGrow', href: 'https://saasgrow.app', img: 'https://saasgrow.app/api/badge?type=featured&style=light', width: 240, height: 54 },
  { label: 'uFind.best', href: 'https://ufind.best', img: 'https://ufind.best/badges/ufind-best-badge-light.svg', width: 139, height: 44 },
  { label: 'Lifto', href: 'https://liftoapp.com', img: 'https://liftoapp.com/badges/featured-light.svg?v=2', width: 200, height: 54 },
  { label: 'Go Publicly', href: 'https://go-publicly.com', img: 'https://go-publicly.com/badges/featured-on-go-publicly-light.png', width: 500, height: 108 },
  { label: 'Appsy Tools', href: 'https://appsytools.com/tool/bornclock', img: 'https://appsytools.com/assets/images/badge.png', width: 192, height: 54 },
  { label: 'Tool Journey', href: 'https://tooljourney.com/tool/bornclock', img: 'https://tooljourney.com/assets/images/badge.png', width: 198, height: 54 },
  // Text links (7 Dec): ToolDirs, SaaS Cubes, Acid Tools network.
  { label: 'ToolDirs', href: 'https://tooldirs.com' },
  { label: 'SaaS Cubes', href: 'https://saascubes.com' },
  { label: 'Acid Tools', href: 'https://acidtools.com' },
  { label: 'ProductWing', href: 'https://productwing.com' },
  { label: 'Appalist', href: 'https://appalist.com' },
  { label: 'WeLikeTools', href: 'https://weliketools.com' },
  { label: 'Trustiner', href: 'https://trustiner.com' },
  { label: 'NavFolders', href: 'https://navfolders.com' },
  { label: 'DailyPings', href: 'https://dailypings.com' },
  { label: 'EasyLaunch', href: 'https://www.easylaunch.dev' },
];

export const BADGE_HEIGHT = 28;
