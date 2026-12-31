/**
 * Dec 2026 — "really on screen": fires once when at least half of the element has been
 * visible for one continuous second while the tab is in the foreground. Used for the
 * funnel's offer_visible step (an offer that merely loaded was never proof it was seen).
 */
import { useEffect, useRef } from 'react';

export function useSeenOnce<T extends Element>(onSeen: () => void, enabled = true, ms = 1000) {
  const ref = useRef<T | null>(null);
  const done = useRef(false);
  const cb = useRef(onSeen);
  cb.current = onSeen;
  useEffect(() => {
    const el = ref.current;
    if (!enabled || done.current || !el || typeof IntersectionObserver === 'undefined') return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const clear = () => { if (timer) { clearTimeout(timer); timer = null; } };
    const io = new IntersectionObserver(entries => {
      const on = entries.some(e => e.isIntersecting && e.intersectionRatio >= 0.5) && document.visibilityState === 'visible';
      if (!on) { clear(); return; }
      if (timer) return;
      timer = setTimeout(() => {
        if (done.current || document.visibilityState !== 'visible') { timer = null; return; }
        done.current = true; io.disconnect(); cb.current();
      }, ms);
    }, { threshold: [0, 0.5, 1] });
    io.observe(el);
    return () => { clear(); io.disconnect(); };
  }, [enabled, ms]);
  return ref;
}
