import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { MAX_ATTEMPTS, MESSAGES, OUTPUT_LIMIT, TICKET_SCHEMA, evaluate, render, runMessage } from '../../ai/structuredOutput';
import UnderTheHood from './UnderTheHood';

const html = renderToStaticMarkup(
  <MemoryRouter>
    <UnderTheHood />
  </MemoryRouter>,
);
const prose = html
  .replace(/<pre>[\s\S]*?<\/pre>/g, '')
  .replace(/<[^>]+>/g, '')
  .replace(/&quot;/g, '"')
  .replace(/&#x27;/g, "'")
  .replace(/\s+/g, ' ');
const OFF = { repair: false, retry: false };

describe('AI-001 Unter der Haube: zitierte Zahlen', () => {
  it('Freitext: keine der 20 Antworten besteht', () => {
    const e = evaluate('free', { repair: true, retry: true });
    expect([e.total, e.valid]).toEqual([20, 0]);
    expect(prose).toContain('In der Demo besteht deshalb bei Freitext keine der 20 Antworten das Schema (0 von 20), auch mit Reparatur und Nachfrage nicht.');
  });

  it('Format im Prompt: 9 von 20 auf Anhieb', () => {
    expect(evaluate('format', OFF).firstTry).toBe(9);
    expect(prose).toContain('In der Demo sind so 9 von 20 Antworten auf Anhieb gültig.');
  });

  it('erzwungenes Schema: 20 gültig, 18 richtig', () => {
    const e = evaluate('schema', OFF);
    expect([e.valid, e.correct]).toEqual([20, 18]);
    expect(prose).toContain('so sind in der Demo alle 20 Antworten gültig');
    expect(prose).toContain('Mit erzwungenem Schema sind in der Demo 20 Antworten gültig, aber nur 18 richtig.');
  });

  it('Aufrufe: höchstens 2, 31 für 19 gültige, mit Reparatur 25', () => {
    expect(MAX_ATTEMPTS).toBe(2);
    const retry = evaluate('format', { repair: false, retry: true });
    const both = evaluate('format', { repair: true, retry: true });
    expect([retry.calls, retry.valid, both.calls]).toEqual([31, 19, 25]);
    expect(prose).toContain('in der Demo höchstens 2 Aufrufe je Anfrage');
    expect(prose).toContain('braucht die Demo 31 Aufrufe für 19 gültige Antworten, mit Reparatur davor nur 25.');
  });

  it('Gutschein: zwei Aufrufe, am Ende ungültig', () => {
    const run = runMessage(MESSAGES.find((m) => m.id === 10)!, 'format', { repair: false, retry: true });
    expect(run.attempts.every((a) => a.errors.some((e) => e.path === '/category'))).toBe(true);
    expect(prose).toContain('einen Wert, den das Schema nicht erlaubt: 2 Aufrufe, am Ende ungültig.');
  });

  it('Längenlimit: 160 Zeichen, nur Anfrage 20 reißt es', () => {
    expect(OUTPUT_LIMIT).toBe(160);
    expect(render(MESSAGES.find((m) => m.id === 20)!, 'truncated')).toHaveLength(160);
    expect(prose).toContain('Das Längenlimit zählt hier 160 Zeichen, echte Modelle zählen in Tokens');
  });

  it('der Fließtext nennt nur geprüfte Zahlen', () => {
    // 001, 006 aus den Verweisen B-001, B-006, AI-001.1; die 2 auch aus „Aufgabe 2“.
    expect([...new Set(prose.match(/\d+/g))].sort()).toEqual(['0', '001', '006', '1', '160', '18', '19', '2', '20', '25', '31', '9'].sort());
  });
});

describe('AI-001 Unter der Haube: Aufbau', () => {
  it('zeigt das Schema, gegen das geprüft wird', () => {
    const shown = /<pre><code>([\s\S]*?)<\/code><\/pre>/.exec(html)![1]!.replace(/&quot;/g, '"');
    expect(JSON.parse(shown)).toEqual(JSON.parse(JSON.stringify(TICKET_SCHEMA)));
  });

  it('Verweise und Weiterlesen', () => {
    expect(html).toMatch(/<a href="\/projekt\/B-001"[^>]*>JSON API Explorer \(B-001\)<\/a>/);
    expect(html).toMatch(/<a href="\/projekt\/B-006"[^>]*>First Testing Playground \(B-006\)<\/a>/);
    expect(html).toMatch(/<a href="\/projekt\/AI-001\.1"[^>]*>KI als Coding-Co-Pilot \(AI-001\.1\)<\/a>/);
    expect(html).toContain('href="https://json-schema.org/understanding-json-schema" target="_blank" rel="noreferrer"');
    expect(html).toContain('href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse"');
  });

  it('allgemeine Begriffe, keine Anbieter, keine erfundenen Statistiken', () => {
    for (const term of ['constrained decoding', 'JSON Schema', 'additionalProperties: false', 'Testmenge', 'Obergrenze']) expect(prose).toContain(term);
    expect(prose).toContain('Welche Fehler wie oft vorkommen, ist erfunden; die Prüfung dahinter nicht.');
    expect(prose).not.toMatch(/OpenAI|GPT|Claude|Anthropic|Gemini|Mistral|Llama|response_format|json_mode|Studie|garantiert|immer richtig/i);
  });
});
