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
import Checklist from './Checklist';
import { ALL_ITEMS, CHECKLIST, progressText } from './items';
import { meta } from './content';

const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Checklist)));
const css = readFileSync(join(__dirname, 'checklist.css'), 'utf8');
const tokens = readFileSync(join(__dirname, '../../design/tokens.css'), 'utf8');

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('A-005.2 Inhalte: Aufbau', () => {
  it('Umfang und IDs stimmen', () => {
    expect(checkStructure(meta, { quiz: 0, reflection: [1, 2], cards: [3, 5] })).toEqual([]);
  });

  it('hängt als Einheit an A-005 und steht nach A-005.1', () => {
    expect(meta.kind).toBe('unit');
    expect(meta.attachedTo).toBe('A-005');
    const ids = projects.map((p) => p.meta.id);
    expect(ids.indexOf('A-005.2')).toBe(ids.indexOf('A-005.1') + 1);
  });

  it('Texte nennen keine Zahlen und keine Backticks', () => {
    expect(allText(meta).replaceAll('GA4', 'GA')).not.toMatch(/\d|`/);
  });
});

describe('A-005.2 Checkliste', () => {
  it('vier Gruppen in fester Reihenfolge, vierzehn Punkte mit eindeutiger ID', () => {
    expect(CHECKLIST.map((g) => g.title)).toEqual(['Frage und Hypothese', 'Zahlen', 'Technik', 'Auswertung']);
    expect(ALL_ITEMS).toHaveLength(14);
    expect(new Set(ALL_ITEMS.map((i) => i.id)).size).toBe(14);
    expect(html).toContain('Vierzehn Punkte');
  });

  it('jeder Verweis zeigt auf ein registriertes Projekt mit passendem Titel', () => {
    const byId = new Map(projects.map((p) => [p.meta.id, p.meta.title]));
    for (const item of ALL_ITEMS) {
      expect(byId.has(item.ref), item.ref).toBe(true);
      expect(byId.get(item.ref), item.ref).toBe(item.refLabel);
      expect(html).toContain(`href="/projekt/${item.ref}"`);
    }
  });

  it('jeder Punkt sagt, woher die Angabe kommt', () => {
    for (const item of ALL_ITEMS) expect(item.source.length).toBeGreaterThan(30);
    expect((html.match(/Woher bekomme ich das\?/g) ?? []).length).toBe(14);
    expect((html.match(/type="checkbox"/g) ?? []).length).toBe(14);
  });

  it('Fortschritt als Zahl und Wort', () => {
    expect(progressText(7, 14)).toBe('7 von 14 erledigt');
    expect(html).toContain('0 von 14 erledigt');
  });

  it('Abhaken zählt mit, Zurücksetzen leert die Liste', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(createElement(StrictMode, null, createElement(MemoryRouter, null, createElement(Checklist)))));
    const boxes = [...host.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
    await act(async () => boxes[0]!.click());
    await act(async () => boxes[5]!.click());
    expect(host.textContent).toContain('2 von 14 erledigt');
    expect(host.textContent).toContain('1 von 4');
    const all = [...host.querySelectorAll('button')].find((b) => b.textContent?.includes('Alles zurücksetzen'))!;
    await act(async () => (all as HTMLButtonElement).click());
    expect(host.textContent).toContain('0 von 14 erledigt');
    for (const b of boxes) {
      if (!b.checked) await act(async () => b.click());
    }
    expect(host.textContent).toContain('14 von 14 erledigt');
    expect(host.querySelector('.cl-progress-text .icon')).not.toBeNull();
    await act(async () => root.unmount());
    host.remove();
  });

  it('CSS nutzt nur vorhandene Tokens', () => {
    const used = [...new Set(css.match(/var\(--[a-z0-9-]+/g)?.map((v) => v.slice(4)))];
    for (const name of used) expect(tokens, name).toContain(`${name}:`);
  });
});
