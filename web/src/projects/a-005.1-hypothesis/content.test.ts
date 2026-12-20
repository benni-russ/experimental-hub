// @vitest-environment jsdom
import { act, createElement, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { allText, checkStructure } from '../contentChecks';
import { projects } from '../index';
import { checkHypothesis } from '../a-005-own-test/hypothesis';
import Explanation, { EXAMPLES, LEVELS, PARTS, RATINGS } from './Explanation';
import { meta } from './content';

const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Explanation)));
const css = readFileSync(join(__dirname, 'hypothesis.css'), 'utf8');
const tokens = readFileSync(join(__dirname, '../../design/tokens.css'), 'utf8');

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('A-005.1 Inhalte: Aufbau', () => {
  it('Umfang und IDs stimmen', () => {
    expect(checkStructure(meta, { quiz: 0, reflection: [1, 2], cards: [3, 6] })).toEqual([]);
  });

  it('hängt als Einheit an A-005 und steht direkt danach', () => {
    expect(meta.kind).toBe('unit');
    expect(meta.attachedTo).toBe('A-005');
    expect(meta.track).toBe('experimentation');
    const ids = projects.map((p) => p.meta.id);
    expect(ids.indexOf('A-005.1')).toBe(ids.indexOf('A-005') + 1);
  });

  it('Texte nennen keine Zahlen und keine Backticks', () => {
    expect(allText(meta)).not.toMatch(/\d|`/);
  });
});

describe('A-005.1 Erklärung', () => {
  it('drei Teile ergeben die Beispiel-Hypothese aus A-005, und die Prüfung dort hat nichts zu bemängeln', () => {
    expect(PARTS.map((p) => p.word)).toEqual(['Weil …', '… glauben wir, dass …', '… messbar an …']);
    const strip = (s: string) => s.replace(/[,.]$/, '');
    expect(checkHypothesis({ because: strip(PARTS[0]!.example), believe: strip(PARTS[1]!.example), measure: strip(PARTS[2]!.example) })).toEqual([]);
  });

  it('Ebenen Seite, Schritt, ganzer Shop in einer Tabelle mit Beschriftung', () => {
    expect(LEVELS.map((l) => l.level)).toEqual(['Seite', 'Schritt', 'ganzer Shop']);
    expect((html.match(/data-row="level"/g) ?? []).length).toBe(3);
    expect(html).toMatch(/<div class="table-scroll" tabindex="0" role="region" aria-label="[^"]+">/);
    expect(html).toMatch(/<caption>[^<]+<\/caption>/);
  });

  it('Haupt- und Schutzkennzahl werden erklärt', () => {
    expect(html).toContain('Hauptkennzahl');
    expect(html).toContain('Schutzkennzahl');
  });

  it('Übung: fünf Beispiele, jede Bewertung kommt genau einmal vor', () => {
    expect(EXAMPLES).toHaveLength(5);
    expect(new Set(EXAMPLES.map((e) => e.answer))).toEqual(new Set(RATINGS.map((r) => r.value)));
    expect((html.match(/data-row="example"/g) ?? []).length).toBe(5);
    expect((html.match(/type="radio"/g) ?? []).length).toBe(25);
  });

  it('die Beispiele passen zur einfachen Prüfung aus A-005, wo sie etwas erkennen kann', () => {
    const two = EXAMPLES.find((e) => e.answer === 'two-changes')!;
    expect(two.text).toMatch(/\bund\b/);
    const good = EXAMPLES.find((e) => e.answer === 'good')!;
    expect(good.text).toContain('Weil');
    expect(good.text).toContain('messbar an');
    const metric = EXAMPLES.find((e) => e.answer === 'no-metric')!;
    expect(metric.text).not.toContain('messbar an');
  });

  it('verweist auf D-003.1 und A-005', () => {
    for (const id of ['D-003.1', 'A-005']) expect(html).toContain(`href="/projekt/${id}"`);
  });

  it('Rückmeldung mit Zeichen und Wort, Zähler als Zahl und Wort', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(createElement(StrictMode, null, createElement(MemoryRouter, null, createElement(Explanation)))));
    expect(host.textContent).toContain('0 von 5 bewertet, 0 richtig.');
    const first = host.querySelectorAll<HTMLLIElement>('[data-row="example"]')[0]!;
    const pick = async (value: string) => {
      const input = first.querySelector<HTMLInputElement>(`input[value="${value}"]`)!;
      await act(async () => input.click());
    };
    await pick('good');
    expect(first.querySelector('.hy-wrong')).not.toBeNull();
    expect(first.textContent).toContain('Falsche Ebene');
    await pick('wrong-level');
    expect(first.querySelector('.hy-right')).not.toBeNull();
    expect(host.textContent).toContain('1 von 5 bewertet, 1 richtig.');
    await act(async () => root.unmount());
    host.remove();
  });

  it('CSS nutzt nur vorhandene Tokens', () => {
    const used = [...new Set(css.match(/var\(--[a-z0-9-]+/g)?.map((v) => v.slice(4)))];
    for (const name of used) expect(tokens, name).toContain(`${name}:`);
  });
});
