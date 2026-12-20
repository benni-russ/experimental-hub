import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validate } from '../../ai/jsonSchema';
import { TICKET_SCHEMA } from '../../ai/structuredOutput';
import { allText, checkStructure } from '../contentChecks';
import { projects } from '../index';
import Explanation, { CHECKLIST, GAPS } from './Explanation';
import { CASES, SUGGESTION_CODE, isValidTicket, schemaVerdict, suggestionVerdict } from './suggestion';
import { meta } from './content';

const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Explanation)));
const prose = html
  .replace(/<pre>[\s\S]*?<\/pre>/g, '')
  .replace(/<[^>]+>/g, '')
  .replace(/&quot;/g, '"')
  .replace(/&#x27;/g, "'")
  .replace(/\s+/g, ' ');
const css = readFileSync(join(__dirname, 'copilot.css'), 'utf8');
const tokens = readFileSync(join(__dirname, '../../design/tokens.css'), 'utf8');
// Der angezeigte Vorschlag als echte Funktion, so wie jemand ihn in den Editor kopieren würde.
const shown = new Function(`${SUGGESTION_CODE}\nreturn isValidTicket;`)() as (t: unknown) => boolean;
const outcome = (fn: (t: unknown) => boolean, v: unknown) => {
  try {
    return fn(v) ? 'valid' : 'invalid';
  } catch (err) {
    return (err as Error).name;
  }
};

describe('AI-001.1 Inhalte: Aufbau', () => {
  it('Umfang und IDs stimmen', () => {
    expect(checkStructure(meta, { quiz: 0, reflection: [1, 2], cards: [3, 5] })).toEqual([]);
  });

  it('hängt als Einheit an AI-001 und steht direkt nach AI-001 in der Registrierung', () => {
    expect(meta.kind).toBe('unit');
    expect(meta.attachedTo).toBe('AI-001');
    expect(meta.track).toBe('ai');
    expect(meta.quiz).toEqual([]);
    const ids = projects.map((p) => p.meta.id);
    expect(ids.indexOf('AI-001')).toBeGreaterThanOrEqual(0);
    expect(ids.indexOf('AI-001.1')).toBe(ids.indexOf('AI-001') + 1);
  });

  it('Texte nennen keine Zahlen und keine Backticks', () => {
    expect(allText(meta)).not.toMatch(/\d|`/);
  });

  it('kein Werkzeug- oder Anbietername, der Vorschlag ist als erfunden gekennzeichnet', () => {
    const banned = /Copilot\b|GitHub|OpenAI|ChatGPT|GPT|Claude|Anthropic|Gemini|Cursor|Codex/;
    expect(allText(meta)).not.toMatch(banned);
    expect(prose).not.toMatch(banned);
    expect(prose).toContain('Er ist hier erfunden, aber typisch');
  });
});

describe('AI-001.1 Der Vorschlag', () => {
  it('der angezeigte Code rechnet genau wie die Funktion, die die Tabelle nutzt', () => {
    const inputs = [...CASES.map((c) => c.value), undefined, [], 'x', { category: 'x', sentiment: 'neutral', orderId: null, urgent: 0 }];
    for (const v of inputs) expect(outcome(shown, v), JSON.stringify(v)).toBe(outcome(isValidTicket, v));
  });

  it('die Fälle: nur das gültige Ticket bewerten beide gleich, zwei Eingaben werfen einen TypeError', () => {
    const table = CASES.map((c) => [c.label, suggestionVerdict(c.value), schemaVerdict(c.value).kind]);
    expect(table).toEqual([
      ['Gültiges Ticket', { kind: 'valid' }, 'valid'],
      ['urgent als Text "ja"', { kind: 'valid' }, 'invalid'],
      ['Kategorie "voucher"', { kind: 'valid' }, 'invalid'],
      ['Zusätzliches Feld note', { kind: 'valid' }, 'invalid'],
      ['orderId "abcdef"', { kind: 'valid' }, 'invalid'],
      ['orderId fehlt', { kind: 'throws', reason: 'TypeError' }, 'invalid'],
      ['null statt Objekt', { kind: 'throws', reason: 'TypeError' }, 'invalid'],
    ]);
    for (const c of CASES) expect(schemaVerdict(c.value).kind === 'valid').toBe(validate(c.value, TICKET_SCHEMA).length === 0);
  });

  it('die Schemaprüfung nennt je Fall den Grund', () => {
    const reasons = CASES.map((c) => {
      const v = schemaVerdict(c.value);
      return v.kind === 'invalid' ? v.reason : null;
    });
    expect(reasons).toEqual([
      null,
      '/urgent: erwartet boolean, bekommen string "ja"',
      '/category: "voucher" ist nicht erlaubt; erlaubt sind shipping, return, payment, product',
      '/note: Feld ist im Schema nicht vorgesehen',
      '/orderId: "abcdef" passt nicht zum Muster ^[0-9]{6}$',
      '/orderId: Pflichtfeld fehlt',
      '(ganzer Wert): erwartet object, bekommen null',
    ]);
  });

  it('jede Lücke zeigt auf eine Zeile im Vorschlag oder sagt, dass sie fehlt', () => {
    for (const g of GAPS) {
      if (g.code === '(fehlt)') expect(SUGGESTION_CODE).not.toMatch(/Object\.keys|hasOwnProperty|\bin\b/);
      else expect(SUGGESTION_CODE).toContain(g.code);
    }
  });
});

describe('AI-001.1 Erklärung', () => {
  it('zeigt den Vorschlag als Codeblock', () => {
    expect(html).toContain('class="code-block"');
    expect(html).toContain('aria-label="Vorgeschlagene Prüffunktion kopieren"');
  });

  it('Tabelle: sieben Zeilen in .table-scroll mit Beschriftung, Urteile mit Zeichen und Wort', () => {
    expect((html.match(/data-row="case"/g) ?? []).length).toBe(CASES.length);
    expect(CASES).toHaveLength(7);
    expect((html.match(/data-agree="yes"/g) ?? []).length).toBe(1);
    expect(html).toMatch(/<div class="table-scroll cp-wrap" tabindex="0" role="region" aria-label="[^"]+">/);
    expect(html).toMatch(/<caption>[^<]+<\/caption>/);
    expect((html.match(/class="tag cp-verdict/g) ?? []).length).toBe(CASES.length * 2);
    expect((html.match(/<span class="tag cp-verdict[^"]*"><svg/g) ?? []).length).toBe(CASES.length * 2);
    expect(prose).toContain('wirft einen Fehler (TypeError)');
  });

  it('Erkenntnis mit der gezählten Übereinstimmung', () => {
    expect(prose).toContain('Nur eine von 7 Eingaben bewertet der Vorschlag wie das Schema: das gültige Ticket aus dem Beispiel.');
  });

  it('Checkliste und Lücken', () => {
    expect(CHECKLIST.map((c) => c.title)).toEqual(['Die Vorgabe', 'Die Randfälle', 'Die Sprache', 'Das Verhalten bei Fehlern', 'Die Tests']);
    expect((html.match(/<li><strong>/g) ?? []).length).toBe(CHECKLIST.length);
    expect(GAPS).toHaveLength(5);
  });

  it('verweist auf AI-001 und B-006', () => {
    for (const id of ['AI-001', 'B-006']) expect(html).toContain(`href="/projekt/${id}"`);
  });

  it('der Fließtext nennt nur geprüfte Zahlen', () => {
    // 001 und 006 aus den Verweisen, 2 aus „Aufgabe 2“, 6 und 0, 9 aus dem Muster und dem Code der Lücken.
    expect([...new Set(prose.match(/\d+/g))].sort()).toEqual(['0', '001', '006', '2', '6', '7', '9'].sort());
  });

  it('CSS nutzt nur vorhandene Tokens', () => {
    const used = [...new Set(css.match(/var\(--[a-z0-9-]+/g)?.map((v) => v.slice(4)))];
    for (const name of used) expect(tokens, name).toContain(`${name}:`);
  });
});
