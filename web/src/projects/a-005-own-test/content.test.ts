import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { allText, checkStructure } from '../contentChecks';
import { projects } from '../index';
import { meta } from './content';
import { EXAMPLE_PLAN, planTest } from './plan';
import { BASE_DEVIATION, FAULT_EFFECT, TOLERANCE_PERCENT, compareSources } from './simulate';

const text = allText(meta);
const de = (v: number) => new Intl.NumberFormat('de-DE').format(v);

describe('A-005 Inhalte: Aufbau', () => {
  it('Umfang und IDs stimmen', () => {
    expect(checkStructure(meta, { quiz: 5, reflection: [2, 3], cards: [6, 8] })).toEqual([]);
  });

  it('steht im Track A nach A-004 und baut auf A-001, A-003 und D-003.1 auf', () => {
    expect(meta.track).toBe('experimentation');
    expect(meta.buildsOn).toEqual(['A-001', 'A-003', 'D-003.1']);
    expect(meta.leadsTo).toEqual([]);
    const ids = projects.map((p) => p.meta.id);
    expect(ids.indexOf('A-005')).toBe(ids.indexOf('A-004') + 1);
    expect(projects.find((p) => p.meta.id === 'A-004')!.meta.leadsTo).toContain('A-005');
    for (const id of meta.buildsOn) expect(ids).toContain(id);
  });

  it('die Mini-Einheiten hängen direkt dahinter', () => {
    const ids = projects.map((p) => p.meta.id);
    expect(ids.slice(ids.indexOf('A-005'), ids.indexOf('A-005') + 3)).toEqual(['A-005', 'A-005.1', 'A-005.2']);
  });
});

describe('A-005 Inhalte: zitierte Zahlen', () => {
  const plan = planTest(EXAMPLE_PLAN)!;
  const half = planTest({ ...EXAMPLE_PLAN, share: 50 })!;

  it('Beispiel 3 %, 10 %, 2.000 Besuche', () => {
    expect(EXAMPLE_PLAN).toMatchObject({ baseRate: 3, mdeRel: 10, visitsPerDay: 2000 });
    for (const s of ['3 %', '10 %', '2.000 Besuche']) expect(text).toContain(s);
  });

  it('53.211 je Variante, 106.422 zusammen, 54 Tage, 56 Tage bzw. 8 Wochen', () => {
    expect(plan.perVariant).toBe(53211);
    expect(plan.total).toBe(106422);
    expect(plan.rawDays).toBe(54);
    expect(plan.days).toBe(56);
    expect(plan.weeks).toBe(8);
    for (const s of [de(53211), de(106422), '54 Tagen', '56 Tage', '8 Wochen']) expect(text).toContain(s);
    const q = meta.quiz.find((x) => x.id === 'A-005-quiz-01');
    expect(q?.type === 'estimate' && q.answer).toBe(plan.rawDays);
  });

  it('mit der Hälfte im Test 16 Wochen', () => {
    expect(half.weeks).toBe(16);
    expect(text).toContain('16 Wochen');
  });

  it('Abgleich 3.400 zu 3.290: rund 3 %, normal nach der Faustregel von 5 %', () => {
    const c = compareSources(3400, 3290);
    expect(Math.round(Math.abs(c.percent!))).toBe(3);
    expect(c.verdict).toBe('normal');
    expect(TOLERANCE_PERCENT).toBe(5);
    for (const s of ['3.400', '3.290', 'rund 3 %', 'bis 5 %']) expect(text).toContain(s);
  });

  it('Werkzeug 6.800 zu Shop 3.400: doppelt', () => {
    expect(3400 * FAULT_EFFECT.doubleEvent).toBe(6800);
    expect(text).toContain('6.800');
  });

  it('keine weiteren Zahlen als die geprüften', () => {
    const numbers = new Set([...text.matchAll(/\d+(?:\.\d{3})*(?:,\d+)?/g)].map((m) => m[0]));
    const allowed = new Set(['3', '10', '2.000', '53.211', '106.422', '54', '56', '8', '16', '3.400', '3.290', '5', '6.800', '01']);
    // Code-Aufgaben nennen Beispielwerte, die code.test.ts gegen den Kern prüft.
    const codeText = (meta.codeTasks ?? []).flatMap((t) => [t.prompt, ...t.hints]).join('\n');
    const codeNumbers = new Set([...codeText.matchAll(/\d+(?:\.\d+)?/g)].map((m) => m[0]));
    for (const n of numbers) expect(allowed.has(n) || codeNumbers.has(n), n).toBe(true);
  });

  it('Grundabweichung und Adblocker im Code wie im Unter der Haube beschrieben', () => {
    expect(BASE_DEVIATION.tool.visitors).toBe(0.99);
    expect(BASE_DEVIATION.ga4).toEqual({ visitors: 0.97, orders: 0.98 });
    expect(FAULT_EFFECT.adblock).toBe(0.92);
  });
});

describe('A-005 Dynamic Yield bleibt allgemein', () => {
  const dir = __dirname;
  const files = readdirSync(dir).filter((f) => /\.(ts|tsx)$/.test(f) && !f.endsWith('.test.ts') && !f.endsWith('.test.tsx'));
  const all = files.map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');

  it('der Name fällt höchstens einmal, und nicht in den Lerntexten', () => {
    expect((all.match(/Dynamic Yield/g) ?? []).length).toBeLessThanOrEqual(1);
    expect(text).not.toMatch(/Dynamic Yield/);
  });
});
