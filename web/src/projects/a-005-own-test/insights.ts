import { formatPValue } from '../a-003-srm/srm';
import { formatDifference, formatNumber } from '../../learning/numbers';
import type { PlanInput, PlanResult } from './plan';
import { BASE_DEVIATION, FAULTS, FAULT_EFFECT, type Comparison, type Fault, type SimulationResult, type Verdict } from './simulate';

// Sätze der Demo als reine Logik, immer aus den gezeigten Werten gerechnet.
// insights.test.ts prüft sie über das ganze Planungsraster und alle Schalterstände.

/** „53.211“ */
export const formatCount = (v: number) => formatNumber(v);
/** Prozent mit höchstens einer Stelle: „3 %“, „2,5 %“ */
export const formatPercent = (v: number) => `${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }).format(v)} %`;
/** Rate aus Anteil mit zwei Stellen: 0.0312 → „3,12 %“ */
export const formatRate = (share: number) => `${formatNumber(share * 100, 2)} %`;
/** Effekt mit Vorzeichen: „+10 %“, „−5 %“, „0 %“ */
export function formatEffect(v: number): string {
  if (v === 0) return '0 %';
  return `${formatDifference(v, Number.isInteger(v) ? 0 : 1)} %`;
}
/** Abweichung zweier Quellen: „−3,0 %“, „+100,0 %“, „–“ ohne Bezug */
export function formatDeviation(c: Comparison): string {
  if (c.percent === null) return '–';
  const text = formatDifference(c.percent, 1);
  return `${/[1-9]/.test(text) ? text : '0,0'} %`;
}

export const VERDICT_WORD: Record<Comparison['verdict'], string> = { normal: 'normal', check: 'prüfen' };

/** „8 Wochen (56 Tage)“, „1 Woche (7 Tage)“ */
export function formatRuntime(plan: PlanResult): string {
  return `${formatCount(plan.weeks)} ${plan.weeks === 1 ? 'Woche' : 'Wochen'} (${formatCount(plan.days)} Tage)`;
}

export interface PlanStatus {
  kind: 'ok' | 'too-long' | 'too-short';
  title: string;
  text: string;
}

/** Status des Plans mit Satz; das Wort steht immer neben dem Icon. */
export function planStatus(input: PlanInput, plan: PlanResult): PlanStatus {
  const perDay = (input.visitsPerDay * input.share) / 100;
  const base = `Bei ${formatCount(perDay)} Besuchen am Tag im Test ist die Stichprobe nach ${formatCount(plan.rawDays)} ${plan.rawDays === 1 ? 'Tag' : 'Tagen'} erreicht.`;
  if (plan.warning === 'too-long') {
    return {
      kind: 'too-long',
      title: 'Über 8 Wochen',
      text: `${base} Das ist länger als acht Wochen. So lange ändert sich der Shop mit, und Cookies verfallen. Mehr Anteil im Test oder ein größerer MDE helfen.`,
    };
  }
  if (plan.warning === 'too-short') {
    return {
      kind: 'too-short',
      title: 'Kürzer als eine Woche',
      text: `${base} Lass ihn trotzdem eine ganze Woche laufen, damit jeder Wochentag einmal drin ist.`,
    };
  }
  return { kind: 'ok', title: 'Laufzeit passt', text: `${base} Aufgerundet auf ganze Wochen läuft der Test ${formatRuntime(plan)}.` };
}

/** Satz für die Live-Region nach einer Änderung im Planer. */
export function planAnnouncement(input: PlanInput, plan: PlanResult): string {
  return `${formatCount(plan.perVariant)} Besucher je Variante, Laufzeit ${formatRuntime(plan)}. ${planStatus(input, plan).title}.`;
}

const faultLabel = (f: Fault) => FAULTS.find((x) => x.id === f)!.label;

/** Warum eine Quelle vom Shop abweicht; erfundene Werte stehen als solche dabei. */
export function sourceNotes(source: 'shop' | 'tool' | 'ga4', faults: Fault[]): string[] {
  const has = (f: Fault) => faults.includes(f);
  const pct = (factor: number) => formatEffect(Math.round((factor - 1) * 1000) / 10);
  if (source === 'shop') {
    const notes = ['Bezugsquelle: Jede Bestellung ist mit ihrer Variante gespeichert.'];
    if (has('flicker')) notes.push('Flackern: Auch der Shop sieht nur den kleineren Effekt. Kein Abgleich deckt das auf.');
    if (has('beforeConsent'))
      notes.push(
        'Zuteilung vor Einwilligung: Die zusätzlichen A-Besucher fehlen in B, in der Summe zählt jede Quelle so viele wie vorher. GA4 fehlen Besucher ohne Einwilligung schon in der Grundabweichung. Der Abgleich bleibt deshalb ruhig, nur die SRM-Prüfung bemerkt es.',
      );
    return notes;
  }
  if (source === 'tool') {
    const notes = [`Grundabweichung: Wer geht, bevor das Skript geladen ist, fehlt hier (${pct(BASE_DEVIATION.tool.visitors)} Besucher, erfunden).`];
    if (has('doubleEvent')) notes.push(`Doppeltes Ereignis: Jeder Kauf zählt zweimal (${pct(FAULT_EFFECT.doubleEvent)} Bestellungen, erfunden).`);
    return notes;
  }
  const notes = [
    `Grundabweichung: GA4 grenzt Besuche anders ab und zählt ohne Einwilligung nicht mit (${pct(BASE_DEVIATION.ga4.visitors)} Besucher, ${pct(BASE_DEVIATION.ga4.orders)} Bestellungen, erfunden).`,
  ];
  if (has('adblock')) notes.push(`Adblocker: noch einmal ${pct(FAULT_EFFECT.adblock)} auf alles (erfunden).`);
  return notes;
}

export const VERDICT_TEXT: Record<Verdict, { title: string; icon: 'check' | 'cross' | 'info' }> = {
  broken: { title: 'Nicht auswerten: Aufteilung passt nicht', icon: 'cross' },
  better: { title: 'B ist besser', icon: 'check' },
  worse: { title: 'B ist schlechter', icon: 'cross' },
  none: { title: 'Kein Unterschied nachweisbar', icon: 'info' },
};

/** „+0,31 Prozentpunkte, 95-%-Intervall +0,12 bis +0,50“ */
export function intervalText(r: SimulationResult): string {
  const i = r.interval;
  if (!i) return 'Kein Intervall berechenbar.';
  const pp = (v: number) => formatDifference(v, 2);
  return `B − A: ${pp(i.difference)} Prozentpunkte, 95-%-Intervall ${pp(i.lower)} bis ${pp(i.upper)}`;
}

/** Gemessener Effekt im Werkzeug, relativ in Prozent. */
export function measuredEffect(r: SimulationResult): number {
  const rateA = r.tool.ordersA / r.tool.visitorsA;
  const rateB = r.tool.ordersB / r.tool.visitorsB;
  return rateA > 0 ? (rateB / rateA - 1) * 100 : 0;
}

/**
 * Wie oft ein Intervall bei 95 % Sicherheit auf einer bestimmten Seite von 0 liegt, obwohl der Effekt dort nicht ist:
 * einseitig 2,5 % bei wahrem Effekt 0, bei umgekehrtem Vorzeichen noch seltener.
 */
function falseAlarmRate(effectiveEffect: number): string {
  return effectiveEffect === 0
    ? 'Bei wahrem Effekt 0 passiert das bei 95 % Sicherheit in etwa jedem vierzigsten Lauf in diese Richtung.'
    : 'Bei wahrem Effekt 0 passiert das bei 95 % Sicherheit in etwa jedem vierzigsten Lauf in diese Richtung, bei einem Effekt in die Gegenrichtung noch seltener.';
}

/** Erkenntnis zum Lauf, nach Vorrang: kaputte Aufteilung, doppelte Zählung, Flackern, Adblocker, Ergebnis. */
export function simulationInsight(r: SimulationResult, mdeRel: number): { title: string; text: string } {
  const has = (f: Fault) => r.faults.includes(f);
  const invented = 'Effekte und Abweichungen sind erfunden.';

  if (r.verdict === 'broken') {
    const extra = r.tool.visitorsA - r.tool.visitorsB;
    const cause = has('beforeConsent')
      ? `Ursache hier: ${faultLabel('beforeConsent')}.`
      : 'Ohne eingeschaltete Fehlerquelle ist das ein seltener Fehlalarm; in echt würdest du trotzdem nach der Ursache suchen.';
    return {
      title: 'Erst die Aufteilung',
      text: `Die SRM-Prüfung schlägt an (p ${formatPValue(r.srm.pValue).startsWith('<') ? '' : '= '}${formatPValue(r.srm.pValue)}): A hat ${formatCount(Math.abs(extra))} Besucher ${extra >= 0 ? 'mehr' : 'weniger'} als B. Das Ergebnis wird nicht gelesen, wie gut es auch aussieht. ${cause} ${invented}`,
    };
  }
  if (has('doubleEvent')) {
    return {
      title: 'Abgleich mit dem Shop',
      text: `Das Werkzeug zählt ${formatCount(r.tool.ordersA + r.tool.ordersB)} Bestellungen, der Shop ${formatCount(r.shop.ordersA + r.shop.ordersB)}. Jede Kaufrate im Bericht ist doppelt so hoch wie in echt, und das Intervall wird breiter. Erst der Abgleich mit dem Shop zeigt das. ${invented}`,
    };
  }
  if (has('flicker') && r.trueEffect !== 0) {
    // Flackern selbst verschiebt keine Quelle; reißt eine trotzdem die Schwelle, sagt der Satz das.
    const ga4 = r.reconcile.ga4;
    const ga4Off = ga4.visitors.verdict === 'check' || ga4.orders.verdict === 'check';
    const toolOff = r.reconcile.tool.visitors.verdict === 'check' || r.reconcile.tool.orders.verdict === 'check';
    const reconcile =
      !ga4Off && !toolOff
        ? 'Das Flackern trifft alle drei Quellen gleich, der Abgleich bleibt unauffällig.'
        : `Das Flackern trifft alle drei Quellen gleich und fällt im Abgleich nicht auf; ${
            ga4Off
              ? `dass GA4 bei den Besuchern um ${formatDeviation(ga4.visitors)} abweicht, kommt vom Adblocker.`
              : 'die Abweichung im Werkzeug hat eine andere Ursache.'
          }`;
    return {
      title: 'Flackern verwässert',
      text: `Eingestellt sind ${formatEffect(r.trueEffect)}, bei den Besuchern kommen nur ${formatEffect(r.effectiveEffect)} an, weil ein Teil in B die alten Bilder sieht. ${reconcile} Der Test unterschätzt die Idee. ${invented}`,
    };
  }
  if (has('adblock')) {
    const dev = r.reconcile.ga4.visitors;
    return {
      title: 'Abgleich mit dem Shop',
      text: `GA4 weicht bei den Besuchern um ${formatDeviation(dev)} vom Shop ab, mehr als die Faustregel von 5 % zulässt. Das Urteil aus dem Werkzeug ist davon nicht betroffen; wer in GA4 auswertet, sieht weniger, und wenn der Blocker eine Variante stärker trifft, auch ein falsches Ergebnis. ${invented}`,
    };
  }
  const effect = formatEffect(r.effectiveEffect);
  const mde = formatEffect(mdeRel);
  if (r.verdict === 'better') {
    return r.effectiveEffect > 0
      ? { title: 'Effekt gefunden', text: `Der wahre Effekt ist ${effect}, das Intervall liegt ganz über 0: Der Test findet ihn. ${invented}` }
      : { title: 'Fehlalarm', text: `Der wahre Effekt ist ${effect}, trotzdem liegt das Intervall über 0. ${falseAlarmRate(r.effectiveEffect)} ${invented}` };
  }
  if (r.verdict === 'worse') {
    return r.effectiveEffect < 0
      ? { title: 'Schaden erkannt', text: `Der wahre Effekt ist ${effect}, das Intervall liegt ganz unter 0: Die neuen Bilder schaden, und der Test zeigt es. ${invented}` }
      : { title: 'Fehlalarm', text: `Der wahre Effekt ist ${effect}, trotzdem liegt das Intervall unter 0. ${falseAlarmRate(r.effectiveEffect)} ${invented}` };
  }
  if (r.effectiveEffect === 0) {
    return { title: 'Richtig: nichts gefunden', text: `Der wahre Effekt ist 0 %, das Intervall schließt 0 ein. Kein Unterschied ist hier die richtige Antwort. ${invented}` };
  }
  return Math.abs(r.effectiveEffect) < mdeRel
    ? {
        title: 'Zu klein für diesen Test',
        text: `Der wahre Effekt ist ${effect}, geplant war ein Test für mindestens ${mde}. Kleinere Effekte übersieht er oft; das Intervall schließt 0 ein. ${invented}`,
      }
    : {
        title: 'Übersehen',
        text: `Der wahre Effekt ist ${effect} und damit mindestens so groß wie die geplanten ${mde}, trotzdem schließt das Intervall 0 ein. Bei mindestens 80 % Power passiert das in höchstens etwa jedem fünften Lauf. Länger laufen lassen ist danach keine Lösung, das wäre Peeking. ${invented}`,
      };
}

/** Satz für die Live-Region nach einer Änderung im Simulator. */
export function simulationAnnouncement(r: SimulationResult, mdeRel: number): string {
  return `${VERDICT_TEXT[r.verdict].title}. ${simulationInsight(r, mdeRel).title}.`;
}
