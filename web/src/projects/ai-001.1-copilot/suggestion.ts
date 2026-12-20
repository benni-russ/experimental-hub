import { formatError, validate } from '../../ai/jsonSchema';
import { TICKET_SCHEMA } from '../../ai/structuredOutput';

// Ein Prüfer, wie ihn ein Coding-Assistent auf „Schreib mir eine Funktion, die prüft, ob ein Ticket
// gültig ist“ vorschlagen könnte: kurz, lesbar, läuft für das Beispiel aus der Frage. Er ist bewusst
// erfunden und nicht die Ausgabe eines bestimmten Werkzeugs. Der Text wird angezeigt, die Funktion
// darunter ist derselbe Code; content.test.ts prüft, dass beide gleich rechnen.

export const SUGGESTION_CODE = `function isValidTicket(ticket) {
  return (
    typeof ticket === 'object' &&
    typeof ticket.category === 'string' &&
    ['positive', 'neutral', 'negative'].includes(ticket.sentiment) &&
    (ticket.orderId === null || ticket.orderId.length === 6) &&
    ticket.urgent !== undefined
  );
}
`;

// `any`, weil der Vorschlag ungeprüft auf jedes Feld zugreift, wie sein JavaScript-Vorbild.
export function isValidTicket(ticket: any): boolean {
  return (
    typeof ticket === 'object' &&
    typeof ticket.category === 'string' &&
    ['positive', 'neutral', 'negative'].includes(ticket.sentiment) &&
    (ticket.orderId === null || ticket.orderId.length === 6) &&
    ticket.urgent !== undefined
  );
}

const VALID = { category: 'shipping', sentiment: 'negative', orderId: '482913', urgent: false };

/** Eingaben, an denen sich Vorschlag und Schemaprüfung unterscheiden lassen. */
export const CASES: { label: string; value: unknown }[] = [
  { label: 'Gültiges Ticket', value: VALID },
  { label: 'urgent als Text "ja"', value: { ...VALID, urgent: 'ja' } },
  { label: 'Kategorie "voucher"', value: { ...VALID, category: 'voucher' } },
  { label: 'Zusätzliches Feld note', value: { ...VALID, note: 'Bitte schnell antworten.' } },
  { label: 'orderId "abcdef"', value: { ...VALID, orderId: 'abcdef' } },
  { label: 'orderId fehlt', value: { category: 'shipping', sentiment: 'negative', urgent: false } },
  { label: 'null statt Objekt', value: null },
];

export type Verdict = { kind: 'valid' } | { kind: 'invalid'; reason?: string } | { kind: 'throws'; reason: string };

export const VERDICT_WORD: Record<Verdict['kind'], string> = { valid: 'gültig', invalid: 'ungültig', throws: 'wirft einen Fehler' };

/** Was der Vorschlag zu einer Eingabe sagt, auch wenn er dabei abstürzt. */
export function suggestionVerdict(value: unknown): Verdict {
  try {
    return isValidTicket(value) ? { kind: 'valid' } : { kind: 'invalid' };
  } catch (err) {
    return { kind: 'throws', reason: err instanceof Error ? err.name : String(err) };
  }
}

/** Was der Schemaprüfer aus AI-001 sagt, mit der ersten Meldung. */
export function schemaVerdict(value: unknown): Verdict {
  const errors = validate(value, TICKET_SCHEMA);
  return errors.length === 0 ? { kind: 'valid' } : { kind: 'invalid', reason: formatError(errors[0]!) };
}
