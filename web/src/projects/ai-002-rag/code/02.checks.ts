import { CheckFailure, expectEqual, formatValue } from '../../../codeTask/assert';
import type { Check, CheckModule } from '../../../codeTask/types';

type TopK = (words: string[], chunks: { id: string; words: string[] }[], k: number) => unknown;

// Auszüge aus den Abschnitten mit 2 Sätzen, ohne Grundform; code.test.ts prüft sie gegen das Hilfe-Center.
export const CHUNKS = [
  { id: 'H04-1', words: ['passen', 'größe', 'farbe', 'artikel', 'umtauschen'] },
  { id: 'H03-1', words: ['artikel', '30', 'tagen', 'erhalt', 'zurücksenden', 'rücksendeschein', 'kundenkonto'] },
  { id: 'H03-2', words: ['klebe', 'paket', 'filiale', 'post', 'rücksendung', 'kostenlos'] },
  { id: 'H02-1', words: ['versand', 'kostet', '4', '95', 'euro', 'bestellung'] },
  { id: 'H01-3', words: ['paket', 'paket', 'sieben', 'werktagen', 'kundenservice'] },
];

function expectTop(name: string, words: string[], k: number, expected: { id: string; count: number }[], chunks = CHUNKS): Check {
  return {
    name,
    run({ exports }) {
      const fn = exports.topK;
      if (typeof fn !== 'function') {
        throw new CheckFailure(`\`topK\` soll eine Funktion sein, ist aber ${formatValue(fn)}.`);
      }
      const copy = chunks.map((c) => ({ id: c.id, words: [...c.words] }));
      let result: unknown;
      try {
        result = (fn as TopK)(words, copy, k);
      } catch (err) {
        throw new CheckFailure(`\`topK\` hat geworfen (${formatValue(err)}); erwartet war ${formatValue(expected)}.`);
      }
      expectEqual(result, expected, `\`topK(${formatValue(words)}, chunks, ${k})\``);
    },
  };
}

const module: CheckModule = {
  exportsNeeded: ['topK'],
  checks: [
    expectTop('Bester Abschnitt zuerst', ['rücksendeschein', 'kundenkonto', 'artikel'], 1, [{ id: 'H03-1', count: 3 }]),
    expectTop('Abschnitte ohne Treffer fallen weg', ['versand', 'euro'], 5, [{ id: 'H02-1', count: 2 }]),
    expectTop(
      'Gleichstand nach ID aufsteigend',
      ['artikel'],
      3,
      [
        { id: 'H03-1', count: 1 },
        { id: 'H04-1', count: 1 },
      ],
    ),
    expectTop('Ein Wort zählt je Abschnitt nur einmal, auch wenn es zweimal dasteht', ['paket'], 2, [
      { id: 'H01-3', count: 1 },
      { id: 'H03-2', count: 1 },
    ]),
    expectTop('Ein doppeltes Suchwort zählt auch nur einmal', ['paket', 'paket', 'post'], 2, [
      { id: 'H03-2', count: 2 },
      { id: 'H01-3', count: 1 },
    ]),
    expectTop('Höchstens k Treffer', ['artikel', 'paket', 'kostenlos'], 2, [
      { id: 'H03-2', count: 2 },
      { id: 'H01-3', count: 1 },
    ]),
    expectTop('Keine Suchwörter: leere Liste', [], 3, []),
    expectTop('k größer als die Zahl der Treffer', ['größe'], 10, [{ id: 'H04-1', count: 1 }]),
  ],
};

export default module;
