import { describe, expect, it } from 'vitest';
import { validate } from '../../../ai/jsonSchema';
import { MESSAGES, TICKET_SCHEMA, faultFor, render, repair, runMessage, type Fault } from '../../../ai/structuredOutput';
import { runChecks } from '../../../codeTask/runChecks';
import type { CheckModule, RunResult } from '../../../codeTask/types';
import { meta } from '../content';
import checks01, { OBJECT, TRUNCATED } from './01.checks';
import checks02 from './02.checks';
import checks03 from './03.checks';

const MODULES: Record<string, CheckModule> = {
  'AI-001-code-01': checks01,
  'AI-001-code-02': checks02,
  'AI-001-code-03': checks03,
};

const failures = (r: RunResult) => (r.status === 'ok' ? r.results.filter((c) => !c.passed) : [r]);
const solutionOf = (n: number) => meta.codeTasks?.[n]?.solution ?? '';
// Die Musterlösung als Funktion, so wie der Worker sie aufruft.
const load = <T,>(n: number) => (new Function(solutionOf(n)) as () => T)();

const ALL_FAULTS: Fault[] = [
  'ok',
  'fence',
  'wrapped',
  'trailingComma',
  'wrongType',
  'missingField',
  'extraField',
  'badEnum',
  'truncated',
  'prose',
  'ownKeysWrapped',
  'ownKeys',
  'germanValues',
];

describe('AI-001 Code-Aufgaben', () => {
  it('es sind genau diese drei', () => {
    expect(meta.codeTasks?.map((t) => t.id)).toEqual(['AI-001-code-01', 'AI-001-code-02', 'AI-001-code-03']);
    expect(checks01.exportsNeeded).toEqual(['extractJson']);
    expect(checks02.exportsNeeded).toEqual(['checkTicket']);
    expect(checks03.exportsNeeded).toEqual(['askUntilValid']);
  });

  for (const task of meta.codeTasks ?? []) {
    const module = MODULES[task.id]!;

    it(`${task.id}: die Musterlösung besteht alle Prüfungen`, async () => {
      const r = await runChecks(module, task.solution);
      expect(r.status).toBe('ok');
      expect(failures(r)).toEqual([]);
    });

    it(`${task.id}: die Vorlage scheitert an mindestens einer Prüfung`, async () => {
      const r = await runChecks(module, task.starter);
      expect(r.status === 'ok' && r.results.some((c) => !c.passed)).toBe(true);
    });
  }
});

describe('AI-001 Musterlösungen gegen den Kern', () => {
  it('Aufgabe 1 schneidet wie repair() ohne Komma-Schritt, für jede Rohantwort jeder Anfrage', () => {
    const { extractJson } = load<{ extractJson: (t: string) => string | null }>(0);
    for (const m of MESSAGES) {
      for (const f of ALL_FAULTS) {
        const raw = render(m, f);
        const repaired = repair(raw);
        const hasObject = repaired.steps.length > 0 || raw.trim().startsWith('{');
        if (f === 'prose' || f === 'truncated') expect(extractJson(raw), `${m.id} ${f}`).toBeNull();
        else if (f === 'trailingComma') expect(extractJson(raw), `${m.id} ${f}`).toBe(raw);
        else {
          expect(hasObject, `${m.id} ${f}`).toBe(true);
          expect(extractJson(raw), `${m.id} ${f}`).toBe(repaired.text);
        }
      }
    }
  });

  it('die Rohtexte der Prüfung 1 sind die der Demo (Anfrage 2 und 20)', () => {
    expect(OBJECT).toBe(render(MESSAGES.find((m) => m.id === 2)!, 'ok'));
    expect(TRUNCATED).toBe(render(MESSAGES.find((m) => m.id === 20)!, 'truncated'));
  });

  it('Aufgabe 2 meldet genau die Felder, die der Schemaprüfer meldet, für jede parsebare Antwort', () => {
    const { checkTicket } = load<{ checkTicket: (v: unknown) => string[] }>(1);
    let compared = 0;
    for (const m of MESSAGES) {
      for (const f of ALL_FAULTS) {
        const text = repair(render(m, f)).text;
        let value: unknown;
        try {
          value = JSON.parse(text);
        } catch {
          continue;
        }
        const core = [...new Set(validate(value, TICKET_SCHEMA).map((e) => e.path.slice(1)))].sort();
        const own = [...new Set(checkTicket(value).map((e) => e.split(':')[0]!))].sort();
        expect(own, `${m.id} ${f}`).toEqual(core);
        compared++;
      }
    }
    expect(compared).toBeGreaterThan(200);
    for (const v of [null, [], 'x', 1]) {
      expect(checkTicket(v)).toEqual(['kein Objekt']);
      expect(validate(v, TICKET_SCHEMA).map((e) => e.path)).toEqual(['']);
    }
  });

  it('Aufgabe 3 fragt so oft nach wie die Kette der Demo (Format im Prompt, Nachfrage an, Reparatur aus)', async () => {
    const { askUntilValid } = load<{
      askUntilValid: (ask: (f: unknown) => Promise<string>, check: (v: unknown) => string[], max: number) => Promise<{ ok: boolean; attempts: number }>;
    }>(2);
    const { checkTicket } = load<{ checkTicket: (v: unknown) => string[] }>(1);
    for (const m of MESSAGES) {
      const demo = runMessage(m, 'format', { repair: false, retry: true });
      let n = 0;
      const ask = () => {
        n++;
        return Promise.resolve(render(m, faultFor(m, 'format', n)));
      };
      const own = await askUntilValid(ask, checkTicket, 2);
      expect(own.ok, `Anfrage ${m.id}`).toBe(demo.valid);
      expect(own.attempts, `Anfrage ${m.id}`).toBe(demo.attempts.length);
    }
  });
});

// Typische Fehler: Jede Variante ist die Musterlösung mit genau einer Änderung.
describe('AI-001 Prüfungen erkennen typische Fehler', () => {
  const failed = async (module: CheckModule, code: string) => {
    const r = await runChecks(module, code);
    expect(r.status).toBe('ok');
    return r.status === 'ok' ? r.results.filter((c) => !c.passed).map((c) => c.name) : [];
  };
  const mutate = (n: number, from: string, to: string) => {
    expect(solutionOf(n), `Musterlösung enthält ${from}`).toContain(from);
    return solutionOf(n).replace(from, to);
  };

  it('extractJson: bis zur ersten statt zur letzten Klammer', async () => {
    const names = await failed(checks01, mutate(0, "text.lastIndexOf('}')", "text.indexOf('}')"));
    expect(names).toContain('Verschachtelt: bis zur letzten Klammer, nicht zur ersten');
  });

  it('extractJson: ohne + 1 fehlt die schließende Klammer', async () => {
    const names = await failed(checks01, mutate(0, 'text.slice(start, end + 1)', 'text.slice(start, end)'));
    expect(names).toContain('Beispiel aus der Aufgabe');
  });

  it('extractJson: Abbruch wird zugeklammert', async () => {
    const names = await failed(checks01, mutate(0, 'if (start < 0 || end < start) return null;', "if (start < 0) return null;\n  if (end < start) return text.slice(start) + '}';"));
    expect(names).toContain('Abgebrochene Antwort ergibt `null`');
  });

  it('checkTicket: null rutscht als Objekt durch', async () => {
    const names = await failed(checks02, mutate(1, " || value === null || Array.isArray(value)", ' || Array.isArray(value)'));
    expect(names).toContain('`null` ist kein Objekt');
  });

  it('checkTicket: Arrays gelten als Objekt', async () => {
    const names = await failed(checks02, mutate(1, ' || Array.isArray(value)', ''));
    expect(names).toContain('Ein Array ist kein Objekt');
  });

  it('checkTicket: urgent nur auf Wahrheitswert geprüft', async () => {
    const names = await failed(checks02, mutate(1, "typeof value.urgent !== 'boolean'", 'value.urgent === undefined'));
    expect(names).toContain('`urgent: "ja"` ist kein boolean');
  });

  it('checkTicket: fremde Felder übersehen', async () => {
    const names = await failed(checks02, mutate(1, '    if (!FIELDS.includes(key)) errors.push(`${key}: nicht vorgesehen`);\n', ''));
    expect(names).toContain('Zusätzliches Feld `note` wird gemeldet');
  });

  it('checkTicket: nur die Länge der Nummer geprüft', async () => {
    const names = await failed(checks02, mutate(1, "!(typeof id === 'string' && /^[0-9]{6}$/.test(id))", 'String(id).length !== 6'));
    expect(names).toContain('`orderId` als Zahl ist falsch');
  });

  it('askUntilValid: ohne Obergrenze', async () => {
    const names = await failed(checks03, mutate(2, 'attempt <= maxAttempts', 'attempt <= maxAttempts + 1'));
    expect(names).toContain('Obergrenze: nach drei Versuchen Schluss, mit den Fehlern des letzten');
  });

  it('askUntilValid: Nachfrage ohne Fehler', async () => {
    const names = await failed(checks03, mutate(2, '    feedback = errors;\n  }', '  }'));
    expect(names).toContain('Falscher Typ, dann gültig: die Nachfrage schickt die Fehler mit');
  });

  it('askUntilValid: kaputtes JSON beendet die Schleife', async () => {
    const names = await failed(checks03, mutate(2, '      continue;', "      return { ok: false, errors, attempts: attempt };"));
    expect(names).toContain('Kein JSON zählt als Fehler und wird nachgefragt');
  });
});
