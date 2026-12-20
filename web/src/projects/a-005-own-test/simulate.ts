import { srmTest, type SrmResult } from '../a-003-srm/srm';
import { differenceInterval, type DifferenceInterval } from '../../stats/proportions';
import { binomial, createRandom } from '../../stats/random';
import { planTest, type PlanInput, type PlanResult } from './plan';

// Schritt 4 „Simulieren und auswerten“: ein Testlauf aus festem Startwert, gezählt von drei Quellen.
// Der Shop ist die Wahrheit (jede Bestellung mit ihrer Variante). Werkzeug und GA4 zählen daraus mit
// festen, erfundenen Abweichungen; eingeschaltete Fehlerquellen verschieben sie weiter.
// Alle Effekte und Abweichungen hier sind erfunden und keine Branchenwerte.

export type Fault = 'flicker' | 'beforeConsent' | 'doubleEvent' | 'adblock';
export type Source = 'shop' | 'tool' | 'ga4';

export interface SourceCounts {
  visitorsA: number;
  visitorsB: number;
  ordersA: number;
  ordersB: number;
}

/** Die Stufen der Anbindung aus Schritt 3, je mit ihrer typischen Fehlerquelle. */
export const STAGES: { id: string; label: string; detail: string; faults: Fault[] }[] = [
  { id: 'load', label: 'Seite lädt', detail: 'Der Shop liefert die Produktseite P01 aus.', faults: [] },
  { id: 'script', label: 'Skript des Testwerkzeugs', detail: 'Ein Skript im Browser lädt und fragt, ob ein Test läuft.', faults: [] },
  { id: 'assign', label: 'Zuteilung A/B', detail: 'Das Skript würfelt A oder B und merkt sich die Wahl.', faults: ['beforeConsent'] },
  { id: 'render', label: 'Ausspielung', detail: 'In B tauscht das Skript die Produktbilder aus.', faults: ['flicker'] },
  { id: 'events', label: 'Ereignis an GA4 und Werkzeug', detail: 'Ein Kauf meldet sich bei beiden mit der Variante.', faults: ['doubleEvent', 'adblock'] },
  { id: 'order', label: 'Bestellung im Shop', detail: 'Der Shop speichert die Bestellung mit ihrer Variante.', faults: [] },
];

export const FAULTS: { id: Fault; label: string; description: string; affects: Source[] }[] = [
  {
    id: 'flicker',
    label: 'Flackern',
    description: 'In B erscheinen kurz die alten Bilder, bevor das Skript sie tauscht. Ein Teil sieht so beide Fassungen.',
    affects: ['shop', 'tool', 'ga4'],
  },
  {
    id: 'beforeConsent',
    label: 'Zuteilung vor Einwilligung',
    description: 'Das Skript teilt zu, bevor die Einwilligung da ist. Wer noch nicht zugestimmt hat, bekommt fest die alte Seite und zählt als A.',
    affects: ['shop', 'tool', 'ga4'],
  },
  {
    id: 'doubleEvent',
    label: 'Doppeltes Ereignis',
    description: 'Die Bestellbestätigung meldet jeden Kauf zweimal an das Werkzeug, etwa beim Neuladen der Seite.',
    affects: ['tool'],
  },
  {
    id: 'adblock',
    label: 'Ereignis fehlt bei Adblocker',
    description: 'Ein Werbeblocker unterdrückt die Meldung an GA4. In dieser Simulation trifft er nur GA4.',
    affects: ['ga4'],
  },
];

/** Erfundene Grundabweichung ohne Fehlerquelle: Faktor auf die Zählung des Shops. */
export const BASE_DEVIATION = {
  /** Wer geht, bevor das Skript geladen ist, fehlt im Werkzeug; gekauft hat er nicht. */
  tool: { visitors: 0.99, orders: 1 },
  /** GA4 grenzt Besuche anders ab und zählt ohne Einwilligung nicht mit. */
  ga4: { visitors: 0.97, orders: 0.98 },
} as const;

/** Erfundene Stärke der Fehlerquellen. */
export const FAULT_EFFECT = {
  /** Anteil des wahren Effekts, der bei Flackern übrig bleibt */
  flicker: 0.5,
  /** Anteil der B-Besucher, die ohne Einwilligung als A laufen */
  beforeConsent: 0.1,
  /** Faktor auf die Bestellungen im Werkzeug */
  doubleEvent: 2,
  /** Faktor auf alles in GA4 */
  adblock: 0.92,
} as const;

/** Faustregel dieses Hubs, keine Branchenzahl: bis 5 % Abweichung zwischen zwei Quellen ist normal. */
export const TOLERANCE_PERCENT = 5;

/** Feste Startwerte für „Nächster Lauf“. */
export const SEEDS = [11, 23, 37, 41, 59] as const;

export interface Comparison {
  /** Abweichung zur Bezugsquelle in Prozent; null, wenn die Bezugsquelle 0 zählt und die andere nicht */
  percent: number | null;
  verdict: 'normal' | 'check';
}

/** Abweichung von `other` gegenüber `reference` in Prozent mit Urteil nach der Faustregel. */
export function compareSources(reference: number, other: number): Comparison {
  if (reference <= 0) return other === reference ? { percent: 0, verdict: 'normal' } : { percent: null, verdict: 'check' };
  const percent = ((other - reference) / reference) * 100;
  return { percent, verdict: Math.abs(percent) <= TOLERANCE_PERCENT ? 'normal' : 'check' };
}

export type Verdict = 'broken' | 'better' | 'worse' | 'none';

export interface SimulationResult {
  plan: PlanResult;
  /** relativ in Prozent, wie eingestellt */
  trueEffect: number;
  /** relativ in Prozent, wie er bei den Besuchern in B ankommt (Flackern halbiert ihn) */
  effectiveEffect: number;
  faults: Fault[];
  shop: SourceCounts;
  tool: SourceCounts;
  ga4: SourceCounts;
  /** Werkzeug und GA4 gegen den Shop, je Besucher und Bestellungen über beide Varianten */
  reconcile: Record<'tool' | 'ga4', { visitors: Comparison; orders: Comparison }>;
  /** SRM-Prüfung auf den Zahlen des Werkzeugs (geplant 50/50) */
  srm: SrmResult;
  /** 95-%-Intervall des Unterschieds B − A in Prozentpunkten, aus den Zahlen des Werkzeugs */
  interval: DifferenceInterval | null;
  verdict: Verdict;
}

const scale = (c: SourceCounts, visitors: number, orders: number): SourceCounts => ({
  visitorsA: Math.round(c.visitorsA * visitors),
  visitorsB: Math.round(c.visitorsB * visitors),
  ordersA: Math.round(c.ordersA * orders),
  ordersB: Math.round(c.ordersB * orders),
});

const sum = (c: SourceCounts) => ({ visitors: c.visitorsA + c.visitorsB, orders: c.ordersA + c.ordersB });

function reconcileWith(shop: SourceCounts, other: SourceCounts) {
  const a = sum(shop);
  const b = sum(other);
  return { visitors: compareSources(a.visitors, b.visitors), orders: compareSources(a.orders, b.orders) };
}

/**
 * Ein Testlauf über die geplante Laufzeit (Besucher = Laufzeit · Besucher im Test pro Tag).
 * Getrennte Zufallsfolgen für Zuteilung, Einwilligung und Käufe, damit ein Schalter die übrigen
 * Zahlen möglichst wenig verschiebt. Ungültiger Plan → null.
 */
export function simulateTest(input: PlanInput, trueEffectRel: number, faults: Fault[], seed: number): SimulationResult | null {
  const plan = planTest(input);
  if (!plan) return null;
  const has = (f: Fault) => faults.includes(f);

  const assignRng = createRandom(seed);
  const consentRng = createRandom(seed + 1);
  const orderRng = createRandom(seed + 2);

  const assignedA = binomial(assignRng, plan.visitors, 0.5);
  const assignedB = plan.visitors - assignedA;
  const moved = has('beforeConsent') ? binomial(consentRng, assignedB, FAULT_EFFECT.beforeConsent) : 0;
  const visitorsA = assignedA + moved;
  const visitorsB = assignedB - moved;

  const effectiveEffect = has('flicker') ? trueEffectRel * FAULT_EFFECT.flicker : trueEffectRel;
  const rateA = input.baseRate / 100;
  const rateB = Math.min(1, Math.max(0, rateA * (1 + effectiveEffect / 100)));
  const shop: SourceCounts = {
    visitorsA,
    visitorsB,
    ordersA: binomial(orderRng, visitorsA, rateA),
    ordersB: binomial(orderRng, visitorsB, rateB),
  };

  const tool = scale(shop, BASE_DEVIATION.tool.visitors, BASE_DEVIATION.tool.orders * (has('doubleEvent') ? FAULT_EFFECT.doubleEvent : 1));
  const adblock = has('adblock') ? FAULT_EFFECT.adblock : 1;
  const ga4 = scale(shop, BASE_DEVIATION.ga4.visitors * adblock, BASE_DEVIATION.ga4.orders * adblock);

  // Die Eingaben sind hier immer gültig: ganze Zahlen, beide Gruppen besetzt.
  const srm = srmTest({ visitorsA: tool.visitorsA, visitorsB: tool.visitorsB, plannedShareA: 50 })!;
  const interval = differenceInterval(
    { visitorsA: tool.visitorsA, conversionsA: tool.ordersA, visitorsB: tool.visitorsB, conversionsB: tool.ordersB },
    0.95,
  );
  const verdict: Verdict = srm.mismatch
    ? 'broken'
    : !interval
      ? 'none'
      : interval.lower > 0
        ? 'better'
        : interval.upper < 0
          ? 'worse'
          : 'none';

  return {
    plan,
    trueEffect: trueEffectRel,
    effectiveEffect,
    faults: [...faults],
    shop,
    tool,
    ga4,
    reconcile: { tool: reconcileWith(shop, tool), ga4: reconcileWith(shop, ga4) },
    srm,
    interval,
    verdict,
  };
}
