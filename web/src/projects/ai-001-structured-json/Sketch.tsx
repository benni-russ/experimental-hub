// Strichzeichnung für Projekt AI-001: links eine Sprechblase mit losen Textzeilen, ein Pfeil durch
// einen Prüfrahmen, rechts geschweifte Klammern mit vier gleich langen Feldern und einem Haken.
export default function Sketch() {
  return (
    <svg viewBox="0 0 200 110" fill="none" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 22h52a6 6 0 0 1 6 6v34a6 6 0 0 1-6 6H34l-10 10v-10h-10a6 6 0 0 1-6-6V28a6 6 0 0 1 6-6z" stroke="currentColor" />
      <path d="M18 34c6-2 12 2 18 0s10-2 16 0M18 44c8-2 14 2 22 0M18 54c5-2 10 2 15 0s9-1 12 0" stroke="currentColor" />
      <path d="M80 50h22M96 44l6 6-6 6" stroke="currentColor" />
      <rect x="108" y="30" width="14" height="40" rx="3" stroke="currentColor" />
      <path d="M126 50h8" stroke="currentColor" />
      <path d="M150 22c-6 0-6 4-6 10v8c0 5-2 8-6 10 4 2 6 5 6 10v8c0 6 0 10 6 10" stroke="var(--farbe-sekundaer-tief)" />
      <path d="M182 22c6 0 6 4 6 10v8c0 5 2 8 6 10-4 2-6 5-6 10v8c0 6 0 10-6 10" stroke="var(--farbe-sekundaer-tief)" />
      <path d="M154 36h22M154 46h22M154 56h22M154 66h22" stroke="var(--farbe-sekundaer-tief)" />
      <path d="M158 92l5 5 10-10" stroke="var(--farbe-sekundaer-tief)" />
    </svg>
  );
}
