import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./styles/fonts.css";
import "./index.css";
import "./i18n";
import { applyCurrencyOverrideFromUrl } from "@/lib/pricing";
import { captureServedPage } from "@/lib/servedPage";
import { installApiRetry } from "@/lib/apiRetry";
import { installEnglishLinkListener } from "@/lib/lang/pref";
import { IS_APP } from "@/native/isApp";

// Honour ?currency=USD|INR before first paint — forces display + checkout
// currency for the session (persisted in sessionStorage). Testing/admin aid.
applyCurrencyOverrideFromUrl();

// Keep the served (prerendered) page on screen while its code loads — see src/lib/servedPage.
captureServedPage();
installEnglishLinkListener(); // Dec 2026: "Read in English" links switch the remembered language back
const start = () => {
  installApiRetry(); // Dec 2026: quiet retries for /api GETs cut off by the Worker CPU limit
  createRoot(document.getElementById("root")!).render(<App />);
};
// Android app only: native network, sharing, printing and Back button are set up first.
if (IS_APP) void import("./native/bootstrap").then(m => { m.installApp(); start(); });
else start();

// Installable PWA (P3): register the service worker in built (non-dev) environments only,
// so vite dev HMR is never intercepted. The SW is network-first for HTML (no stale-shell
// hazard) and offline-capable via /offline.html. See public/sw.js.
if (!IS_APP && import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((err) => {
      console.debug("[pwa] service worker registration failed:", err);
    });
  });
}

// Safety net (Dec 2026): if the main stylesheet failed to load (a chunk gone after a deploy, a flaky
// network), the page shows unstyled. Reload once to fetch fresh files; the session flag stops loops.
if (import.meta.env.PROD) {
  const reloadOnce = () => {
    try {
      if (sessionStorage.getItem('bc-css-reload')) return;
      sessionStorage.setItem('bc-css-reload', '1');
    } catch { /* storage blocked: still try once per page load */ }
    location.reload();
  };
  window.addEventListener("load", () => {
    window.setTimeout(() => {
      const styled = getComputedStyle(document.documentElement).getPropertyValue("--brand-navy").trim() !== "";
      if (!styled) reloadOnce();
    }, 300);
  });
  window.addEventListener("vite:preloadError", () => reloadOnce());
}
