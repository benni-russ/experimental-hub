import { CheckFailure, formatValue } from '../../../codeTask/assert';
import type { Check, CheckModule } from '../../../codeTask/types';

type TestDays = (perVariant: number, visitsPerDay: number, share: number) => unknown;

/** Ruft `testDays` auf und vergleicht exakt. */
function expectDays(name: string, args: [number, number, number], expected: number): Check {
  return {
    name,
    run({ exports }) {
      const fn = exports.testDays;
      if (typeof fn !== 'function') {
        throw new CheckFailure(`\`testDays\` soll eine Funktion sein, ist aber ${formatValue(fn)}.`);
      }
      const got = (fn as TestDays)(...args);
      if (got !== expected) {
        throw new CheckFailure(`\`testDays(${args.join(', ')})\`: erwartet ${formatValue(expected)}, bekommen ${formatValue(got)}`);
      }
    },
  };
}

// Erwartete Werte in code.test.ts gegen testDays und planTest aus plan.ts geprüft.
const module: CheckModule = {
  exportsNeeded: ['testDays'],
  checks: [
    expectDays('Beispiel: `testDays(1000, 200, 1)` ist `14`', [1000, 200, 1], 14),
    expectDays('Genau eine Woche: `testDays(700, 200, 1)` ist `7`', [700, 200, 1], 7),
    expectDays('Angebrochener Tag zählt: `testDays(701, 100, 1)` ist `21`', [701, 100, 1], 21),
    expectDays('Mindestens eine Woche: `testDays(10, 20000, 1)` ist `7`', [10, 20000, 1], 7),
    expectDays('Halber Anteil im Test: `testDays(1000, 200, 0.5)` ist `21`', [1000, 200, 0.5], 21),
    expectDays('Beispiel aus der Demo: `testDays(53211, 2000, 1)` ist `56`', [53211, 2000, 1], 56),
    expectDays('Niemand im Test: `testDays(1000, 200, 0)` ist `Infinity`', [1000, 200, 0], Infinity),
  ],
};

export default module;
