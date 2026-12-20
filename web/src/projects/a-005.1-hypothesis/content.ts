import type { ContentMeta } from '@hub/shared';

// Die Texte hier nennen keine Zahlen; content.test.ts prüft das.
// Karten und Reflexion zeigen reinen Text: keine Backticks.

export const meta: ContentMeta = {
  id: 'A-005.1',
  slug: 'hypothesis',
  title: 'Hypothesen bilden',
  track: 'experimentation',
  kind: 'unit',
  question: 'Wie schreibe ich eine Hypothese so, dass ein Test sie wirklich prüfen kann?',
  buildsOn: [],
  leadsTo: [],
  attachedTo: 'A-005',
  intro: {
    text:
      'Jeder Test beginnt mit einem Satz. Ist der Satz vage, kann der Test nichts entscheiden: Jedes Ergebnis passt irgendwie dazu. ' +
      'Hier lernst du einen kurzen Aufbau mit drei Teilen, die Regel „eine Hypothese, eine Änderung“ und wie Ebene und Kennzahl zusammenpassen. Am Ende bewertest du selbst fünf Beispiele.',
  },
  quiz: [],
  reflection: [
    {
      id: 'A-005.1-refl-01',
      prompt: 'Nimm eine Idee, die in deinem Team gerade diskutiert wird, und schreib sie als Weil, glauben wir, messbar an. Welcher Teil war am schwersten, und warum?',
    },
    {
      id: 'A-005.1-refl-02',
      prompt: 'Welche Schutzkennzahl würdest du zu deiner Hypothese wählen? Was müsste passieren, damit du die Änderung trotz besserer Hauptkennzahl nicht übernimmst?',
    },
  ],
  cards: [
    {
      id: 'A-005.1-card-01',
      front: 'Aus welchen drei Teilen besteht eine Hypothese?',
      back: 'Weil (eine Beobachtung oder ein Grund), glauben wir, dass (genau eine Änderung und ihre Wirkung), messbar an (einer Kennzahl). Fehlt ein Teil, kann der Test nichts entscheiden.',
    },
    {
      id: 'A-005.1-card-02',
      front: 'Warum nur eine Änderung pro Hypothese?',
      back: 'Ändern sich Bilder und Preis zugleich, zeigt der Test nur, dass sich etwas getan hat. Welche Änderung gewirkt hat, oder ob eine die andere ausgebremst hat, bleibt offen.',
    },
    {
      id: 'A-005.1-card-03',
      front: 'Was heißt, Ebene und Kennzahl müssen zusammenpassen?',
      back: 'Eine Änderung auf einer Seite misst du an dieser Seite, etwa an der Kaufrate der Besuche dort. Eine shopweite Kennzahl verdünnt den Effekt mit allen Besuchen, die die Seite nie sehen.',
    },
    {
      id: 'A-005.1-card-04',
      front: 'Was ist der Unterschied zwischen Haupt- und Schutzkennzahl?',
      back: 'Die Hauptkennzahl entscheidet, ob die Änderung wirkt. Die Schutzkennzahl darf nicht leiden, etwa Umsatz pro Besuch oder Retouren. Sie steht vor dem Start fest, nicht erst beim Auswerten.',
    },
    {
      id: 'A-005.1-card-05',
      front: 'Woran erkennst du eine zu vage Hypothese?',
      back: 'Sie nennt keine Seite, keine Richtung und keine Kennzahl, etwa „Bessere Bilder helfen dem Shop“. Kein Ergebnis könnte ihr widersprechen.',
    },
  ],
};
