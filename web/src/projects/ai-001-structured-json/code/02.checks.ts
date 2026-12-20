import { CheckFailure, formatValue } from '../../../codeTask/assert';
import type { Check, CheckModule } from '../../../codeTask/types';

type CheckTicket = (value: unknown) => unknown;

const VALID = { category: 'shipping', sentiment: 'negative', orderId: '482913', urgent: false };

/**
 * Ruft `checkTicket` auf und vergleicht nur, welche Felder gemeldet werden (der Teil vor dem
 * Doppelpunkt, sortiert und ohne Doppelte). Der Wortlaut der Meldung ist frei.
 */
function expectFields(name: string, value: unknown, fields: string[]): Check {
  return {
    name,
    run({ exports }) {
      const fn = exports.checkTicket;
      if (typeof fn !== 'function') {
        throw new CheckFailure(`\`checkTicket\` soll eine Funktion sein, ist aber ${formatValue(fn)}.`);
      }
      const copy: unknown = value === null || typeof value !== 'object' ? value : structuredClone(value);
      let result: unknown;
      try {
        result = (fn as CheckTicket)(copy);
      } catch (err) {
        throw new CheckFailure(`\`checkTicket(${formatValue(value)})\` hat geworfen (${formatValue(err)}). Sie soll eine Liste zurückgeben.`);
      }
      if (!Array.isArray(result) || !result.every((m) => typeof m === 'string')) {
        throw new CheckFailure(`\`checkTicket(${formatValue(value)})\` soll eine Liste von Texten liefern, bekommen ${formatValue(result)}`);
      }
      if (fields.length === 1 && fields[0] === 'kein Objekt') {
        if (result.length !== 1 || result[0] !== 'kein Objekt') {
          throw new CheckFailure(`\`checkTicket(${formatValue(value)})\`: erwartet ['kein Objekt'], bekommen ${formatValue(result)}`);
        }
        return;
      }
      const got = [...new Set(result.map((m) => (m as string).split(':')[0]!.trim()))].sort();
      const want = [...fields].sort();
      if (got.join('|') !== want.join('|')) {
        const label = want.length === 0 ? 'keine Meldung' : `Meldungen zu ${want.join(', ')}`;
        throw new CheckFailure(`\`checkTicket(${formatValue(value)})\`: erwartet ${label}, bekommen ${formatValue(result)}`);
      }
    },
  };
}

// Fälle aus der Demo; code.test.ts prüft jeden gegen den Schemaprüfer aus dem Kern.
const module: CheckModule = {
  exportsNeeded: ['checkTicket'],
  checks: [
    expectFields('Ein gültiges Objekt ergibt eine leere Liste', VALID, []),
    expectFields('`orderId: null` ist erlaubt', { ...VALID, orderId: null }, []),
    expectFields('`urgent: "ja"` ist kein boolean', { ...VALID, urgent: 'ja' }, ['urgent']),
    expectFields('Fehlendes `orderId` wird gemeldet', { category: 'shipping', sentiment: 'positive', urgent: false }, ['orderId']),
    expectFields('Zusätzliches Feld `note` wird gemeldet', { ...VALID, note: 'Bitte schnell antworten.' }, ['note']),
    expectFields('`category: "voucher"` ist nicht erlaubt', { ...VALID, category: 'voucher' }, ['category']),
    expectFields('Deutsche Werte: `"Lieferung"` und `"verärgert"`', { ...VALID, category: 'Lieferung', sentiment: 'verärgert' }, ['category', 'sentiment']),
    expectFields('`orderId` als Zahl ist falsch', { ...VALID, orderId: 482913 }, ['orderId']),
    expectFields('`orderId` mit fünf Ziffern ist falsch', { ...VALID, orderId: '48291' }, ['orderId']),
    expectFields(
      'Eigene Feldnamen: vier fehlen, vier sind fremd',
      { Kategorie: 'Lieferung', Stimmung: 'verärgert', Bestellnummer: '482913', dringend: 'nein' },
      ['Bestellnummer', 'Kategorie', 'Stimmung', 'category', 'dringend', 'orderId', 'sentiment', 'urgent'],
    ),
    expectFields('`null` ist kein Objekt', null, ['kein Objekt']),
    expectFields('Ein Array ist kein Objekt', [VALID], ['kein Objekt']),
    expectFields('Ein Text ist kein Objekt', 'shipping', ['kein Objekt']),
  ],
};

export default module;
