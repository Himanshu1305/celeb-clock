/**
 * "Featured on" links required by free directory listings.
 * Each entry is a plain followed link to the directory, exactly as the
 * directory's free plan asks for (footer / homepage text link).
 * Add new directories here; the site-wide footer renders this list.
 */
export interface FeaturedOnLink {
  label: string;
  href: string;
}

export const FEATURED_ON: FeaturedOnLink[] = [
  { label: 'ToolDirs', href: 'https://tooldirs.com' },
  { label: 'SaaS Cubes', href: 'https://saascubes.com' },
  { label: 'Acid Tools', href: 'https://acidtools.com' },
  { label: 'ProductWing', href: 'https://productwing.com' },
  { label: 'Appalist', href: 'https://appalist.com' },
  { label: 'WeLikeTools', href: 'https://weliketools.com' },
  { label: 'Trustiner', href: 'https://trustiner.com' },
];
