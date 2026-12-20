// @vitest-environment jsdom
import { act, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { INSTRUCTIONS, MAX_ATTEMPTS, TICKET_SCHEMA } from '../../ai/structuredOutput';
import Demo from './Demo';
import { SCHEMA_TEXT, announcement, insightFor } from './insights';

const css = readFileSync(join(__dirname, 'structuredJson.css'), 'utf8');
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

const buttonByText = (el: HTMLElement, text: string) =>
  [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === text)!;
const switchByLabel = (el: HTMLElement, label: string) =>
  [...el.querySelectorAll<HTMLButtonElement>('[role="switch"]')].find((b) => b.querySelector('.switch-label')?.textContent === label)!;
const cell = (el: HTMLElement, id: number) => el.querySelectorAll<HTMLButtonElement>('.so-cell')[id - 1]!;
const live = (el: HTMLElement) => el.querySelector('.so-live')!;
const click = (b: HTMLElement) => act(async () => b.click());
const rows = (el: HTMLElement) =>
  [...el.querySelectorAll('.so-compare tbody tr')].map((r) => [r.querySelector('th')!.textContent, ...[...r.querySelectorAll('td')].map((td) => td.textContent)]);
const steps = (el: HTMLElement) => [...el.querySelectorAll('.so-attempt')].map((a) => [...a.querySelectorAll('.so-step-name')].map((s) => s.textContent));

describe('AI-001 Demo: Start', () => {
  it('Format im Prompt, beide Schalter aus, Anfrage 2 gewählt, Live-Region leer', async () => {
    const el = await render();
    expect(buttonByText(el, 'Format im Prompt').getAttribute('aria-pressed')).toBe('true');
    expect(switchByLabel(el, 'Lokal reparieren').getAttribute('aria-checked')).toBe('false');
    expect(switchByLabel(el, 'Mit Fehlermeldung nachfragen').getAttribute('aria-checked')).toBe('false');
    expect(el.querySelector('.so-instruction')!.textContent).toBe(INSTRUCTIONS.format);
    expect(cell(el, 2).getAttribute('aria-pressed')).toBe('true');
    expect(el.querySelector('#so-h-trace')!.textContent).toBe('Anfrage 2 Schritt für Schritt');
    expect(live(el).textContent).toBe('');
    expect(el.textContent).toContain(`höchstens ${MAX_ATTEMPTS} Aufrufe je Anfrage`);
  });

  it('Übersicht: 20 Knöpfe mit Zeichen und Wort, Zusammenfassung mit denselben Zahlen', async () => {
    const el = await render();
    const cells = [...el.querySelectorAll<HTMLButtonElement>('.so-cell')];
    expect(cells).toHaveLength(20);
    for (const c of cells) {
      expect(c.querySelector('svg')).not.toBeNull();
      expect(c.getAttribute('aria-label')).toMatch(/^Anfrage \d+: (gültig und richtig|gültig, Inhalt falsch|ungültig)$/);
    }
    expect(el.querySelector('.so-summary')!.textContent).toBe('20 Anfragen: 8 gültig und richtig, 1 gültig mit falschem Inhalt, 11 ungültig.');
    expect(cell(el, 9).getAttribute('aria-label')).toBe('Anfrage 9: gültig, Inhalt falsch');
    expect(cell(el, 1).getAttribute('aria-label')).toBe('Anfrage 1: gültig und richtig');
    expect(cell(el, 2).textContent).toContain('ungültig');
  });

  it('Weg von Anfrage 2: Codeblock lässt JSON.parse scheitern, Schema wird gar nicht geprüft', async () => {
    const el = await render();
    expect(steps(el)).toEqual([['Rohantwort', 'JSON.parse'], []]);
    expect(el.querySelector('.so-raw')!.textContent!.startsWith('```json')).toBe(true);
    expect(el.textContent).toContain('Was hier schiefgeht: JSON im Codeblock');
    expect(el.querySelector('.so-fail')!.textContent).toContain('kein gültiges JSON');
    expect(el.textContent).toContain('Keine gültige Antwort, also nichts zu vergleichen.');
    expect(el.querySelector('.so-result')!.textContent).toBe('Ergebnis: ungültig, nach 1 Aufruf');
  });

  it('das Schema steht im aufklappbaren Teil, genau so, wie geprüft wird', async () => {
    const el = await render();
    expect(SCHEMA_TEXT).toBe(JSON.stringify(TICKET_SCHEMA, null, 2));
    expect(el.querySelector('details code')!.textContent).toBe(SCHEMA_TEXT);
    expect(el.querySelector('details')!.textContent).toContain('Bei dieser Strategie sieht das Modell es nicht');
  });
});

describe('AI-001 Demo: Schalter und Strategien', () => {
  it('Reparatur an: Anfrage 2 wird repariert und ist gültig, Ansage nennt die Zahlen', async () => {
    const el = await render();
    await click(switchByLabel(el, 'Lokal reparieren'));
    expect(live(el).textContent).toBe(announcement('format', { repair: true, retry: false }));
    expect(live(el).textContent).toBe('Format im Prompt, Reparatur an, Nachfrage aus: 15 von 20 gültig, 14 richtig, 20 Aufrufe.');
    expect(steps(el)).toEqual([['Rohantwort', 'Lokale Reparatur', 'JSON.parse', 'Schema'], []]);
    expect(el.textContent).toContain('Codeblock entfernt');
    expect(el.querySelector('.so-result')!.textContent).toBe('Ergebnis: gültig und richtig, nach 1 Aufruf');
    expect(el.querySelectorAll('.so-trace tbody tr')).toHaveLength(4);
  });

  it('Nachfrage an, Anfrage 3: der zweite Versuch trägt die Schemameldung', async () => {
    const el = await render();
    await click(switchByLabel(el, 'Mit Fehlermeldung nachfragen'));
    await click(cell(el, 3));
    expect(el.querySelector('#so-h-trace')!.textContent).toBe('Anfrage 3 Schritt für Schritt');
    expect(steps(el)).toEqual([['Rohantwort', 'JSON.parse', 'Schema'], ['Nachfrage', 'Rohantwort', 'JSON.parse', 'Schema'], []]);
    expect(el.querySelector('.so-errors')!.textContent).toContain('/urgent: erwartet boolean, bekommen string "ja"');
    expect(el.querySelectorAll('.so-raw')[1]!.textContent).toContain('/urgent: erwartet boolean');
    expect(el.querySelector('.so-result')!.textContent).toBe('Ergebnis: gültig und richtig, nach 2 Aufrufen');
  });

  it('Anfrage 10 bleibt auch nachgefragt ungültig', async () => {
    const el = await render();
    await click(switchByLabel(el, 'Mit Fehlermeldung nachfragen'));
    await click(cell(el, 10));
    expect(el.querySelectorAll('.so-attempt')).toHaveLength(3);
    expect(el.textContent).toContain('"voucher" ist nicht erlaubt');
    expect(el.querySelector('.so-result')!.textContent).toBe('Ergebnis: ungültig, nach 2 Aufrufen');
  });

  it('Schema erzwungen: Anfrage 9 gültig, aber Kategorie falsch, mit Zeichen und Wort', async () => {
    const el = await render();
    await click(buttonByText(el, 'Schema erzwungen'));
    expect(live(el).textContent).toBe('Schema erzwungen, Reparatur aus, Nachfrage aus: 20 von 20 gültig, 18 richtig, 20 Aufrufe.');
    expect(el.querySelector('details')!.textContent).toContain('Hier geht es als eigener Parameter mit');
    await click(cell(el, 9));
    const table = [...el.querySelectorAll('.so-trace tbody tr')].map((r) => [...r.querySelectorAll('th, td')].map((c) => c.textContent?.trim()));
    expect(table[0]).toEqual(['category', 'return (Rücksendung)', 'product (Produkt)', 'nein']);
    expect(table.slice(1).map((r) => r[3])).toEqual(['ja', 'ja', 'ja']);
    expect(el.querySelector('.so-trace tbody .so-fail svg')).not.toBeNull();
    expect(el.querySelector('.so-result')!.textContent).toBe('Ergebnis: gültig, Inhalt falsch, nach 1 Aufruf');
  });

  it('Vergleich und Erkenntnis folgen den Schaltern', async () => {
    const el = await render();
    expect(rows(el)).toEqual([
      ['Freitext', '0 von 20', '0 von 20', '0 von 20', '20'],
      ['Format im Prompt (gewählt)', '9 von 20', '9 von 20', '8 von 20', '20'],
      ['Schema erzwungen', '20 von 20', '20 von 20', '18 von 20', '20'],
    ]);
    expect(el.querySelector('.insight')!.textContent).toContain(insightFor('format', { repair: false, retry: false }));
    await click(switchByLabel(el, 'Lokal reparieren'));
    await click(switchByLabel(el, 'Mit Fehlermeldung nachfragen'));
    expect(rows(el)).toEqual([
      ['Freitext', '0 von 20', '0 von 20', '0 von 20', '40'],
      ['Format im Prompt (gewählt)', '15 von 20', '19 von 20', '18 von 20', '25'],
      ['Schema erzwungen', '20 von 20', '20 von 20', '18 von 20', '20'],
    ]);
    expect(el.querySelector('.insight')!.textContent).toContain(insightFor('format', { repair: true, retry: true }));
    await click(buttonByText(el, 'Freitext'));
    expect(el.querySelector('.so-compare tr.is-current th')!.textContent).toBe('Freitext (gewählt)');
    expect(el.querySelector('.so-instruction')!.textContent).toBe(INSTRUCTIONS.free);
    expect(el.textContent).not.toMatch(/NaN|undefined/);
  });

  it('dieselbe Strategie noch einmal: keine neue Ansage', async () => {
    const el = await render();
    await click(buttonByText(el, 'Format im Prompt'));
    expect(live(el).textContent).toBe('');
  });

  it('Tabellen sind scrollbar und benannt', async () => {
    const el = await render();
    await click(switchByLabel(el, 'Lokal reparieren'));
    for (const t of el.querySelectorAll('.table-scroll')) {
      expect(t.getAttribute('tabindex')).toBe('0');
      expect(t.getAttribute('role')).toBe('region');
      expect(t.getAttribute('aria-label')).toBeTruthy();
    }
    expect(el.querySelectorAll('.table-scroll')).toHaveLength(2);
  });

  it('CSS nutzt nur vorhandene Tokens', () => {
    const used = [...new Set(css.match(/var\(--[a-z0-9-]+/g)?.map((v) => v.slice(4)))];
    for (const name of used) expect(tokens, name).toContain(`${name}:`);
  });
});
