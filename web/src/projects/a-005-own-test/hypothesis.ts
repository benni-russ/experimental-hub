// Schritt 1 „Hypothese“: drei Felder nach dem Aufbau aus A-005.1 und einfache Prüfhinweise.
// Die Prüfung ist absichtlich schlicht: Sie ersetzt kein Urteil, sie erinnert nur an die Pflichtteile.

export interface Hypothesis {
  /** Weil … (Beobachtung oder Grund) */
  because: string;
  /** glauben wir, dass … (genau eine Änderung und ihre Wirkung) */
  believe: string;
  /** messbar an … (Kennzahl) */
  measure: string;
}

export type HypothesisIssue = 'missing-because' | 'missing-believe' | 'missing-measure' | 'two-changes';

export const HYPOTHESIS_HINTS: Record<HypothesisIssue, string> = {
  'missing-because': 'Es fehlt der Grund: Was hast du beobachtet, das für die Änderung spricht?',
  'missing-believe': 'Es fehlt die Vermutung: Welche eine Änderung soll was bewirken?',
  'missing-measure': 'Es fehlt die Messgröße: An welcher Kennzahl siehst du, ob die Vermutung stimmt?',
  'two-changes': 'Das klingt nach zwei Änderungen auf einmal. Ein Test kann dann nicht sagen, welche gewirkt hat.',
};

/** Wörter verbinden, die meist eine zweite Änderung einleiten. */
export const JOINING_WORDS = ['und', 'sowie', 'außerdem', 'zusätzlich', 'gleichzeitig'];

export const EXAMPLE_HYPOTHESIS: Hypothesis = {
  because: 'viele auf der Produktseite P01 die kleinen Bilder vergrößern und dann abspringen',
  believe: 'größere Produktbilder auf P01 mehr Besucher zum Kauf bringen',
  measure: 'der Kaufrate der Besuche auf P01',
};

/** Kleingeschriebene Wörter aus Buchstaben und Ziffern, Umlaute eingeschlossen. */
export function words(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 0);
}

/** Inhalt heißt: mindestens ein Wort mit drei oder mehr Zeichen. */
const hasContent = (text: string) => words(text).some((w) => w.length >= 3);

/** Prüfhinweise in fester Reihenfolge; leer heißt: alle Pflichtteile da. */
export function checkHypothesis(h: Hypothesis): HypothesisIssue[] {
  const issues: HypothesisIssue[] = [];
  if (!hasContent(h.because)) issues.push('missing-because');
  if (!hasContent(h.believe)) issues.push('missing-believe');
  if (!hasContent(h.measure)) issues.push('missing-measure');
  if (words(h.believe).some((w) => JOINING_WORDS.includes(w))) issues.push('two-changes');
  return issues;
}
