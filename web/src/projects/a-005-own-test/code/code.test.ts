import { describe, expect, it } from 'vitest';
import { runChecks } from '../../../codeTask/runChecks';
import type { CheckModule, RunResult } from '../../../codeTask/types';
import { meta } from '../content';
import { EXAMPLE_HYPOTHESIS, checkHypothesis, type Hypothesis } from '../hypothesis';
import { PLAN_GRID, planTest, testDays } from '../plan';
import { compareSources } from '../simulate';
import checks01 from './01.checks';
import checks02 from './02.checks';
import checks03 from './03.checks';

const MODULES: Record<string, CheckModule> = {
  'A-005-code-01': checks01,
  'A-005-code-02': checks02,
  'A-005-code-03': checks03,
};

const failures = (r: RunResult) => (r.status === 'ok' ? r.results.filter((c) => !c.passed) : [r]);
const solutionOf = (n: number) => meta.codeTasks?.[n]?.solution ?? '';
// Die Musterlösung als Funktion, so wie der Worker sie aufruft.
const load = <T,>(n: number) => (new Function(solutionOf(n)) as () => T)();

describe('A-005 Code-Aufgaben', () => {
  it('es sind genau diese drei', () => {
    expect(meta.codeTasks?.map((t) => t.id)).toEqual(['A-005-code-01', 'A-005-code-02', 'A-005-code-03']);
    expect(checks01.exportsNeeded).toEqual(['testDays']);
    expect(checks02.exportsNeeded).toEqual(['compareSources']);
    expect(checks03.exportsNeeded).toEqual(['checkHypothesis']);
  });

  for (const task of meta.codeTasks ?? []) {
    const module = MODULES[task.id]!;

    it(`${task.id}: die Musterlösung besteht alle Prüfungen`, async () => {
      const r = await runChecks(module, task.solution);
      expect(r.status).toBe('ok');
      expect(failures(r)).toEqual([]);
    });

    it(`${task.id}: die Vorlage scheitert an mindestens einer Prüfung`, async () => {
      const r = await runChecks(module, task.starter);
      expect(r.status === 'ok' && r.results.some((c) => !c.passed)).toBe(true);
    });
  }
});

describe('A-005 Musterlösungen gegen den Kern', () => {
  it('Aufgabe 1 rechnet wie testDays und planTest über das ganze Raster', () => {
    const mine = load<{ testDays: typeof testDays }>(0).testDays;
    for (const input of PLAN_GRID.all()) {
      const plan = planTest(input)!;
      expect(mine(plan.perVariant, input.visitsPerDay, input.share / 100)).toBe(plan.days);
    }
    for (const args of [[1000, 200, 1], [700, 200, 1], [701, 100, 1], [10, 20000, 1], [1000, 200, 0.5], [1000, 200, 0]] as [number, number, number][]) {
      expect(mine(...args)).toBe(testDays(...args));
    }
    expect(planTest({ baseRate: 3, mdeRel: 10, visitsPerDay: 2000, share: 100 })!.perVariant).toBe(53211);
  });

  it('Aufgabe 2 rechnet wie compareSources', () => {
    const mine = load<{ compareSources: typeof compareSources }>(1).compareSources;
    for (const [a, b] of [[1000, 970], [1000, 1050], [1000, 950], [1000, 1051], [3400, 6800], [250, 250], [0, 0], [0, 5], [3400, 3290], [1000, 892]]) {
      expect(mine(a!, b!)).toEqual(compareSources(a!, b!));
    }
  });

  it('Aufgabe 3 prüft wie checkHypothesis', () => {
    const mine = load<{ checkHypothesis: (h: Hypothesis) => string[] }>(2).checkHypothesis;
    const cases: Hypothesis[] = [
      EXAMPLE_HYPOTHESIS,
      { ...EXAMPLE_HYPOTHESIS, because: '' },
      { ...EXAMPLE_HYPOTHESIS, believe: '' },
      { because: '', believe: '–', measure: '' },
      { ...EXAMPLE_HYPOTHESIS, measure: 'ab' },
      { ...EXAMPLE_HYPOTHESIS, believe: 'Bilder und Preis' },
      { ...EXAMPLE_HYPOTHESIS, believe: 'mehr Kunden' },
      { because: 'Über Ärger', believe: 'Gleichzeitig' , measure: 'Öl' },
    ];
    for (const h of cases) expect(mine(h)).toEqual(checkHypothesis(h));
  });
});

// Typische Fehler: Jede Variante ist die Musterlösung mit genau einer Änderung.
describe('A-005 Prüfungen erkennen typische Fehler', () => {
  const failed = async (module: CheckModule, code: string) => {
    const r = await runChecks(module, code);
    expect(r.status).toBe('ok');
    return r.status === 'ok' ? r.results.filter((c) => !c.passed).map((c) => c.name) : [];
  };
  const mutate = (n: number, from: string, to: string) => {
    expect(solutionOf(n), `Musterlösung enthält ${from}`).toContain(from);
    return solutionOf(n).replace(from, to);
  };

  it('testDays: nicht auf ganze Wochen gerundet', async () => {
    const names = await failed(checks01, mutate(0, 'return Math.max(1, Math.ceil(days / 7)) * 7;', 'return days;'));
    expect(names).toContain('Beispiel: `testDays(1000, 200, 1)` ist `14`');
  });

  it('testDays: nur eine Variante gezählt', async () => {
    const names = await failed(checks01, mutate(0, '(perVariant * 2)', 'perVariant'));
    expect(names).toContain('Beispiel aus der Demo: `testDays(53211, 2000, 1)` ist `56`');
  });

  it('testDays: ohne Mindestwoche', async () => {
    const names = await failed(checks01, mutate(0, 'Math.max(1, Math.ceil(days / 7))', 'Math.round(days / 7)'));
    expect(names).toContain('Mindestens eine Woche: `testDays(10, 20000, 1)` ist `7`');
  });

  it('testDays: ohne Schutz bei null Besuchern', async () => {
    const names = await failed(checks01, mutate(0, '  if (!(perDay > 0)) return Infinity;\n', '  if (!(perDay > 0)) return 0;\n'));
    expect(names).toContain('Niemand im Test: `testDays(1000, 200, 0)` ist `Infinity`');
  });

  it('compareSources: ohne Betrag', async () => {
    const names = await failed(checks02, mutate(1, 'Math.abs(percent) <= TOLERANCE', 'percent <= TOLERANCE'));
    expect(names).toContain('Deutlich weniger: `1000` gegen `892`');
  });

  it('compareSources: Grenze 5 % ausgeschlossen', async () => {
    const names = await failed(checks02, mutate(1, 'Math.abs(percent) <= TOLERANCE', 'Math.abs(percent) < TOLERANCE'));
    expect(names).toContain('Genau 5 % mehr sind noch normal');
  });

  it('compareSources: andersherum geteilt', async () => {
    const names = await failed(checks02, mutate(1, '((other - reference) / reference)', '((other - reference) / other)'));
    expect(names).toContain('Beispiel: `1000` gegen `970`');
  });

  it('checkHypothesis: „und“ als Teilwort gesucht', async () => {
    const names = await failed(checks03, mutate(2, 'words(h.believe).some((w) => JOINING.includes(w))', 'JOINING.some((j) => h.believe.toLowerCase().includes(j))'));
    expect(names).toContain('„Kunden“ enthält kein eigenes „und“');
  });

  it('checkHypothesis: nur leer geprüft', async () => {
    const names = await failed(checks03, mutate(2, 'return words(text).some((w) => w.length >= 3);', 'return text.trim().length > 0;'));
    expect(names).toContain('Nur Füllzeichen und kurze Wörter zählen nicht');
  });

  it('checkHypothesis: Mittelteil nicht geprüft', async () => {
    const names = await failed(checks03, mutate(2, '  if (!hasContent(h.believe)) issues.push("missing-believe");\n', ''));
    expect(names).toContain('Mittelteil fehlt');
  });

  it('checkHypothesis: Groß- und Kleinschreibung nicht beachtet', async () => {
    const names = await failed(checks03, mutate(2, 'text.toLowerCase().split', 'text.split'));
    expect(names).toContain('„Außerdem“ groß geschrieben');
  });
});
