// Modell für AI-001: Ein Shop lässt Kundenanfragen von einem Sprachmodell einsortieren und
// braucht dafür ein JSON-Objekt nach festem Schema. Das Modell ist nachgebaut und
// deterministisch: Jede Anfrage hat je Strategie eine feste Antwort, auch mit den typischen
// Fehlern (Text um das JSON, Codeblock, Komma am Ende, falscher Typ, fehlendes oder
// zusätzliches Feld, unbekannter Wert, Abbruch am Längenlimit). Es gibt keinen echten
// Modellaufruf; die Fehlerhäufigkeiten sind erfunden, die Prüfung dahinter nicht.

import { formatError, validate, type Schema, type SchemaError } from './jsonSchema';

export type Category = 'shipping' | 'return' | 'payment' | 'product';
export type Sentiment = 'positive' | 'neutral' | 'negative';

export interface Ticket {
  category: Category;
  sentiment: Sentiment;
  /** sechsstellige Bestellnummer als Text, null ohne Nummer */
  orderId: string | null;
  urgent: boolean;
}

export const TICKET_FIELDS = ['category', 'sentiment', 'orderId', 'urgent'] as const satisfies readonly (keyof Ticket)[];

export const CATEGORIES: readonly Category[] = ['shipping', 'return', 'payment', 'product'];
export const SENTIMENTS: readonly Sentiment[] = ['positive', 'neutral', 'negative'];

export const CATEGORY_LABEL: Record<Category, string> = {
  shipping: 'Lieferung',
  return: 'Rücksendung',
  payment: 'Zahlung',
  product: 'Produkt',
};
export const SENTIMENT_LABEL: Record<Sentiment, string> = { positive: 'positiv', neutral: 'neutral', negative: 'verärgert' };

export const TICKET_SCHEMA = {
  type: 'object',
  properties: {
    category: { type: 'string', enum: CATEGORIES },
    sentiment: { type: 'string', enum: SENTIMENTS },
    orderId: { type: ['string', 'null'], pattern: '^[0-9]{6}$' },
    urgent: { type: 'boolean' },
  },
  required: TICKET_FIELDS,
  additionalProperties: false,
} as const satisfies Schema;

/**
 * Was das Modell liefert. `ok` ist sauberes JSON, alles andere eine Abweichung davon.
 * `ownKeys…` und `germanValues` gibt es nur bei Freitext: Das Modell kennt das Schema nicht.
 */
export type Fault =
  | 'ok'
  | 'fence'
  | 'wrapped'
  | 'trailingComma'
  | 'wrongType'
  | 'missingField'
  | 'extraField'
  | 'badEnum'
  | 'truncated'
  | 'prose'
  | 'ownKeysWrapped'
  | 'ownKeys'
  | 'germanValues';

export const FAULT_LABEL: Record<Fault, string> = {
  ok: 'sauberes JSON',
  fence: 'JSON im Codeblock',
  wrapped: 'Text um das JSON',
  trailingComma: 'Komma nach dem letzten Feld',
  wrongType: 'falscher Typ',
  missingField: 'Feld fehlt',
  extraField: 'zusätzliches Feld',
  badEnum: 'Wert nicht erlaubt',
  truncated: 'Abbruch am Längenlimit',
  prose: 'nur Fließtext',
  ownKeysWrapped: 'eigene Feldnamen, mit Text',
  ownKeys: 'eigene Feldnamen',
  germanValues: 'eigene Werte',
};

export interface SupportMessage {
  /** 1 bis 20, so in der Demo angezeigt */
  id: number;
  text: string;
  /** die Einordnung, die ein Mensch vorab festgelegt hat (Testmenge) */
  expected: Ticket;
  /** erste Antwort bei Freitext */
  free: 'prose' | 'ownKeysWrapped';
  /** erste Antwort bei „Format im Prompt“ */
  format: Fault;
  /** wo das Modell inhaltlich danebenliegt, in jeder Strategie */
  slip?: Partial<Ticket>;
}

const t = (category: Category, sentiment: Sentiment, orderId: string | null, urgent: boolean): Ticket => ({
  category,
  sentiment,
  orderId,
  urgent,
});

export const MESSAGES: SupportMessage[] = [
  {
    id: 1,
    text: 'Mein Paket mit Bestellung 482913 ist seit einer Woche unterwegs. Wo bleibt es?',
    expected: t('shipping', 'negative', '482913', false),
    free: 'prose',
    format: 'ok',
  },
  {
    id: 2,
    text: 'Ich möchte die Schuhe aus Bestellung 551208 zurückschicken, sie passen leider nicht.',
    expected: t('return', 'neutral', '551208', false),
    free: 'ownKeysWrapped',
    format: 'fence',
  },
  {
    id: 3,
    text: 'Die Zahlung per Rechnung wurde abgelehnt. Ich brauche die Ware aber bis Freitag!',
    expected: t('payment', 'negative', null, true),
    free: 'prose',
    format: 'wrongType',
  },
  {
    id: 4,
    text: 'Ist der Rucksack Alpin wasserdicht?',
    expected: t('product', 'neutral', null, false),
    free: 'prose',
    format: 'ok',
  },
  {
    id: 5,
    text: 'Danke, die Lieferung kam einen Tag früher als angekündigt!',
    expected: t('shipping', 'positive', null, false),
    free: 'ownKeysWrapped',
    format: 'missingField',
  },
  {
    id: 6,
    text: 'Bestellung 700345: Mir wurde der Betrag doppelt abgebucht. Bitte sofort korrigieren.',
    expected: t('payment', 'negative', '700345', true),
    free: 'prose',
    format: 'wrapped',
  },
  {
    id: 7,
    text: 'Gibt es die Jacke Nordwind auch in Größe XL?',
    expected: t('product', 'neutral', null, false),
    free: 'prose',
    format: 'ok',
  },
  {
    id: 8,
    text: 'Wann kommt die Gutschrift für meine Rücksendung zu 613377? Das Paket ist seit zwei Wochen bei euch.',
    expected: t('return', 'negative', '613377', false),
    free: 'prose',
    format: 'trailingComma',
  },
  {
    id: 9,
    text: 'Der Pulli aus 529904 ist zu klein. Kann ich ihn gegen M tauschen?',
    expected: t('return', 'neutral', '529904', false),
    free: 'ownKeysWrapped',
    format: 'ok',
    // Umtausch läuft im Shop über die Rücksendung; das Modell liest eine Produktfrage.
    slip: { category: 'product' },
  },
  {
    id: 10,
    text: 'Kann ich meinen Geschenkgutschein auch für reduzierte Ware einlösen?',
    expected: t('payment', 'neutral', null, false),
    free: 'prose',
    // Keine Kategorie passt gut. Ohne Bindung erfindet das Modell „voucher“, mit Bindung
    // muss es eine der vier wählen und nimmt die falsche.
    format: 'badEnum',
    slip: { category: 'product' },
  },
  {
    id: 11,
    text: 'Super Beratung am Telefon, die Kaffeemühle läuft perfekt.',
    expected: t('product', 'positive', null, false),
    free: 'prose',
    format: 'fence',
  },
  {
    id: 12,
    text: 'Das Paket 488120 gilt laut Sendungsverfolgung als zugestellt, ist aber nicht da. Heute ist der Geburtstag!',
    expected: t('shipping', 'negative', '488120', true),
    free: 'ownKeysWrapped',
    format: 'extraField',
  },
  {
    id: 13,
    text: 'Lässt sich die Lieferadresse für Bestellung 630018 noch ändern?',
    expected: t('shipping', 'neutral', '630018', false),
    free: 'prose',
    format: 'ok',
  },
  {
    id: 14,
    text: 'Ich habe PayPal gewählt, aber keine Bestätigung bekommen. Ist die Bestellung durch?',
    expected: t('payment', 'neutral', null, false),
    free: 'prose',
    format: 'wrapped',
  },
  {
    id: 15,
    text: 'Die Lampe aus 574431 kam mit gebrochenem Schirm an. Ich will mein Geld zurück.',
    expected: t('return', 'negative', '574431', false),
    free: 'prose',
    format: 'ok',
  },
  {
    id: 16,
    text: 'Wie lange hält der Akku der Kopfhörer Klang Pro?',
    expected: t('product', 'neutral', null, false),
    free: 'ownKeysWrapped',
    format: 'ok',
  },
  {
    id: 17,
    text: 'Bitte schickt mir den Rücksendeschein für 590062, ich finde ihn nicht im Kundenkonto.',
    expected: t('return', 'neutral', '590062', false),
    free: 'prose',
    format: 'fence',
  },
  {
    id: 18,
    text: 'Die Lieferung ist für heute angekündigt, aber ich bin erst am Abend zu Hause. Geht das später?',
    expected: t('shipping', 'neutral', null, true),
    free: 'prose',
    format: 'ok',
  },
  {
    id: 19,
    text: 'Mir wurde Ratenzahlung angeboten, jetzt steht im Konto Vorkasse. Was stimmt?',
    expected: t('payment', 'neutral', null, false),
    free: 'ownKeysWrapped',
    format: 'ok',
  },
  {
    id: 20,
    text: 'Ich warte seit Tagen auf eine Antwort zu meiner Reklamation 455790. Langsam reicht es mir wirklich, das ist schon die dritte Nachricht!',
    expected: t('return', 'negative', '455790', true),
    free: 'prose',
    format: 'truncated',
  },
];

export type Strategy = 'free' | 'format' | 'schema';

export const STRATEGIES: { id: Strategy; label: string }[] = [
  { id: 'free', label: 'Freitext' },
  { id: 'format', label: 'Format im Prompt' },
  { id: 'schema', label: 'Schema erzwungen' },
];

/** Die Anweisung vor jeder Anfrage. Bei „Schema erzwungen“ geht TICKET_SCHEMA als eigener Parameter mit. */
export const INSTRUCTIONS: Record<Strategy, string> = {
  free: 'Ordne diese Kundenanfrage ein: Worum geht es, wie ist die Stimmung, gibt es eine Bestellnummer, und eilt es?',
  format:
    'Ordne diese Kundenanfrage ein. Antworte nur mit einem JSON-Objekt mit den Feldern category (shipping, return, payment oder product), ' +
    'sentiment (positive, neutral oder negative), orderId (sechsstellige Nummer als Text oder null) und urgent (true oder false).',
  schema: 'Ordne diese Kundenanfrage ein. Die Antwort ist an das Schema gebunden.',
};

/** Höchstens so viele Aufrufe je Anfrage, wenn nachgefragt wird. */
export const MAX_ATTEMPTS = 2;

// Längenlimit der Antwort in Zeichen; nur die ausschweifende Antwort bei Anfrage 20 reißt es.
export const OUTPUT_LIMIT = 160;

const REASON =
  'Die Kundin wartet seit mehreren Tagen auf eine Antwort zu ihrer Reklamation, schreibt bereits zum dritten Mal und ist deutlich verärgert, daher dringend.';

const json = (value: unknown) => JSON.stringify(value, null, 2);

/** Was das Modell inhaltlich meint: die Erwartung, an den Stellen von `slip` daneben. */
export function modelAnswer(message: SupportMessage): Ticket {
  return { ...message.expected, ...message.slip };
}

function prose(a: Ticket): string {
  const order = a.orderId ? `Es geht um Bestellung ${a.orderId}.` : 'Eine Bestellnummer nennt die Nachricht nicht.';
  const mood = `Die Stimmung wirkt ${SENTIMENT_LABEL[a.sentiment]}${a.urgent ? ', und es eilt.' : '.'}`;
  return `Das ist eine Anfrage zum Thema ${CATEGORY_LABEL[a.category]}. ${order} ${mood}`;
}

const ownKeys = (a: Ticket) => ({
  Kategorie: CATEGORY_LABEL[a.category],
  Stimmung: SENTIMENT_LABEL[a.sentiment],
  Bestellnummer: a.orderId ?? 'keine',
  dringend: a.urgent ? 'ja' : 'nein',
});

/** Der Rohtext, den das Modell bei dieser Abweichung zurückgibt. */
export function render(message: SupportMessage, fault: Fault): string {
  const a = modelAnswer(message);
  switch (fault) {
    case 'ok':
      return json(a);
    case 'fence':
      return `\`\`\`json\n${json(a)}\n\`\`\``;
    case 'wrapped':
      return `Gerne, hier ist die Einordnung:\n${json(a)}\nSag Bescheid, wenn du noch etwas brauchst.`;
    case 'trailingComma':
      return json(a).replace(/\n}$/, ',\n}');
    case 'wrongType':
      return json({ ...a, urgent: a.urgent ? 'ja' : 'nein' });
    case 'missingField': {
      const { orderId: _dropped, ...rest } = a;
      return json(rest);
    }
    case 'extraField':
      return json({ ...a, note: 'Bitte schnell antworten.' });
    case 'badEnum':
      return json({ ...a, category: 'voucher' });
    case 'truncated':
      return json({ ...a, reason: REASON }).slice(0, OUTPUT_LIMIT);
    case 'prose':
      return prose(a);
    case 'ownKeysWrapped':
      return `Hier meine Einschätzung:\n${json(ownKeys(a))}`;
    case 'ownKeys':
      return json(ownKeys(a));
    case 'germanValues':
      return json({ ...a, category: CATEGORY_LABEL[a.category], sentiment: SENTIMENT_LABEL[a.sentiment] });
  }
}

export type RepairStep = 'fence' | 'trim' | 'comma';

export const REPAIR_LABEL: Record<RepairStep, string> = {
  fence: 'Codeblock entfernt',
  trim: 'Text vor und nach dem Objekt abgeschnitten',
  comma: 'Komma vor schließender Klammer entfernt',
};

/**
 * Lokale Reparatur ohne neuen Modellaufruf: nur Syntax, nie Inhalt. Codeblock auspacken,
 * vom ersten `{` bis zum letzten `}` schneiden, Komma vor `}` oder `]` streichen.
 * Bewusst einfach: Das Komma-Muster würde auch in einem Text wie ",}" greifen.
 * Ein abgebrochenes Objekt wird nicht zugeklammert, denn was fehlt, weiß niemand.
 */
export function repair(raw: string): { text: string; steps: RepairStep[] } {
  const steps: RepairStep[] = [];
  let text = raw;
  const fence = /```(?:json)?\s*([\s\S]*?)\s*```/.exec(text);
  if (fence) {
    text = fence[1] ?? '';
    steps.push('fence');
  }
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start >= 0 && end > start) {
    const cut = text.slice(start, end + 1);
    if (cut !== text) steps.push('trim');
    text = cut;
  }
  const noComma = text.replace(/,(\s*[}\]])/g, '$1');
  if (noComma !== text) {
    steps.push('comma');
    text = noComma;
  }
  return { text, steps };
}

export type ParseResult = { ok: true; value: unknown } | { ok: false; error: string };

/** JSON.parse mit der Meldung der JavaScript-Umgebung statt einer Ausnahme. */
export function parse(text: string): ParseResult {
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export interface Attempt {
  /** 1 oder 2 */
  number: number;
  fault: Fault;
  /** Nachfrage mit der Fehlermeldung; beim ersten Versuch null */
  feedback: string | null;
  raw: string;
  /** null, wenn die Reparatur aus ist */
  repair: { text: string; steps: RepairStep[] } | null;
  parsed: ParseResult;
  /** Verstöße gegen das Schema; leer, wenn schon JSON.parse scheiterte */
  errors: SchemaError[];
  /** wo der Versuch scheiterte, null bei Erfolg */
  failedAt: 'parse' | 'schema' | null;
}

export interface RunOptions {
  repair: boolean;
  retry: boolean;
}

export interface MessageRun {
  message: SupportMessage;
  strategy: Strategy;
  attempts: Attempt[];
  /** gültig nach dem letzten Versuch */
  valid: boolean;
  value: Ticket | null;
  /** Felder, die von der Erwartung abweichen; leer, wenn ungültig */
  wrongFields: (keyof Ticket)[];
  /** gültig und in allen vier Feldern wie erwartet */
  correct: boolean;
}

/** Welche Abweichung das Modell in Versuch `number` liefert. */
export function faultFor(message: SupportMessage, strategy: Strategy, number: number, previous?: Attempt): Fault {
  if (strategy === 'schema') return 'ok';
  if (number === 1) return strategy === 'free' ? message.free : message.format;
  if (strategy === 'free') {
    // Die Nachfrage nennt Fehler, aber kein Format: Nach „kein JSON“ kommt JSON mit eigenen Feldnamen,
    // nach „Pflichtfeld fehlt“ die richtigen Namen mit eigenen Werten.
    return previous?.failedAt === 'schema' ? 'germanValues' : 'ownKeys';
  }
  // Nachgefragt gibt das Modell sauberes JSON, außer wo keine erlaubte Kategorie passt.
  return message.format === 'badEnum' ? 'badEnum' : 'ok';
}

/** Die Nachfrage nach einem gescheiterten Versuch. */
export function feedbackFor(attempt: Attempt): string {
  if (!attempt.parsed.ok) {
    return `Deine Antwort war kein gültiges JSON (${attempt.parsed.error}). Antworte nur mit dem JSON-Objekt, ohne Text davor oder danach.`;
  }
  const lines = attempt.errors.map((e) => `- ${formatError(e)}`);
  return `Deine Antwort passt nicht zum Schema:\n${lines.join('\n')}\nAntworte nur mit dem korrigierten JSON-Objekt.`;
}

function runAttempt(message: SupportMessage, strategy: Strategy, number: number, options: RunOptions, previous?: Attempt): Attempt {
  const fault = faultFor(message, strategy, number, previous);
  const raw = render(message, fault);
  const repaired = options.repair ? repair(raw) : null;
  const parsed = parse(repaired ? repaired.text : raw);
  const errors = parsed.ok ? validate(parsed.value, TICKET_SCHEMA) : [];
  const failedAt = !parsed.ok ? 'parse' : errors.length > 0 ? 'schema' : null;
  return { number, fault, feedback: previous ? feedbackFor(previous) : null, raw, repair: repaired, parsed, errors, failedAt };
}

/** Eine Anfrage durch die ganze Kette: Antwort, Reparatur, JSON.parse, Schema, bei Bedarf Nachfrage, dann Inhalt. */
export function runMessage(message: SupportMessage, strategy: Strategy, options: RunOptions): MessageRun {
  const attempts = [runAttempt(message, strategy, 1, options)];
  while (options.retry && attempts.length < MAX_ATTEMPTS && attempts[attempts.length - 1]!.failedAt !== null) {
    const previous = attempts[attempts.length - 1]!;
    attempts.push(runAttempt(message, strategy, attempts.length + 1, options, previous));
  }
  const last = attempts[attempts.length - 1]!;
  const valid = last.failedAt === null;
  const value = valid && last.parsed.ok ? (last.parsed.value as Ticket) : null;
  const wrongFields = value ? TICKET_FIELDS.filter((f) => value[f] !== message.expected[f]) : [];
  return { message, strategy, attempts, valid, value, wrongFields, correct: value !== null && wrongFields.length === 0 };
}

export interface Evaluation {
  total: number;
  /** gültig schon beim ersten Versuch (vor einer Nachfrage, nach einer eingeschalteten Reparatur) */
  firstTry: number;
  valid: number;
  correct: number;
  /** Modellaufrufe insgesamt */
  calls: number;
}

/** Alle Anfragen einer Strategie: wie viele gültig, wie viele richtig, wie viele Aufrufe. */
export function evaluate(strategy: Strategy, options: RunOptions, messages: SupportMessage[] = MESSAGES): Evaluation {
  const runs = messages.map((m) => runMessage(m, strategy, options));
  return {
    total: runs.length,
    firstTry: runs.filter((r) => r.attempts[0]!.failedAt === null).length,
    valid: runs.filter((r) => r.valid).length,
    correct: runs.filter((r) => r.correct).length,
    calls: runs.reduce((sum, r) => sum + r.attempts.length, 0),
  };
}

/** Anteil, der nach `attempts` unabhängigen Versuchen mit je `validShare` Erfolg noch ungültig ist. */
export function stillInvalidShare(validShare: number, attempts: number): number {
  return (1 - validShare) ** attempts;
}
