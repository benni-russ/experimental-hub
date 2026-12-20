// Strichzeichnung für Projekt A-005: ein Weg aus vier Stationen von der Glühbirne zum Haken.
export default function Sketch() {
  return (
    <svg viewBox="0 0 200 110" fill="none" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M30 48a12 12 0 1 1 16 0c-2 2-3 4-3 7h-10c0-3-1-5-3-7z" stroke="currentColor" />
      <path d="M33 61h10M35 66h6" stroke="currentColor" />
      <path d="M52 58C70 80 86 80 96 62" stroke="currentColor" strokeDasharray="3 4" />
      <rect x="92" y="38" width="22" height="22" rx="3" stroke="currentColor" />
      <path d="M97 45h12M97 50h12M97 55h7" stroke="currentColor" />
      <path d="M118 50C128 30 140 30 148 46" stroke="currentColor" strokeDasharray="3 4" />
      <circle cx="162" cy="56" r="14" stroke="var(--farbe-sekundaer-tief)" />
      <path d="M155 56l5 5 9-10" stroke="var(--farbe-sekundaer-tief)" />
      <path d="M20 92H180" stroke="currentColor" />
      <path d="M38 88v8M103 88v8M162 88v8" stroke="currentColor" />
    </svg>
  );
}
