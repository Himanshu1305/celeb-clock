import type { CSSProperties } from 'react';
import { FEATURED_ON, BADGE_HEIGHT } from '@/config/featuredOn';

/** The "Featured on" directory links: badge images first, then text links. Followed links (no nofollow).
 *  `limit` shows only the first few (the homepage); the full list lives on /featured/. */
export function FeaturedOnLinks({ linkStyle, linkClassName, limit }: { linkStyle?: CSSProperties; linkClassName?: string; limit?: number }) {
  return (
    <>
      {FEATURED_ON.slice(0, limit).map(l => (
        <a key={l.href} href={l.href} target="_blank" rel="noopener" className={linkClassName} style={l.img ? { display: 'inline-flex', alignItems: 'center' } : linkStyle}>
          {l.img
            ? <img src={l.img} alt={`Featured on ${l.label}`} height={BADGE_HEIGHT} width={Math.round((l.width! / l.height!) * BADGE_HEIGHT)} loading="lazy" decoding="async" style={{ height: BADGE_HEIGHT, width: 'auto' }} />
            : l.label}
        </a>
      ))}
    </>
  );
}
