import { describe, expect, it } from 'vitest';
import { srmTest } from '../a-003-srm/srm';
import { differenceInterval } from '../../stats/proportions';
import { EXAMPLE_PLAN, planTest } from './plan';
import {
  BASE_DEVIATION,
  FAULTS,
  FAULT_EFFECT,
  SEEDS,
  TOLERANCE_PERCENT,
  compareSources,
  simulateTest,
  type Fault,
} from './simulate';

const SMALL = { baseRate: 10, mdeRel: 30, visitsPerDay: 500, share: 10 } as const;
const run = (faults: Fault[] = [], effect = 10, seed: number = SEEDS[0], input = EXAMPLE_PLAN) => simulateTest(input, effect, faults, seed)!;
const total = (c: { visitorsA: number; visitorsB: number }) => c.visitorsA + c.visitorsB;
const orders = (c: { ordersA: number; ordersB: number }) => c.ordersA + c.ordersB;

describe('compareSources', () => {
  it('Abweichung in Prozent zur Bezugsquelle, Urteil nach Faustregel', () => {
    expect(compareSources(1000, 970)).toEqual({ percent: -3, verdict: 'normal' });
    expect(compareSources(1000, 1050)).toEqual({ percent: 5, verdict: 'normal' });
    expect(compareSources(1000, 1051).verdict).toBe('check');
    expect(compareSources(1000, 2000)).toEqual({ percent: 100, verdict: 'check' });
    expect(compareSources(1000, 892).verdict).toBe('check');
  });

  it('ohne Bezug: 0 zu 0 ist normal, sonst prüfen', () => {
    expect(compareSources(0, 0)).toEqual({ percent: 0, verdict: 'normal' });
    expect(compareSources(0, 5)).toEqual({ percent: null, verdict: 'check' });
  });

  it('Faustregel liegt bei 5 %', () => expect(TOLERANCE_PERCENT).toBe(5));
});

describe('simulateTest', () => {
  it('gleicher Startwert → gleiche Zahlen, anderer → andere', () => {
    expect(run()).toEqual(run());
    expect(run([], 10, SEEDS[1]!).shop).not.toEqual(run().shop);
  });

  it('simuliert genau die Besucher der geplanten Laufzeit', () => {
    const plan = planTest(EXAMPLE_PLAN)!;
    expect(total(run().shop)).toBe(plan.visitors);
  });

  it('ohne Fehler: Werkzeug und GA4 weichen nur um die dokumentierte Grundabweichung ab', () => {
    const r = run();
    expect(r.tool.visitorsA).toBe(Math.round(r.shop.visitorsA * BASE_DEVIATION.tool.visitors));
    expect(r.tool.ordersB).toBe(Math.round(r.shop.ordersB * BASE_DEVIATION.tool.orders));
    expect(r.ga4.visitorsB).toBe(Math.round(r.shop.visitorsB * BASE_DEVIATION.ga4.visitors));
    expect(r.ga4.ordersA).toBe(Math.round(r.shop.ordersA * BASE_DEVIATION.ga4.orders));
    // Grundabweichung liegt innerhalb der Faustregel.
    for (const source of [r.reconcile.tool, r.reconcile.ga4]) {
      expect(source.visitors.verdict).toBe('normal');
      expect(source.orders.verdict).toBe('normal');
    }
    expect(r.srm.mismatch).toBe(false);
  });

  it('Adblocker senkt GA4 um 8 %, Shop und Werkzeug bleiben', () => {
    const off = run();
    const on = run(['adblock']);
    expect(FAULT_EFFECT.adblock).toBe(0.92);
    expect(on.shop).toEqual(off.shop);
    expect(on.tool).toEqual(off.tool);
    expect(total(on.ga4) / total(off.ga4)).toBeCloseTo(0.92, 3);
    expect(orders(on.ga4) / orders(off.ga4)).toBeCloseTo(0.92, 2);
    expect(on.reconcile.ga4.visitors.verdict).toBe('check');
  });

  it('doppeltes Ereignis verdoppelt die Bestellungen im Werkzeug', () => {
    const off = run();
    const on = run(['doubleEvent']);
    expect(on.shop).toEqual(off.shop);
    expect(on.tool.ordersA).toBe(off.tool.ordersA * 2);
    expect(on.tool.ordersB).toBe(off.tool.ordersB * 2);
    expect(on.tool.visitorsA).toBe(off.tool.visitorsA);
    expect(on.reconcile.tool.orders.verdict).toBe('check');
  });

  it('Zuteilung vor Einwilligung löst die SRM-Prüfung aus, auch bei der kleinsten Stichprobe', () => {
    for (const input of [EXAMPLE_PLAN, SMALL]) {
      for (const seed of SEEDS) {
        const r = simulateTest(input, 10, ['beforeConsent'], seed)!;
        expect(r.srm.mismatch, `${JSON.stringify(input)} ${seed}`).toBe(true);
        expect(r.tool.visitorsA).toBeGreaterThan(r.tool.visitorsB);
        expect(r.verdict).toBe('broken');
      }
    }
  });

  it('ohne Zuteilungsfehler schlägt die SRM-Prüfung bei keinem Startwert an', () => {
    for (const input of [EXAMPLE_PLAN, SMALL]) {
      for (const seed of SEEDS) {
        for (const faults of [[], ['flicker'], ['doubleEvent'], ['adblock']] as Fault[][]) {
          expect(simulateTest(input, 10, faults, seed)!.srm.mismatch).toBe(false);
        }
      }
    }
  });

  it('Flackern halbiert den wahren Effekt in B', () => {
    expect(run(['flicker'], 20).effectiveEffect).toBe(10);
    expect(run([], 20).effectiveEffect).toBe(20);
    expect(run(['flicker'], -10).effectiveEffect).toBe(-5);
  });

  it('SRM und Intervall rechnen mit den Zahlen des Werkzeugs', () => {
    const r = run();
    expect(r.srm).toEqual(srmTest({ visitorsA: r.tool.visitorsA, visitorsB: r.tool.visitorsB, plannedShareA: 50 }));
    expect(r.interval).toEqual(
      differenceInterval(
        { visitorsA: r.tool.visitorsA, conversionsA: r.tool.ordersA, visitorsB: r.tool.visitorsB, conversionsB: r.tool.ordersB },
        0.95,
      ),
    );
  });

  it('Urteil folgt dem Intervall: deutlich positiv → besser, kein Effekt → meist unklar, negativ → schlechter', () => {
    expect(run([], 20).verdict).toBe('better');
    expect(run([], -10).verdict).toBe('worse');
    const zero = SEEDS.map((s) => run([], 0, s).verdict);
    expect(zero.filter((v) => v === 'none').length).toBeGreaterThanOrEqual(4);
  });

  it('alle Fehlerkombinationen und Effekte: keine NaN, Urteil passt zu Intervall und SRM', () => {
    const combos: Fault[][] = [[]];
    for (const f of FAULTS.map((x) => x.id)) for (const c of [...combos]) combos.push([...c, f]);
    expect(combos).toHaveLength(16);
    for (const input of [EXAMPLE_PLAN, SMALL]) {
      for (const faults of combos) {
        for (const effect of [-10, -5, 0, 5, 10, 15, 20]) {
          const r = simulateTest(input, effect, faults, SEEDS[2]!)!;
          for (const c of [r.shop, r.tool, r.ga4]) {
            for (const v of Object.values(c)) expect(Number.isInteger(v)).toBe(true);
          }
          expect(r.interval).not.toBeNull();
          const expected = r.srm.mismatch ? 'broken' : r.interval!.lower > 0 ? 'better' : r.interval!.upper < 0 ? 'worse' : 'none';
          expect(r.verdict).toBe(expected);
        }
      }
    }
  });

  it('ungültiger Plan → null', () => {
    expect(simulateTest({ ...EXAMPLE_PLAN, baseRate: 0 }, 10, [], 1)).toBeNull();
  });
});
