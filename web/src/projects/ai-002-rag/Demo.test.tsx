// @vitest-environment jsdom
import { act, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { INSTRUCTION_LOOSE, INSTRUCTION_STRICT, NO_SOURCES, RAG_QUERIES, evaluate, retrieve } from '../../ai/retrieval';
import Demo, { MAX_OWN } from './Demo';
import { DEFAULT_SETTINGS as D, announcement, insightFor } from './insights';

const css = readFileSync(join(__dirname, 'rag.css'), 'utf8');
const tokens = readFileSync(join(__dirname, '../../design/tokens.css'), 'utf8');

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let host: HTMLElement | null = null;

async function render() {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  await act(async () =>
    root!.render(
      <StrictMode>
        <MemoryRouter>
          <Demo />
        </MemoryRouter>
      </StrictMode>,
    ),
  );
  return host;
}

afterEach(async () => {
  await act(async () => root?.unmount());
  host?.remove();
  root = null;
  host = null;
});

const switchByLabel = (el: HTMLElement, label: string) =>
  [...el.querySelectorAll<HTMLButtonElement>('[role="switch"]')].find((b) => b.querySelector('.switch-label')?.textContent === label)!;
const buttonByText = (el: HTMLElement, text: string) =>
  [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === text)!;
const query = (el: HTMLElement, n: number) => el.querySelectorAll<HTMLButtonElement>('.rg-query')[n - 1]!;
const live = (el: HTMLElement) => el.querySelector('.rg-live')!;
const click = (b: HTMLElement) => act(async () => b.click());
const prompt = (el: HTMLElement) => el.querySelector('.rg-prompt')!.textContent!;
const result = (el: HTMLElement) => el.querySelector('.rg-result .rg-verdict')!.textContent!.trim();

async function setRange(el: HTMLElement, value: number) {
  const range = el.querySelector<HTMLInputElement>('input[type="range"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(range, String(value));
    range.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

async function ask(el: HTMLElement, text: string) {
  const input = el.querySelector<HTMLInputElement>('.rg-own input')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await act(async () => el.querySelector<HTMLFormElement>('.rg-own')!.requestSubmit());
}

describe('AI-002 Demo', () => {
  it('startet mit Frage 4 ohne Synonyme: nichts gefunden, mit Quellenpflicht', async () => {
    const el = await render();
    expect(query(el, 4).getAttribute('aria-pressed')).toBe('true');
    expect(el.querySelectorAll('.rg-query')).toHaveLength(10);
    expect(el.querySelector('.rg-asked')!.textContent).toBe('Wann bekomme ich mein Geld zurück?');
    expect(prompt(el)).toContain(INSTRUCTION_STRICT);
    expect(result(el)).toBe('nichts gefunden');
    expect(el.querySelector('.rg-missing')!.textContent).toContain('Erstattungsdauer, Satz 3');
    expect(live(el).textContent).toBe('');
  });

  it('Synonyme an: Frage 4 findet die Stelle, Synonymwörter sind markiert, Ansage folgt', async () => {
    const el = await render();
    await click(switchByLabel(el, 'Synonyme'));
    expect(result(el)).toBe('richtig mit Quelle');
    const extra = [...el.querySelectorAll('.rg-term-extra')].map((t) => t.firstChild!.textContent);
    expect(extra).toEqual(['erstattung', 'betrag']);
    expect(el.querySelector('.rg-hit .rg-ok')!.textContent).toContain('gesuchte Stelle');
    expect(live(el).textContent).toBe(announcement({ ...D, synonyms: true }));
    expect(el.querySelector('.insight')!.textContent).toContain(insightFor({ ...D, synonyms: true }));
  });

  it('Treffer: Balken, Zahl als Text, getroffene Wörter hervorgehoben', async () => {
    const el = await render();
    await click(query(el, 9));
    const hits = el.querySelectorAll('.rg-hit');
    expect(hits.length).toBe(3);
    for (const h of hits) {
      expect(h.querySelector('.rg-bar')).not.toBeNull();
      expect(h.querySelector('.rg-score .rg-num')!.textContent).toMatch(/^Punkte \d+,\d\d$/);
      expect(h.querySelectorAll('mark').length).toBeGreaterThan(0);
    }
    expect(prompt(el)).toContain('[1] (');
    expect(prompt(el).trimEnd().endsWith(`Frage: ${RAG_QUERIES[8]!.text}`)).toBe(true);
  });

  it('k bestimmt die Zahl der Treffer im Prompt', async () => {
    const el = await render();
    await click(query(el, 5));
    await setRange(el, 1);
    expect(el.querySelectorAll('.rg-hit')).toHaveLength(1);
    expect(live(el).textContent).toBe(announcement({ ...D, k: 1 }));
    await setRange(el, 5);
    const n = retrieve(RAG_QUERIES[4]!.text, { ...D, k: 5 }).length;
    expect(n).toBeGreaterThan(3);
    expect(el.querySelectorAll('.rg-hit')).toHaveLength(n);
  });

  it('Abschnittsgröße umschalten ändert Treffer und Vergleich', async () => {
    const el = await render();
    await click(buttonByText(el, '3 Sätze'));
    expect(live(el).textContent).toBe(announcement({ ...D, size: 3 }));
    const current = el.querySelector('.rg-current')!;
    expect(current.textContent).toContain('3 Sätze (gewählt)');
    const e = evaluate({ ...D, size: 3 });
    expect(current.textContent).toContain(`${e.found} von 9`);
  });

  it('ohne Quellenpflicht: lockere Anweisung, Frage 6 bekommt die erfundene Antwort', async () => {
    const el = await render();
    await click(switchByLabel(el, 'Modell ohne Quellenpflicht'));
    await click(query(el, 6));
    expect(prompt(el)).toContain(INSTRUCTION_LOOSE);
    expect(result(el)).toBe('falsch (erfunden)');
    expect(el.querySelector('.rg-answer')!.textContent).toContain('Filialen');
    expect(query(el, 6).textContent).toContain('falsch (erfunden)');
  });

  it('mit Quellenpflicht ist „nichts gefunden“ bei Frage 6 richtig so', async () => {
    const el = await render();
    await click(query(el, 6));
    expect(result(el)).toBe('nichts gefunden, richtig so');
    expect(el.querySelector('.rg-result .rg-ok')).not.toBeNull();
  });

  it('Vergleich: sechs Zeilen, eine gewählt, Zahlen aus evaluate()', async () => {
    const el = await render();
    const rows = el.querySelectorAll('.rg-table tbody tr');
    expect(rows).toHaveLength(6);
    expect(el.querySelectorAll('.rg-current')).toHaveLength(1);
    expect(el.querySelector('.rg-current')!.textContent).toContain('2 Sätze (gewählt)');
    expect(el.querySelector('.rg-current')!.textContent).toContain('6 von 9');
    expect(el.querySelector('.rg-table')!.closest('.table-scroll')).not.toBeNull();
  });

  it('eigene Frage: Treffer, aber keine Bewertung', async () => {
    const el = await render();
    await ask(el, 'Wie lange dauert die Lieferung?');
    expect(el.querySelector('.rg-query[aria-pressed="true"]')).toBeNull();
    expect(el.querySelectorAll('.rg-hit').length).toBeGreaterThan(0);
    expect(result(el)).toBe('nicht bewertet');
    expect(live(el).textContent).toMatch(/^Eigene Frage: \d Treffer\.$/);
    expect(prompt(el)).toContain('Frage: Wie lange dauert die Lieferung?');
  });

  it.each(['', '   ', 'und die', 'Und die?!', '?!?', '<script>alert(1)</script> & %%'])('Freitext „%s“: Hinweis statt Ausnahme', async (text) => {
    const el = await render();
    await ask(el, text);
    const hasWords = text.includes('script') || text.includes('alert');
    if (!hasWords) {
      expect(el.querySelector('.rg-empty')!.textContent).toContain('Keine Suchwörter');
      expect(el.querySelectorAll('.rg-hit')).toHaveLength(0);
      expect(prompt(el)).toContain(NO_SOURCES);
      expect(live(el).textContent).toBe('Eigene Frage: keine Suchwörter, also auch keine Treffer.');
    }
    expect(result(el)).toBe('nicht bewertet');
    expect(el.querySelector('script')).toBeNull();
  });

  it('sehr lange Eingabe wird auf die Höchstlänge gekürzt und läuft durch', async () => {
    const el = await render();
    await ask(el, 'Rücksendung '.repeat(200));
    expect(el.querySelector('.rg-asked')!.textContent!.length).toBeLessThanOrEqual(MAX_OWN);
    expect(el.querySelector<HTMLInputElement>('.rg-own input')!.maxLength).toBe(MAX_OWN);
    expect(el.querySelectorAll('.rg-hit').length).toBeGreaterThan(0);
  });

  it('zurück zu einer festen Frage nach eigener Eingabe', async () => {
    const el = await render();
    await ask(el, 'und die');
    await click(query(el, 3));
    expect(query(el, 3).getAttribute('aria-pressed')).toBe('true');
    expect(el.querySelector('.rg-empty')).toBeNull();
    expect(live(el).textContent).toMatch(/^Frage 3: /);
  });

  it('jeder Zustand zeigt Zeichen und Wort, nicht nur Farbe', async () => {
    const el = await render();
    for (const tag of el.querySelectorAll('.rg-verdict')) {
      expect(tag.querySelector('svg')).not.toBeNull();
      expect(tag.textContent!.trim().length).toBeGreaterThan(0);
    }
  });

  it('CSS: nur vorhandene Tokens, Bewegung respektiert prefers-reduced-motion, Prefix rg-', () => {
    for (const [, name] of css.matchAll(/var\((--[a-z0-9-]+)/g)) expect(tokens, name).toContain(`${name}:`);
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    for (const [, cls] of css.matchAll(/^\.([a-z][a-z0-9-]*)/gm)) expect(cls, cls).toMatch(/^rg-/);
    expect(css).not.toMatch(/#[0-9a-f]{3,6}\b/i);
  });
});
