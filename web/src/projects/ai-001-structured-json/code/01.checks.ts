import { CheckFailure, expectEqual, formatValue } from '../../../codeTask/assert';
import type { Check, CheckModule } from '../../../codeTask/types';

type ExtractJson = (text: string) => unknown;

/** Ruft `extractJson` auf und vergleicht mit dem erwarteten Text oder `null`. */
function expectExtract(name: string, text: string, expected: string | null): Check {
  return {
    name,
    run({ exports }) {
      const fn = exports.extractJson;
      if (typeof fn !== 'function') {
        throw new CheckFailure(`\`extractJson\` soll eine Funktion sein, ist aber ${formatValue(fn)}.`);
      }
      let result: unknown;
      try {
        result = (fn as ExtractJson)(text);
      } catch (err) {
        throw new CheckFailure(`\`extractJson\` hat geworfen (${formatValue(err)}); erwartet war ${formatValue(expected)}.`);
      }
      expectEqual(result, expected, `\`extractJson(${formatValue(text)})\``);
    },
  };
}

// Rohantworten wie in der Demo (Anfrage 2 und 20); code.test.ts prüft sie gegen render() aus dem Kern.
export const OBJECT = '{\n  "category": "return",\n  "sentiment": "neutral",\n  "orderId": "551208",\n  "urgent": false\n}';
export const TRUNCATED =
  '{\n  "category": "return",\n  "sentiment": "negative",\n  "orderId": "455790",\n  "urgent": true,\n  "reason": "Die Kundin wartet seit mehreren Tagen auf eine Antwor';

const module: CheckModule = {
  exportsNeeded: ['extractJson'],
  checks: [
    expectExtract('Beispiel aus der Aufgabe', 'Gerne: {"urgent": true} Bis bald!', '{"urgent": true}'),
    expectExtract('Sauberes JSON bleibt, wie es ist', OBJECT, OBJECT),
    expectExtract('Codeblock fällt weg', `\`\`\`json\n${OBJECT}\n\`\`\``, OBJECT),
    expectExtract('Text davor und danach fällt weg', `Gerne, hier ist die Einordnung:\n${OBJECT}\nSag Bescheid, wenn du noch etwas brauchst.`, OBJECT),
    expectExtract('Verschachtelt: bis zur letzten Klammer, nicht zur ersten', 'Ergebnis: {"a": {"b": 1}, "c": 2} fertig', '{"a": {"b": 1}, "c": 2}'),
    expectExtract('Nur Fließtext ergibt `null`', 'Das ist eine Anfrage zum Thema Lieferung.', null),
    expectExtract('Abgebrochene Antwort ergibt `null`', TRUNCATED, null),
    expectExtract('Schließende Klammer nur vor der öffnenden ergibt `null`', 'Hm } und dann { ohne Ende', null),
  ],
};

export default module;
