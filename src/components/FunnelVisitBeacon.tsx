/** Dec 2026 — one cookie-free "visit" count per page view (see src/lib/analytics/funnelBeacon.ts). */
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { funnelBeacon } from '@/lib/analytics/funnelBeacon';

export function FunnelVisitBeacon() {
  const { pathname } = useLocation();
  useEffect(() => { funnelBeacon('visit'); }, [pathname]);
  return null;
}
