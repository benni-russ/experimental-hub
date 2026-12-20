import { CheckFailure, expectEqual, formatValue } from '../../../codeTask/assert';
import type { Check, CheckModule } from '../../../codeTask/types';

type AskUntilValid = (ask: (feedback: unknown) => Promise<string>, check: (value: unknown) => string[], maxAttempts: number) => Promise<unknown>;

// Eine kleine Prüfung statt der aus Aufgabe 2: Nur urgent muss ein boolean sein.
const check = (value: unknown): string[] => {
  const v = value as { urgent?: unknown } | null;
  return typeof v === 'object' && v !== null && typeof v.urgent === 'boolean' ? [] : ['urgent: true oder false'];
};

const GOOD = '{"urgent": true}';
const WRONG = '{"urgent": "ja"}';
const PROSE = 'Gerne! Die Anfrage ist dringend.';

/** Ein nachgebautes Modell: gibt die Antworten der Reihe nach zurück und merkt sich jedes `feedback`. */
function scriptedModel(answers: string[]) {
  const calls: unknown[] = [];
  const ask = (feedback: unknown) => {
    calls.push(feedback);
    return Promise.resolve(answers[Math.min(calls.length - 1, answers.length - 1)]!);
  };
  return { ask, calls };
}

async function run(exports: Record<string, unknown>, answers: string[], maxAttempts: number) {
  const fn = exports.askUntilValid;
  if (typeof fn !== 'function') {
    throw new CheckFailure(`\`askUntilValid\` soll eine Funktion sein, ist aber ${formatValue(fn)}.`);
  }
  const model = scriptedModel(answers);
  let result: unknown;
  try {
    result = await (fn as AskUntilValid)(model.ask, check, maxAttempts);
  } catch (err) {
    throw new CheckFailure(`\`askUntilValid\` hat geworfen (${formatValue(err)}). Sie soll stattdessen \`{ ok: false, errors, attempts }\` zurückgeben.`);
  }
  return { result, calls: model.calls };
}

function scenario(name: string, answers: string[], maxAttempts: number, expected: unknown, feedback: unknown[]): Check {
  return {
    name,
    async run({ exports }) {
      const { result, calls } = await run(exports, answers, maxAttempts);
      expectEqual(result, expected, 'Ergebnis');
      expectEqual(calls, feedback, '`feedback` bei den Aufrufen von `ask`');
    },
  };
}

const module: CheckModule = {
  exportsNeeded: ['askUntilValid'],
  checks: [
    scenario('Gültig beim ersten Versuch: ein Aufruf mit `null`', [GOOD], 3, { ok: true, value: { urgent: true }, attempts: 1 }, [null]),
    scenario(
      'Falscher Typ, dann gültig: die Nachfrage schickt die Fehler mit',
      [WRONG, GOOD],
      3,
      { ok: true, value: { urgent: true }, attempts: 2 },
      [null, ['urgent: true oder false']],
    ),
    scenario(
      'Kein JSON zählt als Fehler und wird nachgefragt',
      [PROSE, GOOD],
      2,
      { ok: true, value: { urgent: true }, attempts: 2 },
      [null, ['kein gültiges JSON']],
    ),
    scenario(
      'Obergrenze: nach drei Versuchen Schluss, mit den Fehlern des letzten',
      [PROSE, WRONG, WRONG, GOOD],
      3,
      { ok: false, errors: ['urgent: true oder false'], attempts: 3 },
      [null, ['kein gültiges JSON'], ['urgent: true oder false']],
    ),
    scenario(
      'Bricht beim letzten Versuch das JSON, nennt das Ergebnis genau diesen Fehler',
      [WRONG, PROSE],
      2,
      { ok: false, errors: ['kein gültiges JSON'], attempts: 2 },
      [null, ['urgent: true oder false']],
    ),
    scenario('Mit einem Versuch wird nie nachgefragt', [WRONG, GOOD], 1, { ok: false, errors: ['urgent: true oder false'], attempts: 1 }, [null]),
  ],
};

export default module;
