import { INSTRUCTION_STRICT } from '../../../ai/retrieval';
import { CheckFailure, expectEqual, formatValue } from '../../../codeTask/assert';
import type { Check, CheckModule } from '../../../codeTask/types';

type BuildPrompt = (question: string, hits: { id: string; text: string }[]) => unknown;

export const HITS = [
  { id: 'H03-1', text: 'Du kannst jeden Artikel innerhalb von 30 Tagen nach Erhalt an uns zurücksenden.' },
  { id: 'H04-3', text: 'Schick den Artikel mit dem Rücksendeschein im Paket zurück.' },
];

const lines = (...l: string[]) => l.join('\n');

function expectPrompt(name: string, question: string, hits: { id: string; text: string }[], expected: string): Check {
  return {
    name,
    run({ exports }) {
      const fn = exports.buildPrompt;
      if (typeof fn !== 'function') {
        throw new CheckFailure(`\`buildPrompt\` soll eine Funktion sein, ist aber ${formatValue(fn)}.`);
      }
      let result: unknown;
      try {
        result = (fn as BuildPrompt)(question, hits.map((h) => ({ ...h })));
      } catch (err) {
        throw new CheckFailure(`\`buildPrompt\` hat geworfen (${formatValue(err)}).`);
      }
      expectEqual(result, expected, '`buildPrompt(…)`');
    },
  };
}

const Q = 'Kann ich die Schuhe zurückschicken?';

const module: CheckModule = {
  exportsNeeded: ['buildPrompt'],
  globals: () => ({ INSTRUCTION: INSTRUCTION_STRICT }),
  checks: [
    expectPrompt(
      'Zwei Treffer, nummeriert ab 1',
      Q,
      HITS,
      lines(INSTRUCTION_STRICT, '', 'Quellen:', `[1] (H03-1) ${HITS[0]!.text}`, `[2] (H04-3) ${HITS[1]!.text}`, '', `Frage: ${Q}`),
    ),
    expectPrompt('Ein Treffer', Q, HITS.slice(1), lines(INSTRUCTION_STRICT, '', 'Quellen:', `[1] (H04-3) ${HITS[1]!.text}`, '', `Frage: ${Q}`)),
    expectPrompt('Ohne Treffer steht das im Prompt', Q, [], lines(INSTRUCTION_STRICT, '', 'Quellen:', '(keine Quellen gefunden)', '', `Frage: ${Q}`)),
    expectPrompt('Die Reihenfolge der Treffer bleibt', 'x', [...HITS].reverse(), lines(INSTRUCTION_STRICT, '', 'Quellen:', `[1] (H04-3) ${HITS[1]!.text}`, `[2] (H03-1) ${HITS[0]!.text}`, '', 'Frage: x')),
  ],
};

export default module;
