import { CheckFailure, expectEqual, formatValue } from '../../../codeTask/assert';
import type { Check, CheckModule } from '../../../codeTask/types';

interface Hypothesis {
  because: string;
  believe: string;
  measure: string;
}

const GOOD: Hypothesis = {
  because: 'viele auf P01 die kleinen Bilder vergrößern und dann abspringen',
  believe: 'größere Produktbilder auf P01 mehr Besucher zum Kauf bringen',
  measure: 'der Kaufrate der Besuche auf P01',
};

/** Ruft `checkHypothesis` auf und vergleicht die Liste der Hinweise. */
function expectIssues(name: string, h: Hypothesis, expected: string[]): Check {
  return {
    name,
    run({ exports }) {
      const fn = exports.checkHypothesis;
      if (typeof fn !== 'function') {
        throw new CheckFailure(`\`checkHypothesis\` soll eine Funktion sein, ist aber ${formatValue(fn)}.`);
      }
      const got = (fn as (h: Hypothesis) => unknown)({ ...h });
      expectEqual(got, expected, `Hinweise für ${formatValue(h)}`);
    },
  };
}

// Erwartete Werte in code.test.ts gegen checkHypothesis aus hypothesis.ts geprüft.
const module: CheckModule = {
  exportsNeeded: ['checkHypothesis'],
  checks: [
    expectIssues('Vollständige Hypothese: keine Hinweise', GOOD, []),
    expectIssues('Grund fehlt', { ...GOOD, because: '' }, ['missing-because']),
    expectIssues('Mittelteil fehlt', { ...GOOD, believe: '' }, ['missing-believe']),
    expectIssues('Messgröße nur aus Leerzeichen', { ...GOOD, measure: '   ' }, ['missing-measure']),
    expectIssues('Nur Füllzeichen und kurze Wörter zählen nicht', { ...GOOD, because: '… ?', measure: 'x y' }, ['missing-because', 'missing-measure']),
    expectIssues('„und“ verbindet zwei Änderungen', { ...GOOD, believe: 'größere Bilder und ein neuer Preis mehr Käufe bringen' }, ['two-changes']),
    expectIssues('„Außerdem“ groß geschrieben', { ...GOOD, believe: 'größere Bilder helfen. Außerdem der Preis' }, ['two-changes']),
    expectIssues('„Kunden“ enthält kein eigenes „und“', { ...GOOD, believe: 'größere Bilder mehr Kunden zum Kauf bringen' }, []),
    expectIssues('Alles auf einmal, in fester Reihenfolge', { because: '', believe: 'Bilder sowie Preis', measure: '' }, [
      'missing-because',
      'missing-measure',
      'two-changes',
    ]),
    expectIssues('Alle drei Felder leer', { because: '', believe: '', measure: '' }, ['missing-because', 'missing-believe', 'missing-measure']),
  ],
};

export default module;
