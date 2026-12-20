import {
  MESSAGES,
  STRATEGIES,
  TICKET_SCHEMA,
  evaluate,
  runMessage,
  type MessageRun,
  type RunOptions,
  type Strategy,
} from '../../ai/structuredOutput';

// Was die Demo aus dem Kern ableitet: Ergebnis je Anfrage, Sätze für Live-Region und Erkenntnis.
// Jede Zahl in diesen Sätzen kommt aus evaluate() oder runMessage().

/** Das Schema, wie Demo und Erklärung es zeigen: genau das, wogegen geprüft wird. */
export const SCHEMA_TEXT = JSON.stringify(TICKET_SCHEMA, null, 2);

export type Outcome = 'correct' | 'wrongContent' | 'invalid';

export const OUTCOME_WORD: Record<Outcome, string> = {
  correct: 'gültig und richtig',
  wrongContent: 'gültig, Inhalt falsch',
  invalid: 'ungültig',
};

/** Kurzform unter der Nummer in der Übersicht. */
export const OUTCOME_SHORT: Record<Outcome, string> = {
  correct: 'richtig',
  wrongContent: 'Inhalt falsch',
  invalid: 'ungültig',
};

export function outcomeOf(run: MessageRun): Outcome {
  if (!run.valid) return 'invalid';
  return run.correct ? 'correct' : 'wrongContent';
}

export const strategyLabel = (s: Strategy) => STRATEGIES.find((x) => x.id === s)!.label;

export function runAll(strategy: Strategy, options: RunOptions): MessageRun[] {
  return MESSAGES.map((m) => runMessage(m, strategy, options));
}

const onOff = (on: boolean) => (on ? 'an' : 'aus');

/** Für die Live-Region nach jedem Umschalten. */
export function announcement(strategy: Strategy, options: RunOptions): string {
  const e = evaluate(strategy, options);
  return (
    `${strategyLabel(strategy)}, Reparatur ${onOff(options.repair)}, Nachfrage ${onOff(options.retry)}: ` +
    `${e.valid} von ${e.total} gültig, ${e.correct} richtig, ${e.calls} Aufrufe.`
  );
}

const list = (ids: number[]) => (ids.length === 1 ? `${ids[0]}` : `${ids.slice(0, -1).join(', ')} und ${ids[ids.length - 1]}`);
/** „Anfrage 10 ist“ oder „Anfragen 9 und 10 sind“. */
const requests = (ids: number[], one: string, many: string) => (ids.length === 1 ? `Anfrage ${list(ids)} ${one}` : `Anfragen ${list(ids)} ${many}`);

/** Die Erkenntnis zur aktuellen Einstellung, mit den Zahlen, die die Tabelle zeigt. */
export function insightFor(strategy: Strategy, options: RunOptions): string {
  const e = evaluate(strategy, options);
  const runs = runAll(strategy, options);
  const invalid = runs.filter((r) => !r.valid).map((r) => r.message.id);
  const wrong = runs.filter((r) => r.valid && !r.correct).map((r) => r.message.id);

  if (strategy === 'free') {
    return (
      `Ohne Format kennt das Modell weder die Feldnamen noch die erlaubten Werte: ${e.valid} von ${e.total} Antworten bestehen das Schema. ` +
      (options.retry
        ? `Die Nachfrage nennt die Fehler, aber nicht das Format, und kostet ${e.calls} statt ${e.total} Aufrufe.`
        : 'Eine Reparatur kann nichts retten, was nie im richtigen Format war.')
    );
  }

  if (strategy === 'schema') {
    return (
      `Alle ${e.valid} Antworten passen zum Schema, richtig sind ${e.correct}. ${requests(wrong, 'ist', 'sind')} gültig, aber falsch eingeordnet. ` +
      'Das Schema sichert die Form, nicht den Inhalt; Reparatur und Nachfrage ändern hier nichts.'
    );
  }

  const head = `Auf Anhieb gültig: ${e.firstTry} von ${e.total}. Am Ende gültig: ${e.valid}, davon richtig: ${e.correct}, mit ${e.calls} Aufrufen.`;
  if (!options.repair && !options.retry) {
    return `${head} Schon ein Codeblock oder ein Satz vor dem Objekt lässt JSON.parse scheitern. Schalte Reparatur und Nachfrage ein und vergleiche.`;
  }
  if (!options.retry) {
    return (
      `${head} Die Reparatur rettet Codeblock, Text drumherum und Komma. Gegen falschen Typ, fehlendes oder fremdes Feld, ` +
      `unerlaubten Wert und Abbruch hilft sie nicht: ${requests(invalid, 'bleibt', 'bleiben')} ungültig.`
    );
  }
  return (
    `${head} ${requests(invalid, 'bleibt', 'bleiben')} ungültig: Für den Gutschein passt keine erlaubte Kategorie, also kommt auch nachgefragt ein unerlaubter Wert. ` +
    (options.repair ? 'Die Reparatur spart hier Aufrufe, weil reine Syntaxfehler gar nicht erst nachgefragt werden.' : 'Mit Reparatur bräuchte es weniger Aufrufe.')
  );
}
