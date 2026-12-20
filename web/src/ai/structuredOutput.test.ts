import { describe, expect, it } from 'vitest';
import { validate } from './jsonSchema';
import {
  MAX_ATTEMPTS,
  MESSAGES,
  OUTPUT_LIMIT,
  STRATEGIES,
  TICKET_SCHEMA,
  evaluate,
  faultFor,
  modelAnswer,
  parse,
  render,
  repair,
  runMessage,
  stillInvalidShare,
  type Fault,
  type RunOptions,
  type Strategy,
} from './structuredOutput';

const OFF: RunOptions = { repair: false, retry: false };
const REPAIR: RunOptions = { repair: true, retry: false };
const RETRY: RunOptions = { repair: false, retry: true };
const BOTH: RunOptions = { repair: true, retry: true };
const byId = (id: number) => MESSAGES.find((m) => m.id === id)!;
const count = (faults: Fault[]) => faults.reduce<Record<string, number>>((acc, f) => ({ ...acc, [f]: (acc[f] ?? 0) + 1 }), {});

describe('Testmenge', () => {
  it('20 Anfragen mit IDs 1 bis 20, jede Erwartung passt zum Schema', () => {
    expect(MESSAGES.map((m) => m.id)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    for (const m of MESSAGES) expect(validate(m.expected, TICKET_SCHEMA), `Anfrage ${m.id}`).toEqual([]);
  });

  it('jede Bestellnummer in der Erwartung steht so im Text, ohne Nummer auch keine im Text', () => {
    for (const m of MESSAGES) {
      if (m.expected.orderId) expect(m.text).toContain(m.expected.orderId);
      else expect(m.text).not.toMatch(/\d{6}/);
    }
  });

  it('alle vier Kategorien und drei Stimmungen kommen vor', () => {
    expect(new Set(MESSAGES.map((m) => m.expected.category)).size).toBe(4);
    expect(new Set(MESSAGES.map((m) => m.expected.sentiment)).size).toBe(3);
  });

  it('Verteilung der ersten Antworten: Freitext und Format im Prompt', () => {
    expect(count(MESSAGES.map((m) => m.free))).toEqual({ prose: 14, ownKeysWrapped: 6 });
    expect(count(MESSAGES.map((m) => m.format))).toEqual({
      ok: 9,
      fence: 3,
      wrapped: 2,
      trailingComma: 1,
      wrongType: 1,
      missingField: 1,
      badEnum: 1,
      extraField: 1,
      truncated: 1,
    });
  });

  it('inhaltlich daneben liegt das Modell nur bei 9 (Umtausch) und 10 (Gutschein)', () => {
    expect(MESSAGES.filter((m) => m.slip).map((m) => m.id)).toEqual([9, 10]);
    expect(modelAnswer(byId(9)).category).toBe('product');
    expect(byId(9).expected.category).toBe('return');
  });
});

describe('Rohantworten', () => {
  it('sauberes JSON entspricht der Antwort des Modells', () => {
    for (const m of MESSAGES) expect(JSON.parse(render(m, 'ok'))).toEqual(modelAnswer(m));
  });

  it('jede Abweichung außer ok, wrongType, missingField, extraField, badEnum und den Freitext-Werten scheitert an JSON.parse', () => {
    const m = byId(1);
    for (const f of ['fence', 'wrapped', 'trailingComma', 'truncated', 'prose', 'ownKeysWrapped'] as Fault[]) {
      expect(parse(render(m, f)).ok, f).toBe(false);
    }
    for (const f of ['ok', 'wrongType', 'missingField', 'extraField', 'badEnum', 'ownKeys', 'germanValues'] as Fault[]) {
      expect(parse(render(m, f)).ok, f).toBe(true);
    }
  });

  it('die abgebrochene Antwort ist genau so lang wie das Limit und endet mitten im Feld reason', () => {
    const raw = render(byId(20), 'truncated');
    expect(raw).toHaveLength(OUTPUT_LIMIT);
    expect(raw).toContain('"reason": "');
    expect(raw.endsWith('}')).toBe(false);
    expect(render(byId(20), 'ok').length).toBeLessThan(OUTPUT_LIMIT);
  });

  it('Schemaverstöße der parsebaren Abweichungen', () => {
    const errors = (f: Fault, id = 3) => validate(JSON.parse(render(byId(id), f)), TICKET_SCHEMA);
    expect(errors('wrongType')).toEqual([{ path: '/urgent', message: 'erwartet boolean, bekommen string "ja"' }]);
    expect(errors('missingField', 5)).toEqual([{ path: '/orderId', message: 'Pflichtfeld fehlt' }]);
    expect(errors('extraField', 12)).toEqual([{ path: '/note', message: 'Feld ist im Schema nicht vorgesehen' }]);
    expect(errors('badEnum', 10)).toEqual([
      { path: '/category', message: '"voucher" ist nicht erlaubt; erlaubt sind shipping, return, payment, product' },
    ]);
    expect(errors('ownKeys', 2).map((e) => e.path)).toEqual([
      '/category',
      '/sentiment',
      '/orderId',
      '/urgent',
      '/Kategorie',
      '/Stimmung',
      '/Bestellnummer',
      '/dringend',
    ]);
    expect(errors('germanValues', 2).map((e) => e.path)).toEqual(['/category']);
    expect(errors('germanValues', 5).map((e) => e.path)).toEqual(['/category', '/sentiment']);
  });
});

describe('Reparatur', () => {
  it('Codeblock, Text drumherum und Komma am Ende werden repariert', () => {
    const m = byId(2);
    expect(repair(render(m, 'fence'))).toEqual({ text: render(m, 'ok'), steps: ['fence'] });
    expect(repair(render(m, 'wrapped'))).toEqual({ text: render(m, 'ok'), steps: ['trim'] });
    expect(repair(render(m, 'trailingComma'))).toEqual({ text: render(m, 'ok'), steps: ['comma'] });
    expect(repair(render(m, 'ok'))).toEqual({ text: render(m, 'ok'), steps: [] });
  });

  it('Fließtext und Abbruch bleiben, wie sie sind; Inhalte werden nie verändert', () => {
    for (const f of ['prose', 'truncated'] as Fault[]) {
      const raw = render(byId(20), f);
      expect(repair(raw)).toEqual({ text: raw, steps: [] });
    }
    for (const f of ['wrongType', 'missingField', 'extraField', 'badEnum'] as Fault[]) {
      const raw = render(byId(3), f);
      expect(repair(raw).text, f).toBe(raw);
    }
  });

  it('Codeblock ohne Sprachangabe und Kommas in verschachtelten Listen', () => {
    expect(repair('```\n{"a": [1, 2,],}\n```')).toEqual({ text: '{"a": [1, 2]}', steps: ['fence', 'comma'] });
  });
});

describe('Kette je Anfrage', () => {
  it('Format im Prompt, Anfrage 3: falscher Typ, Nachfrage nennt den Fehler, zweiter Versuch gültig', () => {
    const run = runMessage(byId(3), 'format', RETRY);
    expect(run.attempts.map((a) => a.fault)).toEqual(['wrongType', 'ok']);
    expect(run.attempts[0]!.failedAt).toBe('schema');
    expect(run.attempts[1]!.feedback).toContain('/urgent: erwartet boolean, bekommen string "ja"');
    expect(run.valid).toBe(true);
    expect(run.correct).toBe(true);
  });

  it('Anfrage 10: ohne Bindung bleibt „voucher“ auch nach der Nachfrage, mit Bindung gültig, aber falsch', () => {
    const format = runMessage(byId(10), 'format', BOTH);
    expect(format.attempts.map((a) => a.fault)).toEqual(['badEnum', 'badEnum']);
    expect(format.valid).toBe(false);
    expect(format.wrongFields).toEqual([]);
    const schema = runMessage(byId(10), 'schema', BOTH);
    expect(schema.attempts).toHaveLength(1);
    expect(schema.valid).toBe(true);
    expect(schema.wrongFields).toEqual(['category']);
    expect(schema.correct).toBe(false);
  });

  it('Anfrage 20: Abbruch scheitert an JSON.parse, die Reparatur hilft nicht, die Nachfrage schon', () => {
    expect(runMessage(byId(20), 'format', REPAIR).attempts[0]!.failedAt).toBe('parse');
    const run = runMessage(byId(20), 'format', BOTH);
    expect(run.attempts.map((a) => a.fault)).toEqual(['truncated', 'ok']);
    expect(run.attempts[1]!.feedback).toMatch(/^Deine Antwort war kein gültiges JSON \(.+\)\./);
    expect(run.correct).toBe(true);
  });

  it('Freitext: nach „kein JSON“ eigene Feldnamen, nach einem Schemafehler eigene Werte', () => {
    expect(runMessage(byId(1), 'free', BOTH).attempts.map((a) => a.fault)).toEqual(['prose', 'ownKeys']);
    expect(runMessage(byId(2), 'free', BOTH).attempts.map((a) => a.fault)).toEqual(['ownKeysWrapped', 'germanValues']);
    expect(runMessage(byId(2), 'free', RETRY).attempts.map((a) => a.fault)).toEqual(['ownKeysWrapped', 'ownKeys']);
    expect(faultFor(byId(2), 'schema', 2)).toBe('ok');
  });

  it('nie mehr als zwei Aufrufe, ohne Nachfrage genau einer', () => {
    expect(MAX_ATTEMPTS).toBe(2);
    for (const s of STRATEGIES) {
      for (const m of MESSAGES) {
        expect(runMessage(m, s.id, BOTH).attempts.length).toBeLessThanOrEqual(MAX_ATTEMPTS);
        expect(runMessage(m, s.id, REPAIR).attempts).toHaveLength(1);
      }
    }
  });
});

describe('Auswertung je Strategie', () => {
  const table = (s: Strategy) => [OFF, REPAIR, RETRY, BOTH].map((o) => evaluate(s, o));

  it('Freitext: nie gültig, mit Nachfrage doppelt so viele Aufrufe', () => {
    expect(table('free').map((e) => [e.firstTry, e.valid, e.correct, e.calls])).toEqual([
      [0, 0, 0, 20],
      [0, 0, 0, 20],
      [0, 0, 0, 40],
      [0, 0, 0, 40],
    ]);
  });

  it('Format im Prompt: 9 auf Anhieb, 15 mit Reparatur, 19 mit Nachfrage; Reparatur spart Aufrufe', () => {
    expect(table('format').map((e) => [e.firstTry, e.valid, e.correct, e.calls])).toEqual([
      [9, 9, 8, 20],
      [15, 15, 14, 20],
      [9, 19, 18, 31],
      [15, 19, 18, 25],
    ]);
  });

  it('Schema erzwungen: immer 20 gültig, aber nur 18 richtig', () => {
    for (const e of table('schema')) expect([e.firstTry, e.valid, e.correct, e.calls]).toEqual([20, 20, 18, 20]);
  });

  it('richtig ist nie mehr als gültig', () => {
    for (const s of STRATEGIES) for (const e of table(s.id)) expect(e.correct).toBeLessThanOrEqual(e.valid);
  });
});

describe('Schätzfrage', () => {
  it('90 % je Versuch, unabhängig, zwei Versuche: 1 % bleibt ungültig, also 10 von 1.000', () => {
    expect(stillInvalidShare(0.9, 1)).toBeCloseTo(0.1, 12);
    expect(stillInvalidShare(0.9, 2)).toBeCloseTo(0.01, 12);
    expect(Math.round(1000 * stillInvalidShare(0.9, 2))).toBe(10);
  });
});
