import { STOPWORDS } from '../../../ai/retrieval';
import { CheckFailure, expectEqual, formatValue } from '../../../codeTask/assert';
import type { Check, CheckModule } from '../../../codeTask/types';

type Tokenize = (text: string) => unknown;

/** Ruft `tokenize` auf und vergleicht mit der erwarteten Liste. */
function expectWords(name: string, text: string, expected: string[]): Check {
  return {
    name,
    run({ exports }) {
      const fn = exports.tokenize;
      if (typeof fn !== 'function') {
        throw new CheckFailure(`\`tokenize\` soll eine Funktion sein, ist aber ${formatValue(fn)}.`);
      }
      let result: unknown;
      try {
        result = (fn as Tokenize)(text);
      } catch (err) {
        throw new CheckFailure(`\`tokenize\` hat geworfen (${formatValue(err)}); erwartet war ${formatValue(expected)}.`);
      }
      expectEqual(result, expected, `\`tokenize(${formatValue(text)})\``);
    },
  };
}

// Die Fälle prüft code.test.ts gegen normalizeWords() und STOPWORDS aus dem Kern.
export const CASES: [string, string, string[]][] = [
  ['Beispiel aus der Aufgabe', 'Wann kommt meine Bestellung?', ['kommt', 'bestellung']],
  ['Großbuchstaben werden klein', 'RÜCKSENDUNG Kostenlos', ['rücksendung', 'kostenlos']],
  ['Umlaute und ß bleiben Buchstaben', 'Größe für Füße', ['größe', 'füße']],
  ['Ziffern bleiben, Satzzeichen trennen', 'Bestellung 551208: zurückschicken, bitte!', ['bestellung', '551208', 'zurückschicken']],
  ['Bindestrich und mehrere Leerzeichen trennen auch', 'E-Mail   mit  Sendungsnummer', ['e', 'mail', 'sendungsnummer']],
  ['Nur Stoppwörter ergeben eine leere Liste', 'und die der', []],
  ['Leerer Text ergibt eine leere Liste', '', []],
  ['Nur Zeichen ergeben eine leere Liste', ' ?! … ', []],
];

const module: CheckModule = {
  exportsNeeded: ['tokenize'],
  globals: () => ({ STOPWORDS: [...STOPWORDS] }),
  checks: CASES.map(([name, text, expected]) => expectWords(name, text, expected)),
};

export default module;
