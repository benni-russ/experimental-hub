import { describe, expect, it } from 'vitest';
import { calculateSampleSize } from '../a-001-mde/sampleSize';
import { EXAMPLE_PLAN, PLAN_GRID, planTest, testDays } from './plan';

describe('testDays', () => {
  it('rundet auf ganze Wochen auf', () => {
    expect(testDays(1000, 200, 1)).toBe(14); // 2.000 Besucher bei 200 am Tag: 10 Tage → 14
    expect(testDays(700, 200, 1)).toBe(7);
    expect(testDays(701, 100, 1)).toBe(21); // 1.402 / 100 = 14,02 → 15 Tage → 21
  });

  it('der Anteil im Test verlängert die Laufzeit', () => {
    expect(testDays(1000, 200, 0.5)).toBe(21); // 100 am Tag: 20 Tage → 21
  });

  it('ohne Besucher im Test gibt es keine Laufzeit', () => {
    expect(testDays(1000, 0, 1)).toBe(Infinity);
    expect(testDays(1000, 200, 0)).toBe(Infinity);
  });
});

describe('planTest', () => {
  it('Beispiel: Stichprobe aus sampleSize.ts, Laufzeit in ganzen Wochen', () => {
    const r = planTest(EXAMPLE_PLAN)!;
    const s = calculateSampleSize({ baseline: 3, mde: 0.3, alpha: 0.05, power: 0.8 })!;
    expect(EXAMPLE_PLAN).toEqual({ baseRate: 3, mdeRel: 10, visitsPerDay: 2000, share: 100 });
    expect(r.perVariant).toBe(s.perVariant);
    expect(r.total).toBe(s.perVariant * 2);
    expect(r.days % 7).toBe(0);
    expect(r.weeks).toBe(r.days / 7);
    expect(r.rawDays).toBe(Math.ceil(r.total / 2000));
    expect(r.days).toBeGreaterThanOrEqual(r.rawDays);
    expect(r.days - r.rawDays).toBeLessThan(7);
    expect(r.visitors).toBe(r.days * 2000);
  });

  it('Rand: 1 %, 5 %, 500 Besuche, 10 % → endlich, Warnung „zu lang“', () => {
    const r = planTest({ baseRate: 1, mdeRel: 5, visitsPerDay: 500, share: 10 })!;
    expect(r.warning).toBe('too-long');
    expect(Number.isFinite(r.days)).toBe(true);
    expect(Number.isFinite(r.weeks)).toBe(true);
    expect(r.days).toBeGreaterThan(56);
  });

  it('kurzer Test: weniger als 7 Tage nötig → Warnung „zu kurz“, Laufzeit eine Woche', () => {
    const r = planTest({ baseRate: 10, mdeRel: 30, visitsPerDay: 20000, share: 100 })!;
    expect(r.rawDays).toBeLessThan(7);
    expect(r.days).toBe(7);
    expect(r.warning).toBe('too-short');
  });

  it('genau 56 Tage sind noch keine Warnung', () => {
    // Für jede Rasterkombination: Warnung genau dann, wenn die Grenzen gerissen werden.
    for (const input of PLAN_GRID.all()) {
      const r = planTest(input)!;
      const expected = r.days > 56 ? 'too-long' : r.rawDays < 7 ? 'too-short' : null;
      expect(r.warning).toBe(expected);
    }
  });

  it('das ganze Raster ergibt endliche ganze Zahlen ohne NaN', () => {
    let count = 0;
    for (const input of PLAN_GRID.all()) {
      const r = planTest(input);
      expect(r, JSON.stringify(input)).not.toBeNull();
      for (const v of [r!.perVariant, r!.total, r!.rawDays, r!.days, r!.weeks, r!.visitors]) {
        expect(Number.isInteger(v), JSON.stringify(input)).toBe(true);
      }
      expect(testDays(r!.perVariant, input.visitsPerDay, input.share / 100)).toBe(r!.days);
      count++;
    }
    expect(count).toBe(19 * 6 * 6 * 10);
  });

  it('Raster nach Spec: Basisrate 1–10 in 0,5, MDE 5–30 in 5, Besuche 500–20.000, Anteil 10–100 in 10', () => {
    expect(PLAN_GRID.baseRate[0]).toBe(1);
    expect(PLAN_GRID.baseRate.at(-1)).toBe(10);
    expect(PLAN_GRID.baseRate[1]).toBe(1.5);
    expect(PLAN_GRID.mdeRel).toEqual([5, 10, 15, 20, 25, 30]);
    expect(PLAN_GRID.visitsPerDay).toEqual([500, 1000, 2000, 5000, 10000, 20000]);
    expect(PLAN_GRID.share).toEqual([10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
    expect(PLAN_GRID.trueEffect).toEqual([-10, -5, 0, 5, 10, 15, 20]);
  });

  it('außerhalb sinnvoller Werte: null', () => {
    expect(planTest({ baseRate: 0, mdeRel: 10, visitsPerDay: 2000, share: 100 })).toBeNull();
    expect(planTest({ baseRate: 3, mdeRel: 0, visitsPerDay: 2000, share: 100 })).toBeNull();
    expect(planTest({ baseRate: 3, mdeRel: 10, visitsPerDay: 0, share: 100 })).toBeNull();
    expect(planTest({ baseRate: 3, mdeRel: 10, visitsPerDay: 2000, share: 0 })).toBeNull();
  });
});
