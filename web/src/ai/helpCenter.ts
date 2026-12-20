// Hilfe-Center des erfundenen Shops „Nordlicht Sport“ für AI-002. Alle Angaben sind erfunden:
// Fristen, Preise und Regeln gelten für keinen echten Shop. Rücksendung (H03) und Umtausch (H04)
// teilen sich absichtlich viele Wörter, damit falsche Treffer vorkommen.

export interface HelpArticle {
  id: string;
  title: string;
  sentences: string[];
}

export const SHOP_NAME = 'Nordlicht Sport';

export const HELP_ARTICLES: HelpArticle[] = [
  {
    id: 'H01',
    title: 'Lieferzeiten',
    sentences: [
      'Wir verschicken jede Bestellung innerhalb von einem Werktag nach Zahlungseingang.',
      'Die Lieferung dauert danach zwei bis drei Werktage.',
      'Nach dem Versand bekommst du eine E-Mail mit der Sendungsnummer.',
      'Mit ihr verfolgst du dein Paket jederzeit in der Sendungsverfolgung.',
      'Ist ein Paket nach sieben Werktagen nicht angekommen, melde dich beim Kundenservice, wir forschen dann beim Paketdienst nach.',
    ],
  },
  {
    id: 'H02',
    title: 'Versandkosten',
    sentences: [
      'Der Versand kostet 4,95 Euro je Bestellung.',
      'Ab einem Bestellwert von 50 Euro verschicken wir kostenlos.',
      'Sperrige Artikel wie Zelte oder Fahrräder kosten einmalig 19,90 Euro Versand.',
      'Eine Expresslieferung am nächsten Werktag ist für 9,95 Euro möglich.',
    ],
  },
  {
    id: 'H03',
    title: 'Rücksendung',
    sentences: [
      'Du kannst jeden Artikel innerhalb von 30 Tagen nach Erhalt an uns zurücksenden.',
      'Den Rücksendeschein druckst du im Kundenkonto bei der Bestellung aus.',
      'Klebe ihn auf das Paket und gib es in einer Filiale der Post ab.',
      'Die Rücksendung ist für dich kostenlos.',
      'Getragene oder benutzte Ware nehmen wir nicht zurück.',
    ],
  },
  {
    id: 'H04',
    title: 'Umtausch',
    sentences: [
      'Passen Größe oder Farbe nicht, kannst du den Artikel umtauschen.',
      'Wähle dazu im Kundenkonto bei der Bestellung die neue Größe und drucke den Rücksendeschein aus.',
      'Schick den Artikel mit dem Rücksendeschein im Paket zurück.',
      'Den Ersatz verschicken wir, sobald dein Paket bei uns angekommen ist.',
      'Der Umtausch ist innerhalb von 30 Tagen nach Erhalt möglich und kostenlos.',
    ],
  },
  {
    id: 'H05',
    title: 'Erstattungsdauer',
    sentences: [
      'Ist deine Rücksendung bei uns angekommen, prüfen wir sie innerhalb von drei Werktagen.',
      'Danach veranlassen wir die Erstattung über die Zahlungsart, mit der du bezahlt hast.',
      'Bei Kreditkarte und Lastschrift ist der Betrag nach drei bis fünf Werktagen auf deinem Konto.',
      'Hast du auf Rechnung gekauft, schreiben wir dir den Betrag auf der Rechnung gut.',
      'Über jede Erstattung informieren wir dich per E-Mail.',
    ],
  },
  {
    id: 'H06',
    title: 'Zahlungsarten',
    sentences: [
      'Du kannst per Kreditkarte, Lastschrift, auf Rechnung oder per Vorkasse bezahlen.',
      'Die Zahlungsart wählst du im letzten Schritt der Bestellung.',
      'Bei Vorkasse verschicken wir, sobald deine Überweisung bei uns eingegangen ist.',
      'Ratenzahlung bieten wir derzeit nicht an.',
    ],
  },
  {
    id: 'H07',
    title: 'Rechnungskauf',
    sentences: [
      'Beim Kauf auf Rechnung zahlst du erst, wenn die Ware bei dir ist.',
      'Die Rechnung liegt dem Paket bei und ist innerhalb von 14 Tagen fällig.',
      'Wird der Kauf auf Rechnung abgelehnt, liegt das an einer automatischen Prüfung, die wir nicht beeinflussen können.',
      'Wähle dann bitte eine andere Zahlungsart.',
    ],
  },
  {
    id: 'H08',
    title: 'Gutscheine',
    sentences: [
      'Einen Gutschein löst du im Warenkorb im Feld Gutscheincode ein.',
      'Geschenkgutscheine gelten drei Jahre, auch für reduzierte Ware.',
      'Aktionsgutscheine gelten nicht für bereits reduzierte Artikel.',
      'Je Bestellung kannst du einen Aktionsgutschein einlösen.',
    ],
  },
  {
    id: 'H09',
    title: 'Größenberatung Laufschuh',
    sentences: [
      'Unsere Laufschuhe fallen normal aus, nimm also deine übliche Schuhgröße.',
      'Läufst du lange Strecken, wähle eine halbe Größe mehr, weil der Fuß dabei etwas anschwillt.',
      'Miss deinen Fuß am Abend und gib die Länge im Größenrechner auf der Produktseite ein.',
      'Bei breiten Füßen helfen Modelle mit dem Zusatz Weit.',
    ],
  },
  {
    id: 'H10',
    title: 'Pflege Funktionskleidung',
    sentences: [
      'Wasche Funktionskleidung bei höchstens 30 Grad und ohne Weichspüler.',
      'Weichspüler verklebt die Poren der Membran, die Jacke atmet dann schlechter.',
      'Trockne Jacken mit Membran kurz im Trockner, die Wärme frischt die Imprägnierung auf.',
      'Perlt Wasser nicht mehr ab, hilft ein Imprägnierspray.',
    ],
  },
  {
    id: 'H11',
    title: 'Garantie',
    sentences: [
      'Auf alle Artikel gilt die gesetzliche Gewährleistung von zwei Jahren.',
      'Ist etwas kaputt angekommen, schick uns innerhalb von 14 Tagen ein Foto über das Kontaktformular.',
      'Wir schicken dann Ersatz oder erstatten den Kaufpreis.',
      'Viele Hersteller geben zusätzlich eine eigene Garantie, die Dauer steht auf der Produktseite.',
    ],
  },
  {
    id: 'H12',
    title: 'Kundenkonto',
    sentences: [
      'Im Kundenkonto siehst du alle Bestellungen und ihren Stand.',
      'Dort änderst du auch Adresse, Passwort und Newsletter.',
      'Die Lieferadresse einer Bestellung lässt sich ändern, solange sie noch nicht verschickt ist.',
      'Hast du dein Passwort vergessen, setze es über den Link auf der Anmeldeseite zurück.',
    ],
  },
];

/** Eine Stelle, die eine Antwort braucht: Artikel und Satz (ab 0 gezählt). */
export interface Evidence {
  article: string;
  sentence: number;
  /** was das „Modell“ aus dieser Stelle sagt */
  says: string;
  /** was es ohne Quellenpflicht erfindet, wenn die Stelle fehlt */
  invented: string;
}

export interface RagQuery {
  id: string;
  text: string;
  /** Artikel-IDs der nötigen Stellen; leer, wenn kein Artikel die Frage beantwortet */
  needs: string[];
  evidence: Evidence[];
  /** nur ohne Artikel: die erfundene Antwort ohne Quellenpflicht */
  invented?: string;
  /** Nummer der Anfrage in AI-001, wenn sie von dort stammt */
  fromAi001?: number;
}

const q = (id: string, text: string, evidence: Evidence[], extra: Partial<RagQuery> = {}): RagQuery => ({
  id,
  text,
  needs: evidence.map((e) => e.article),
  evidence,
  ...extra,
});

export const RAG_QUERIES: RagQuery[] = [
  q(
    'F01',
    'Mein Paket mit Bestellung 482913 ist seit einer Woche unterwegs. Wo bleibt es?',
    [
      {
        article: 'H01',
        sentence: 4,
        says: 'Nach sieben Werktagen ohne Paket meldest du dich beim Kundenservice, der beim Paketdienst nachforscht.',
        invented: 'Pakete brauchen bis zu drei Wochen, du musst nichts tun.',
      },
    ],
    { fromAi001: 1 },
  ),
  q(
    'F02',
    'Ich möchte die Schuhe aus Bestellung 551208 zurückschicken, sie passen leider nicht.',
    [
      {
        article: 'H03',
        sentence: 0,
        says: 'Du kannst jeden Artikel innerhalb von 30 Tagen nach Erhalt zurücksenden.',
        invented: 'Schuhe kannst du innerhalb von 14 Tagen zurückschicken, das Porto zahlst du selbst.',
      },
    ],
    { fromAi001: 2 },
  ),
  q(
    'F03',
    'Wann kommt die Gutschrift für meine Rücksendung zu 613377?',
    [
      {
        article: 'H05',
        sentence: 0,
        says: 'Nach dem Eingang prüfen wir die Rücksendung innerhalb von drei Werktagen, danach folgt die Erstattung.',
        invented: 'Die Gutschrift kommt automatisch nach 24 Stunden.',
      },
    ],
    { fromAi001: 8 },
  ),
  q('F04', 'Wann bekomme ich mein Geld zurück?', [
    {
      article: 'H05',
      sentence: 2,
      says: 'Bei Kreditkarte und Lastschrift ist der Betrag nach drei bis fünf Werktagen auf deinem Konto.',
      invented: 'Das Geld ist sofort nach dem Absenden der Rücksendung wieder auf deinem Konto.',
    },
  ]),
  q('F05', 'Was kostet der Versand, und wie lange dauert die Lieferung?', [
    {
      article: 'H02',
      sentence: 0,
      says: 'Der Versand kostet 4,95 Euro je Bestellung.',
      invented: 'Der Versand ist immer kostenlos.',
    },
    {
      article: 'H01',
      sentence: 1,
      says: 'Die Lieferung dauert zwei bis drei Werktage.',
      invented: 'Die Lieferung dauert in der Regel eine Woche.',
    },
  ]),
  q('F06', 'Kann ich meine Bestellung in einem Laden abholen?', [], {
    invented: 'Ja, du kannst jede Bestellung kostenlos in einer unserer Filialen abholen.',
  }),
  q(
    'F07',
    'Kann ich meinen Geschenkgutschein auch für reduzierte Ware einlösen?',
    [
      {
        article: 'H08',
        sentence: 1,
        says: 'Geschenkgutscheine gelten drei Jahre, auch für reduzierte Ware.',
        invented: 'Gutscheine gelten nicht für reduzierte Ware.',
      },
    ],
    { fromAi001: 10 },
  ),
  q(
    'F08',
    'Lässt sich die Lieferadresse für Bestellung 630018 noch ändern?',
    [
      {
        article: 'H12',
        sentence: 2,
        says: 'Die Lieferadresse lässt sich ändern, solange die Bestellung noch nicht verschickt ist.',
        invented: 'Die Lieferadresse lässt sich nach der Bestellung nicht mehr ändern.',
      },
    ],
    { fromAi001: 13 },
  ),
  q('F09', 'Welche Größe soll ich bei Laufschuhen nehmen?', [
    {
      article: 'H09',
      sentence: 0,
      says: 'Die Laufschuhe fallen normal aus, du nimmst deine übliche Schuhgröße.',
      invented: 'Laufschuhe fallen klein aus, nimm eine ganze Größe mehr.',
    },
  ]),
  q('F10', 'Darf meine Regenjacke mit Weichspüler in die Wäsche?', [
    {
      article: 'H10',
      sentence: 0,
      says: 'Funktionskleidung wäschst du bei höchstens 30 Grad und ohne Weichspüler.',
      invented: 'Weichspüler ist kein Problem, er macht die Jacke sogar weicher.',
    },
  ]),
];

/**
 * Handgepflegte Synonyme, schon in Grundform: Kommen alle Wörter aus `when` in der Anfrage vor,
 * kommen die aus `add` dazu. Eine grobe Vereinfachung dessen, was Embeddings leisten.
 */
export interface SynonymRule {
  when: string[];
  add: string[];
}

export const SYNONYMS: SynonymRule[] = [
  { when: ['zurückschick'], add: ['zurücksend', 'rücksendung'] },
  { when: ['geld', 'zurück'], add: ['erstattung', 'betrag'] },
  { when: ['gutschrift'], add: ['erstattung'] },
  { when: ['lad'], add: ['filial'] },
  { when: ['regenjack'], add: ['jack', 'funktionskleidung'] },
  { when: ['wäsch'], add: ['wasch'] },
  { when: ['unterweg'], add: ['sendungsverfolgung'] },
];
