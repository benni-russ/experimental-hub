import { CheckFailure, formatValue } from '../../../codeTask/assert';
import type { Check, CheckModule } from '../../../codeTask/types';

type Compare = (reference: number, other: number) => unknown;

const TOLERANCE = 1e-9;

/** Ruft `compareSources` auf; `percent` auf neun Stellen, `verdict` exakt. */
function expectComparison(name: string, reference: number, other: number, percent: number | null, verdict: string): Check {
  return {
    name,
    run({ exports }) {
      const fn = exports.compareSources;
      if (typeof fn !== 'function') {
        throw new CheckFailure(`\`compareSources\` soll eine Funktion sein, ist aber ${formatValue(fn)}.`);
      }
      const result = (fn as Compare)(reference, other) as { percent?: unknown; verdict?: unknown } | null;
      const got = result?.percent;
      const percentOk =
        percent === null ? got === null : typeof got === 'number' && !Number.isNaN(got) && Math.abs(got - percent) <= TOLERANCE;
      if (!percentOk) {
        throw new CheckFailure(`\`percent\` für \`compareSources(${reference}, ${other})\`: erwartet ${formatValue(percent)}, bekommen ${formatValue(got)}`);
      }
      if (result?.verdict !== verdict) {
        throw new CheckFailure(`\`verdict\` für \`compareSources(${reference}, ${other})\`: erwartet ${formatValue(verdict)}, bekommen ${formatValue(result?.verdict)}`);
      }
    },
  };
}

// Erwartete Werte in code.test.ts gegen compareSources aus simulate.ts geprüft.
const module: CheckModule = {
  exportsNeeded: ['compareSources'],
  checks: [
    expectComparison('Beispiel: `1000` gegen `970`', 1000, 970, -3, 'normal'),
    expectComparison('Genau 5 % mehr sind noch normal', 1000, 1050, 5, 'normal'),
    expectComparison('Genau 5 % weniger sind noch normal', 1000, 950, -5, 'normal'),
    expectComparison('Etwas über 5 %: prüfen', 1000, 1051, 5.1, 'check'),
    expectComparison('Deutlich weniger: `1000` gegen `892`', 1000, 892, -10.8, 'check'),
    expectComparison('Doppelt gezählt: `3400` gegen `6800`', 3400, 6800, 100, 'check'),
    expectComparison('Gleich: `0` Prozent', 250, 250, 0, 'normal'),
    expectComparison('Beide `0`', 0, 0, 0, 'normal'),
    expectComparison('Bezug `0`, andere Quelle zählt: `null`', 0, 5, null, 'check'),
  ],
};

export default module;
