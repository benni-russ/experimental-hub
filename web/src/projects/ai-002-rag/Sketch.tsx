// Strichzeichnung für Projekt AI-002: links ein Stapel Hilfeartikel, eine Lupe hebt zwei Zeilen
// heraus, rechts eine Sprechblase mit Antwortzeilen und zwei kleinen Quellenmarken.
export default function Sketch() {
  return (
    <svg viewBox="0 0 200 110" fill="none" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 30h44v58H22zM28 24h44v58M34 18h44v58" stroke="currentColor" />
      <path d="M28 42h30M28 52h24M28 62h30M28 72h20" stroke="currentColor" />
      <circle cx="74" cy="56" r="11" stroke="var(--farbe-sekundaer-tief)" />
      <path d="M82 64l8 8" stroke="var(--farbe-sekundaer-tief)" />
      <path d="M68 53h12M68 59h9" stroke="var(--farbe-sekundaer-tief)" />
      <path d="M100 56h18M112 50l6 6-6 6" stroke="currentColor" />
      <path d="M130 26h52a6 6 0 0 1 6 6v34a6 6 0 0 1-6 6h-32l-10 10v-10h-10a6 6 0 0 1-6-6V32a6 6 0 0 1 6-6z" stroke="currentColor" />
      <path d="M134 40h30M134 50h26M134 60h22" stroke="currentColor" />
      <rect x="168" y="36" width="12" height="8" rx="2" stroke="var(--farbe-sekundaer-tief)" />
      <rect x="164" y="56" width="12" height="8" rx="2" stroke="var(--farbe-sekundaer-tief)" />
    </svg>
  );
}
