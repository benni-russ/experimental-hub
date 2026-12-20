import { describe, expect, it } from 'vitest';
import { EXAMPLE_PLAN, PLAN_GRID, planTest, type PlanInput } from './plan';
import {
  formatDeviation,
  formatEffect,
  formatRuntime,
  intervalText,
  planAnnouncement,
  planStatus,
  simulationInsight,
  sourceNotes,
} from './insights';
import { FAULTS, SEEDS, simulateTest, type Fault } from './simulate';

const SMALL: PlanInput = { baseRate: 10, mdeRel: 30, visitsPerDay: 500, share: 10 };
const BROKEN_NUMBERS = /NaN|Infinity|undefined|null/;

const combos: Fault[][] = [[]];
for (const f of FAULTS.map((x) => x.id)) for (const c of [...combos]) combos.push([...c, f]);

describe('Formate', () => {
  it('Effekt, Abweichung und Laufzeit', () => {
    expect(formatEffect(10)).toBe('+10 %');
    expect(formatEffect(-5)).toBe('−5 %');
    expect(formatEffect(0)).toBe('0 %');
    expect(formatEffect(2.5)).toBe('+2,5 %');
    expect(formatDeviation({ percent: -3, verdict: 'normal' })).toBe('−3,0 %');
    expect(formatDeviation({ percent: 0.01, verdict: 'normal' })).toBe('0,0 %');
    expect(formatDeviation({ percent: null, verdict: 'check' })).toBe('–');
    expect(formatRuntime(planTest(EXAMPLE_PLAN)!)).toBe('8 Wochen (56 Tage)');
    expect(formatRuntime(planTest({ baseRate: 10, mdeRel: 30, visitsPerDay: 20000, share: 100 })!)).toBe('1 Woche (7 Tage)');
  });
});

describe('Planer: Status über das ganze Raster', () => {
  it('Titel passt zur Warnung, keine kaputten Zahlen, 8 Wochen nur bei „zu lang“', () => {
    for (const input of PLAN_GRID.all()) {
      const plan = planTest(input)!;
      const s = planStatus(input, plan);
      const expected = plan.warning === 'too-long' ? 'Über 8 Wochen' : plan.warning === 'too-short' ? 'Kürzer als eine Woche' : 'Laufzeit passt';
      expect(s.title).toBe(expected);
      expect(s.kind).toBe(plan.warning ?? 'ok');
      expect(s.text).not.toMatch(BROKEN_NUMBERS);
      expect(planAnnouncement(input, plan)).not.toMatch(BROKEN_NUMBERS);
      if (s.kind === 'ok') expect(s.text).toContain(formatRuntime(plan));
    }
  }, 30_000);

  it('Beispiel: 54 Tage, aufgerundet 8 Wochen, gerade noch ohne Warnung', () => {
    const s = planStatus(EXAMPLE_PLAN, planTest(EXAMPLE_PLAN)!);
    expect(s.kind).toBe('ok');
    expect(s.text).toContain('nach 54 Tagen');
    expect(s.text).toContain('8 Wochen (56 Tage)');
  });
});

describe('Simulator: Erkenntnis über alle Schalter, Effekte und Startwerte', () => {
  it('Titel folgt dem Vorrang und den gezeigten Werten', () => {
    for (const input of [EXAMPLE_PLAN, SMALL]) {
      for (const faults of combos) {
        for (const effect of PLAN_GRID.trueEffect) {
          for (const seed of [SEEDS[0], SEEDS[3]]) {
            const r = simulateTest(input, effect, faults, seed)!;
            const { title, text } = simulationInsight(r, input.mdeRel);
            const where = `${JSON.stringify(input)} ${faults.join('+')} ${effect} ${seed}`;
            expect(text, where).not.toMatch(BROKEN_NUMBERS);
            expect(text, where).toContain('erfunden');
            if (r.verdict === 'broken') {
              expect(title, where).toBe('Erst die Aufteilung');
              expect(faults.includes('beforeConsent') ? text.includes('Zuteilung vor Einwilligung') : text.includes('Fehlalarm'), where).toBe(true);
            } else if (faults.includes('doubleEvent')) {
              expect(title).toBe('Abgleich mit dem Shop');
              expect(text).toContain(`Das Werkzeug zählt`);
            } else if (faults.includes('flicker') && effect !== 0) {
              expect(title).toBe('Flackern verwässert');
              expect(text).toContain(formatEffect(effect / 2));
            } else if (faults.includes('adblock')) {
              expect(text).toContain(formatDeviation(r.reconcile.ga4.visitors));
            } else if (r.verdict === 'better') {
              expect(title).toBe(r.effectiveEffect > 0 ? 'Effekt gefunden' : 'Fehlalarm');
            } else if (r.verdict === 'worse') {
              expect(title).toBe(r.effectiveEffect < 0 ? 'Schaden erkannt' : 'Fehlalarm');
            } else if (r.effectiveEffect === 0) {
              expect(title).toBe('Richtig: nichts gefunden');
            } else {
              expect(title).toBe(Math.abs(r.effectiveEffect) < input.mdeRel ? 'Zu klein für diesen Test' : 'Übersehen');
            }
            expect(intervalText(r)).not.toMatch(BROKEN_NUMBERS);
          }
        }
      }
    }
  });

  it('Beispiel ohne Fehler, +20 %: Effekt gefunden; 0 %: nichts gefunden', () => {
    expect(simulationInsight(simulateTest(EXAMPLE_PLAN, 20, [], SEEDS[0])!, 10).title).toBe('Effekt gefunden');
    expect(simulationInsight(simulateTest(EXAMPLE_PLAN, 0, [], SEEDS[0])!, 10).title).toBe('Richtig: nichts gefunden');
  });

  it('Rand des Rasters (1 %, 5 %, 500, 10 %): Simulation läuft, Texte ohne kaputte Zahlen', () => {
    const edge: PlanInput = { baseRate: 1, mdeRel: 5, visitsPerDay: 500, share: 10 };
    const r = simulateTest(edge, 5, [], SEEDS[0])!;
    expect(simulationInsight(r, 5).text).not.toMatch(BROKEN_NUMBERS);
    expect(intervalText(r)).not.toMatch(BROKEN_NUMBERS);
  });
});

describe('Simulator: Erkenntnis passt zur Abgleichstabelle', () => {
  it('„unauffällig“ nur, wenn keine Quelle die Schwelle reißt', () => {
    for (const input of [EXAMPLE_PLAN, SMALL]) {
      for (const faults of combos) {
        for (const effect of PLAN_GRID.trueEffect) {
          for (const seed of SEEDS) {
            const r = simulateTest(input, effect, faults, seed)!;
            const { text } = simulationInsight(r, input.mdeRel);
            const anyCheck = (['tool', 'ga4'] as const).some((s) => r.reconcile[s].visitors.verdict === 'check' || r.reconcile[s].orders.verdict === 'check');
            const where = `${JSON.stringify(input)} ${faults.join('+')} ${effect} ${seed}`;
            if (text.includes('unauffällig')) expect(anyCheck, where).toBe(false);
            if (anyCheck && r.verdict !== 'broken') expect(text, where).toMatch(/GA4|Werkzeug/);
          }
        }
      }
    }
  });

  it('Flackern + Adblocker (Beispiel, +10 %, Seed 11): nennt die Abweichung von GA4', () => {
    const r = simulateTest(EXAMPLE_PLAN, 10, ['flicker', 'adblock'], 11)!;
    expect(r.reconcile.ga4.visitors.verdict).toBe('check');
    const { title, text } = simulationInsight(r, EXAMPLE_PLAN.mdeRel);
    expect(title).toBe('Flackern verwässert');
    expect(text).not.toContain('unauffällig');
    expect(text).toContain(formatDeviation(r.reconcile.ga4.visitors));
  });
});

describe('Simulator: Häufigkeiten in den Erkenntnissen', () => {
  const base = simulateTest(EXAMPLE_PLAN, 0, [], SEEDS[0])!;
  const fake = (over: Partial<typeof base>) => ({ ...base, ...over });

  it('Fehlalarm: einseitig etwa jeder vierzigste Lauf bei wahrem Effekt 0, sonst seltener', () => {
    for (const verdict of ['better', 'worse'] as const) {
      const zero = simulationInsight(fake({ verdict, effectiveEffect: 0, trueEffect: 0 }), 10);
      expect(zero.title).toBe('Fehlalarm');
      expect(zero.text).toContain('vierzigsten');
      expect(zero.text).not.toContain('zwanzigsten');
      const opposite = simulationInsight(fake({ verdict, effectiveEffect: verdict === 'better' ? -10 : 10, trueEffect: verdict === 'better' ? -10 : 10 }), 10);
      expect(opposite.title).toBe('Fehlalarm');
      expect(opposite.text).toContain('seltener');
      expect(opposite.text).not.toContain('zwanzigsten');
    }
  });

  it('Übersehen: höchstens etwa jeder fünfte Lauf', () => {
    const r = simulationInsight(fake({ verdict: 'none', effectiveEffect: 10, trueEffect: 10 }), 10);
    expect(r.title).toBe('Übersehen');
    expect(r.text).toContain('höchstens etwa jedem fünften Lauf');
  });
});

describe('Notizen je Quelle', () => {
  it('nennen Fehlerquellen nur, wenn sie an sind, und kennzeichnen erfundene Werte', () => {
    expect(sourceNotes('tool', [])).toHaveLength(1);
    expect(sourceNotes('tool', ['doubleEvent']).join(' ')).toContain('+100 %');
    expect(sourceNotes('ga4', [])[0]).toContain('−3 %');
    expect(sourceNotes('ga4', ['adblock']).join(' ')).toContain('−8 %');
    expect(sourceNotes('shop', ['flicker', 'beforeConsent'])).toHaveLength(3);
    // GA4 zählt ohne Einwilligung nicht mit: keine Behauptung, alle drei zählten die Verschobenen gleich.
    const consent = sourceNotes('shop', ['beforeConsent']).join(' ');
    expect(consent).not.toMatch(/alle drei Quellen zählen/i);
    expect(consent).toContain('SRM');
    for (const s of ['tool', 'ga4'] as const) for (const n of sourceNotes(s, ['doubleEvent', 'adblock'])) expect(n).toContain('erfunden');
  });
});
