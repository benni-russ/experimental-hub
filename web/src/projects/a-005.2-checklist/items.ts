// Die Liste vor dem Start in vier Gruppen. Jeder Punkt sagt, woher man die Angabe bekommt, und
// verweist auf das Projekt, in dem man es lernt. content.test.ts prüft, dass jede ID registriert ist.

export interface ChecklistItem {
  id: string;
  text: string;
  /** Woher bekomme ich das? */
  source: string;
  /** Projekt oder Einheit, die den Punkt erklärt */
  ref: string;
  refLabel: string;
}

export interface ChecklistGroup {
  id: string;
  title: string;
  items: ChecklistItem[];
}

export const CHECKLIST: ChecklistGroup[] = [
  {
    id: 'question',
    title: 'Frage und Hypothese',
    items: [
      {
        id: 'hypothesis',
        text: 'Die Hypothese steht als Weil, glauben wir, messbar an.',
        source: 'Aus deiner Beobachtung, etwa Sitzungsaufnahmen oder Rückmeldungen aus dem Kundenservice.',
        ref: 'A-005.1',
        refLabel: 'Hypothesen bilden',
      },
      {
        id: 'one-change',
        text: 'Der Test ändert genau eine Sache.',
        source: 'Aus dem Entwurf der Variante: Alles, was sich außer der einen Änderung unterscheidet, fliegt raus.',
        ref: 'A-005.1',
        refLabel: 'Hypothesen bilden',
      },
      {
        id: 'metrics',
        text: 'Haupt- und Schutzkennzahl sind festgelegt.',
        source: 'Aus der Hypothese; die Schutzkennzahl aus der Frage, was auf keinen Fall leiden darf.',
        ref: 'D-003.1',
        refLabel: 'UX-Beobachtung als Hypothese',
      },
      {
        id: 'priority',
        text: 'Die Idee ist gegen andere Ideen abgewogen.',
        source: 'Aus einer Priorisierung mit dem Team, etwa nach Potenzial, Wichtigkeit und Aufwand.',
        ref: 'A-001.1',
        refLabel: 'Priorisierung mit PIE',
      },
    ],
  },
  {
    id: 'numbers',
    title: 'Zahlen',
    items: [
      {
        id: 'baseline',
        text: 'Die Basisrate der Hauptkennzahl ist bekannt.',
        source: 'Aus GA4 oder dem Shop-Backend, über einige vergangene Wochen und nur für die Seite, die du änderst.',
        ref: 'B-004',
        refLabel: 'GA4 Event Builder',
      },
      {
        id: 'mde',
        text: 'Der kleinste Effekt, der sich lohnt, ist festgelegt.',
        source: 'Aus der Frage, ab welcher Verbesserung sich der Umbau rechnet; nicht aus dem Wunsch nach kurzer Laufzeit.',
        ref: 'A-001',
        refLabel: 'Kleinster erkennbarer Unterschied (MDE)',
      },
      {
        id: 'runtime',
        text: 'Stichprobe und Laufzeit sind berechnet, in ganzen Wochen.',
        source: 'Aus Basisrate, MDE und den Besuchen pro Tag auf der Seite, etwa mit dem Planer in A-005.',
        ref: 'A-005',
        refLabel: 'Ein eigener Test von A bis Z',
      },
      {
        id: 'stop-rule',
        text: 'Ende und Abbruchregel stehen vor dem Start fest.',
        source: 'Aus der Planung: Der Test läuft bis zur berechneten Laufzeit, Zwischenstände entscheiden nichts.',
        ref: 'A-002.1',
        refLabel: 'Zufall & Varianz',
      },
    ],
  },
  {
    id: 'tech',
    title: 'Technik',
    items: [
      {
        id: 'events',
        text: 'Das Kaufereignis kommt einmal pro Kauf an, mit Variante.',
        source: 'Aus einem Testkauf in beiden Varianten, nachgesehen in der Echtzeitansicht von GA4 und im Testwerkzeug.',
        ref: 'B-004.2',
        refLabel: 'Datenqualität',
      },
      {
        id: 'consent',
        text: 'Die Zuteilung achtet auf die Einwilligung.',
        source: 'Aus einem Besuch ohne Zustimmung im Cookie-Banner: Er darf nicht fest in einer Variante landen.',
        ref: 'A-003',
        refLabel: 'Sample Ratio Mismatch',
      },
      {
        id: 'flicker',
        text: 'Variante B flackert nicht.',
        source: 'Aus einem Besuch mit gedrosselter Verbindung in den Entwicklerwerkzeugen des Browsers.',
        ref: 'D-002',
        refLabel: 'Core Web Vitals Playground',
      },
    ],
  },
  {
    id: 'analysis',
    title: 'Auswertung',
    items: [
      {
        id: 'srm',
        text: 'Die Prüfung der Aufteilung ist eingeplant.',
        source: 'Aus den Besucherzahlen je Variante im Testwerkzeug, verglichen mit der geplanten Aufteilung.',
        ref: 'A-003',
        refLabel: 'Sample Ratio Mismatch',
      },
      {
        id: 'reconcile',
        text: 'Der Abgleich mit dem Shop ist vorbereitet.',
        source: 'Aus den Bestellungen im Shop-Backend für denselben Zeitraum, je Variante, wenn der Shop sie speichert.',
        ref: 'A-005',
        refLabel: 'Ein eigener Test von A bis Z',
      },
      {
        id: 'segments',
        text: 'Segmente für die Auswertung sind vorher benannt.',
        source: 'Aus der Hypothese: Nur Segmente, die du vor dem Start aufschreibst, zählen als Ergebnis, alles andere ist eine neue Idee.',
        ref: 'A-004',
        refLabel: 'Simpson-Paradox',
      },
    ],
  },
];

export const ALL_ITEMS = CHECKLIST.flatMap((g) => g.items);

/** „7 von 14 erledigt“ */
export function progressText(done: number, total: number): string {
  return `${done} von ${total} erledigt`;
}
