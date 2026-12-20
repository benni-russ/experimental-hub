import { calculateSampleSize } from '../a-001-mde/sampleSize';

// Schritt 2 „Planen“: Stichprobe aus A-001 (sampleSize.ts), Laufzeit in ganzen Wochen.
// Alle Eingaben kommen aus einem festen Raster, damit sich jede Anzeige über alle Stände testen lässt.

export interface PlanInput {
  /** Basisrate in Prozent, z. B. 3 */
  baseRate: number;
  /** kleinster Effekt, den der Test erkennen soll, relativ in Prozent, z. B. 10 */
  mdeRel: number;
  /** Besuche pro Tag auf der getesteten Seite */
  visitsPerDay: number;
  /** Anteil der Besuche im Test, in Prozent */
  share: number;
}

export type PlanWarning = 'too-short' | 'too-long';

export interface PlanResult {
  /** nötige Besucher je Variante */
  perVariant: number;
  /** nötige Besucher in beiden Varianten */
  total: number;
  /** Tage, bis die Stichprobe erreicht ist */
  rawDays: number;
  /** Laufzeit, auf ganze Wochen aufgerundet */
  days: number;
  weeks: number;
  /** Besucher, die in der ganzen Laufzeit in den Test kommen */
  visitors: number;
  warning: PlanWarning | null;
}

/** Signifikanzniveau und Power wie in A-001. */
export const ALPHA = 0.05;
export const POWER = 0.8;
/** Ab hier warnt der Planer: mehr als acht Wochen. */
export const MAX_DAYS = 56;
/** Darunter warnt der Planer: weniger als eine Woche nötig. */
export const MIN_DAYS = 7;

const range = (from: number, to: number, step: number) =>
  Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => Math.round((from + i * step) * 10) / 10);

export const PLAN_GRID = {
  baseRate: range(1, 10, 0.5),
  mdeRel: range(5, 30, 5),
  visitsPerDay: [500, 1000, 2000, 5000, 10000, 20000],
  share: range(10, 100, 10),
  /** wahrer Effekt im Simulator, relativ in Prozent */
  trueEffect: range(-10, 20, 5),
  /** alle Kombinationen der vier Planungswerte */
  *all(): Generator<PlanInput> {
    for (const baseRate of this.baseRate)
      for (const mdeRel of this.mdeRel)
        for (const visitsPerDay of this.visitsPerDay)
          for (const share of this.share) yield { baseRate, mdeRel, visitsPerDay, share };
  },
};

/** Das Beispiel aus dem Shop: neue Produktbilder auf der Produktseite P01. */
export const EXAMPLE_PLAN: PlanInput = { baseRate: 3, mdeRel: 10, visitsPerDay: 2000, share: 100 };

/**
 * Laufzeit in Tagen, auf ganze Wochen aufgerundet. `share` ist der Anteil als Bruch (0,5 = 50 %).
 * Ohne Besucher im Test: Infinity.
 */
export function testDays(perVariant: number, visitsPerDay: number, share: number): number {
  const perDay = visitsPerDay * share;
  if (!(perDay > 0)) return Infinity;
  const days = Math.ceil((perVariant * 2) / perDay);
  return Math.max(1, Math.ceil(days / 7)) * 7;
}

/** Plan für einen Test mit zwei gleich großen Gruppen; ungültige Eingaben → null. */
export function planTest(input: PlanInput): PlanResult | null {
  const { baseRate, mdeRel, visitsPerDay, share } = input;
  if (!(visitsPerDay > 0) || !(share > 0) || share > 100 || !(mdeRel > 0)) return null;
  const sample = calculateSampleSize({ baseline: baseRate, mde: (baseRate * mdeRel) / 100, alpha: ALPHA, power: POWER });
  if (!sample) return null;

  const perDay = (visitsPerDay * share) / 100;
  const rawDays = Math.ceil(sample.total / perDay);
  const days = Math.max(1, Math.ceil(rawDays / 7)) * 7;
  const warning: PlanWarning | null = days > MAX_DAYS ? 'too-long' : rawDays < MIN_DAYS ? 'too-short' : null;
  return {
    perVariant: sample.perVariant,
    total: sample.total,
    rawDays,
    days,
    weeks: days / 7,
    visitors: Math.round(days * perDay),
    warning,
  };
}
