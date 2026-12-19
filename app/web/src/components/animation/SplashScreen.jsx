import { useEffect, useState } from "react";
import "@fontsource/orbitron/900.css"; // npm i @fontsource/orbitron

/**
 * Écran de lancement animé du logo PROTEK (SVG inline + police Orbitron).
 *
 * Props :
 *  - children : l'écran qui apparaît derrière (accueil, fil…)
 *  - brand    : (optionnel) texte en bas du splash
 *  - dark     : true = fond noir / logo blanc · false (défaut) = fond blanc / logo noir
 *  - onDone   : (optionnel) appelé à la fin de l'animation
 */

const U = 0.19; // échelle du logo : 1 unité du SVG d'origine = 0,19 px

function ProtekIcon() {
  return (
    <svg
      viewBox="0 0 499.49 189.06"
      style={{ width: 499.49 * U, height: 189.06 * U }}
      fill="currentColor"
      aria-label="PROTEK"
    >
      <path d="m499.49,94.53c0,52.21-44.07,94.53-98.44,94.53h-94.16v-32.63c6.17,0,12.13-.78,17.78-2.25,27.26-7.11,47.23-30.33,47.23-59.65s-19.29-53.19-45.84-61.25c-6.06-1.84-12.5-2.84-19.18-2.84-18.88,0-35.87,7.93-47.75,20.6-2.11,2.25-4.06,4.65-5.82,7.18l-106.09,130.83H0L118.61,42.78C140.55,15.72,173.53,0,208.37,0h192.67c54.37,0,98.44,42.32,98.44,94.53Z" />
      <path d="m282.92,158.41c0,13.02-6.96,24.41-17.37,30.65-5.36,3.22-11.63,5.06-18.33,5.06s-12.96-1.84-18.32-5.06c-10.41-6.23-17.38-17.62-17.38-30.65,0-19.72,15.98-35.7,35.7-35.7.42,0,.85,0,1.27.03,17.65.61,32.05,14.04,34.16,31.27.17,1.44.27,2.92.27,4.4Z" />
    </svg>
  );
}

function ProtekWord() {
  return (
    <svg
      viewBox="0 0 944.65 223.85"
      style={{ width: 944.65 * U, height: 223.85 * U }}
      fill="currentColor"
      className="overflow-visible"
      aria-hidden="true"
    >
      <text
        x="0"
        y="174.3"
        fontFamily="Orbitron, sans-serif"
        fontSize="198.21"
        fontWeight="900"
      >
        PROTEK
      </text>
    </svg>
  );
}

export default function SplashScreen({ children, brand, dark = false, onDone }) {
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState(0); // 0 logo complet · 1 mot se rétracte · 2 icône monte + fondu

  // On attend Orbitron avant de lancer, sinon le mot « saute » au chargement.
  useEffect(() => {
    document.fonts.load("900 100px Orbitron").finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    const t = [
      setTimeout(() => setPhase(1), 700),
      setTimeout(() => setPhase(2), 1100),
      setTimeout(() => onDone?.(), 1700),
    ];
    return () => t.forEach(clearTimeout);
  }, [ready, onDone]);

  const theme = dark ? "bg-neutral-950 text-white" : "bg-white text-neutral-900";
  const splashBg = dark ? "bg-black" : "bg-white";

  return (
    <div className={`relative h-dvh w-full overflow-hidden ${theme}`}>
      {/* Écran de destination */}
      <div
        className={`absolute inset-0 pt-16 transition-opacity duration-500 ${
          phase >= 2 ? "opacity-100" : "opacity-0"
        }`}
      >
        {children}
      </div>

      {/* Calque du splash */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${splashBg} ${
          phase >= 2 ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        {brand && (
          <p
            className={`absolute bottom-10 w-full text-center text-xs opacity-60 transition-opacity duration-300 ${
              phase >= 1 ? "!opacity-0" : ""
            }`}
          >
            {brand}
          </p>
        )}
      </div>

      {/* Logo : centré, puis monte dans l'en-tête en rétrécissant */}
      <div
        className={`absolute left-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-start
          transition-all duration-500 ease-in-out ${
            phase >= 2 ? "top-8 scale-[.55]" : "top-1/2 scale-100"
          } ${ready ? "opacity-100" : "opacity-0"}`}
      >
        <ProtekIcon />
        <div
          className="overflow-hidden transition-[max-width] duration-500 ease-in-out"
          style={{ maxWidth: phase >= 1 ? 0 : (62 + 944.65) * U }}
        >
          <div style={{ paddingLeft: 62 * U }}>
            <ProtekWord />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Squelette du fil avec effet shimmer ---------- */

const shimmer =
  "relative overflow-hidden bg-neutral-500/20 after:absolute after:inset-0 after:-translate-x-full " +
  "after:animate-shimmer after:bg-gradient-to-r after:from-transparent after:via-neutral-400/25 after:to-transparent";

export function FeedSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-8 px-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-3">
          <div className={`h-10 w-10 shrink-0 rounded-full ${shimmer}`} />
          <div className="flex-1 space-y-2.5">
            <div className={`h-3 w-2/5 rounded ${shimmer}`} />
            <div className={`h-3 w-11/12 rounded ${shimmer}`} />
            <div className={`h-3 w-3/4 rounded ${shimmer}`} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Utilisation (App.jsx) ----------

import SplashScreen, { FeedSkeleton } from "./SplashScreen";

export default function App() {
  return (
    <SplashScreen dark brand="SUN TECH PROTEK">
      <FeedSkeleton />
    </SplashScreen>
  );
}
*/
