import { describe, expect, it } from 'vitest';
import { MESSAGES, STRATEGIES, evaluate, type RunOptions, type Strategy } from '../../ai/structuredOutput';
import { OUTCOME_WORD, announcement, insightFor, outcomeOf, runAll } from './insights';

const OPTIONS: Record<string, RunOptions> = {
  OFF: { repair: false, retry: false },
  REPAIR: { repair: true, retry: false },
  RETRY: { repair: false, retry: true },
  BOTH: { repair: true, retry: true },
};
const count = (strategy: Strategy, options: RunOptions) => {
  const out = runAll(strategy, options).map(outcomeOf);
  return [out.filter((o) => o === 'correct').length, out.filter((o) => o === 'wrongContent').length, out.filter((o) => o === 'invalid').length];
};

describe('AI-001 Ergebnis je Anfrage', () => {
  it('die drei Ergebnisse decken sich mit evaluate()', () => {
    for (const { id } of STRATEGIES) {
      for (const options of Object.values(OPTIONS)) {
        const e = evaluate(id, options);
        expect(count(id, options), `${id} ${JSON.stringify(options)}`).toEqual([e.correct, e.valid - e.correct, e.total - e.valid]);
      }
    }
  });

  it('Wörter für jedes Ergebnis', () => {
    expect(OUTCOME_WORD).toEqual({ correct: 'gültig und richtig', wrongContent: 'gültig, Inhalt falsch', invalid: 'ungültig' });
  });

  it('runAll läuft über alle 20 Anfragen in ihrer Reihenfolge', () => {
    expect(runAll('format', OPTIONS.OFF!).map((r) => r.message.id)).toEqual(MESSAGES.map((m) => m.id));
    expect(MESSAGES).toHaveLength(20);
  });
});

describe('AI-001 Sätze der Demo', () => {
  it('Ansage nach dem Umschalten', () => {
    expect(announcement('format', OPTIONS.OFF!)).toBe('Format im Prompt, Reparatur aus, Nachfrage aus: 9 von 20 gültig, 8 richtig, 20 Aufrufe.');
    expect(announcement('format', OPTIONS.BOTH!)).toBe('Format im Prompt, Reparatur an, Nachfrage an: 19 von 20 gültig, 18 richtig, 25 Aufrufe.');
    expect(announcement('schema', OPTIONS.RETRY!)).toBe('Schema erzwungen, Reparatur aus, Nachfrage an: 20 von 20 gültig, 18 richtig, 20 Aufrufe.');
    expect(announcement('free', OPTIONS.RETRY!)).toBe('Freitext, Reparatur aus, Nachfrage an: 0 von 20 gültig, 0 richtig, 40 Aufrufe.');
  });

  it('Freitext: mit und ohne Nachfrage', () => {
    expect(insightFor('free', OPTIONS.OFF!)).toBe(
      'Ohne Format kennt das Modell weder die Feldnamen noch die erlaubten Werte: 0 von 20 Antworten bestehen das Schema. ' +
        'Eine Reparatur kann nichts retten, was nie im richtigen Format war.',
    );
    expect(insightFor('free', OPTIONS.BOTH!)).toContain('Die Nachfrage nennt die Fehler, aber nicht das Format, und kostet 40 statt 20 Aufrufe.');
  });

  it('Format im Prompt: alle vier Kombinationen', () => {
    expect(insightFor('format', OPTIONS.OFF!)).toBe(
      'Auf Anhieb gültig: 9 von 20. Am Ende gültig: 9, davon richtig: 8, mit 20 Aufrufen. ' +
        'Schon ein Codeblock oder ein Satz vor dem Objekt lässt JSON.parse scheitern. Schalte Reparatur und Nachfrage ein und vergleiche.',
    );
    expect(insightFor('format', OPTIONS.REPAIR!)).toBe(
      'Auf Anhieb gültig: 15 von 20. Am Ende gültig: 15, davon richtig: 14, mit 20 Aufrufen. ' +
        'Die Reparatur rettet Codeblock, Text drumherum und Komma. Gegen falschen Typ, fehlendes oder fremdes Feld, unerlaubten Wert und Abbruch hilft sie nicht: ' +
        'Anfragen 3, 5, 10, 12 und 20 bleiben ungültig.',
    );
    expect(insightFor('format', OPTIONS.RETRY!)).toBe(
      'Auf Anhieb gültig: 9 von 20. Am Ende gültig: 19, davon richtig: 18, mit 31 Aufrufen. ' +
        'Anfrage 10 bleibt ungültig: Für den Gutschein passt keine erlaubte Kategorie, also kommt auch nachgefragt ein unerlaubter Wert. ' +
        'Mit Reparatur bräuchte es weniger Aufrufe.',
    );
    expect(insightFor('format', OPTIONS.BOTH!)).toBe(
      'Auf Anhieb gültig: 15 von 20. Am Ende gültig: 19, davon richtig: 18, mit 25 Aufrufen. ' +
        'Anfrage 10 bleibt ungültig: Für den Gutschein passt keine erlaubte Kategorie, also kommt auch nachgefragt ein unerlaubter Wert. ' +
        'Die Reparatur spart hier Aufrufe, weil reine Syntaxfehler gar nicht erst nachgefragt werden.',
    );
  });

  it('Schema erzwungen: gleich mit jeder Einstellung', () => {
    const expected =
      'Alle 20 Antworten passen zum Schema, richtig sind 18. Anfragen 9 und 10 sind gültig, aber falsch eingeordnet. ' +
      'Das Schema sichert die Form, nicht den Inhalt; Reparatur und Nachfrage ändern hier nichts.';
    for (const options of Object.values(OPTIONS)) expect(insightFor('schema', options)).toBe(expected);
  });
});
