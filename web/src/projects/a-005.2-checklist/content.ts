import type { ContentMeta } from '@hub/shared';

// Die Texte hier nennen keine Zahlen außer im Namen GA4; content.test.ts prüft das.
// Karten und Reflexion zeigen reinen Text: keine Backticks.

export const meta: ContentMeta = {
  id: 'A-005.2',
  slug: 'checklist',
  title: 'Checkliste vor dem Start',
  track: 'experimentation',
  kind: 'unit',
  question: 'Was muss stehen, bevor ein Test live geht?',
  buildsOn: [],
  leadsTo: [],
  attachedTo: 'A-005',
  intro: {
    text:
      'Die meisten kaputten Tests sind schon vor dem Start kaputt: ohne klare Hypothese, mit zu wenig Besuchen geplant, mit einem Ereignis, das doppelt zählt. ' +
      'Diese Liste sammelt, was vorher stehen muss, in vier Gruppen. Zu jedem Punkt steht, woher du die Angabe bekommst und wo im Hub du es lernst.',
  },
  quiz: [],
  reflection: [
    {
      id: 'A-005.2-refl-01',
      prompt: 'Welcher Punkt der Liste wird in deinem Team am häufigsten übersprungen? Was wäre der kleinste Schritt, ihn fest einzuplanen?',
    },
  ],
  cards: [
    {
      id: 'A-005.2-card-01',
      front: 'In welche vier Gruppen teilt sich die Checkliste vor dem Start?',
      back: 'Frage und Hypothese, Zahlen, Technik und Auswertung. Jede Gruppe muss vor dem Start stehen, nicht erst beim Auswerten.',
    },
    {
      id: 'A-005.2-card-02',
      front: 'Woher bekommst du die Basisrate für die Planung?',
      back: 'Aus GA4 oder dem Shop-Backend, über einige vergangene Wochen und nur für die Seite, die du änderst. Die Rate des ganzen Shops passt meist nicht.',
    },
    {
      id: 'A-005.2-card-03',
      front: 'Wie prüfst du vor dem Start, ob das Kaufereignis richtig ankommt?',
      back: 'Mit einem Testkauf in beiden Varianten: Das Ereignis muss genau einmal ankommen, mit der richtigen Variante, im Testwerkzeug und in GA4.',
    },
    {
      id: 'A-005.2-card-04',
      front: 'Warum werden Segmente vor dem Start benannt?',
      back: 'Wer nach dem Test so lange Segmente durchsucht, bis eines einen Effekt zeigt, findet fast immer etwas. Nur vorher benannte Segmente zählen als Ergebnis.',
    },
  ],
};
