/**
 * "Featured on" links required by free directory listings.
 * Rendered site-wide: homepage footer (src/pages/Index.tsx), SiteFooter and Footer.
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
  // Text links (7 Dec): ToolDirs, SaaS Cubes, Acid Tools network.
  { label: 'ToolDirs', href: 'https://tooldirs.com' },
  { label: 'SaaS Cubes', href: 'https://saascubes.com' },
  { label: 'Acid Tools', href: 'https://acidtools.com' },
  { label: 'ProductWing', href: 'https://productwing.com' },
  { label: 'Appalist', href: 'https://appalist.com' },
  { label: 'WeLikeTools', href: 'https://weliketools.com' },
  { label: 'Trustiner', href: 'https://trustiner.com' },
];

export const BADGE_HEIGHT = 28;
