// @vitest-environment jsdom
import { act, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import Demo from './Demo';

const css = readFileSync(join(__dirname, 'ownTest.css'), 'utf8');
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

const section = (el: HTMLElement, id: string) => el.querySelector<HTMLElement>(`[aria-labelledby="ot-h-${id}"]`)!;
const live = (el: HTMLElement, id: string) => section(el, id).querySelector('[aria-live]')!;
const ranges = (el: HTMLElement, id: string) => [...section(el, id).querySelectorAll<HTMLInputElement>('input[type="range"]')];
const fields = (el: HTMLElement) => [...section(el, 'hypothesis').querySelectorAll<HTMLTextAreaElement>('textarea')];
const switchByLabel = (el: HTMLElement, label: string) =>
  [...el.querySelectorAll<HTMLButtonElement>('[role="switch"]')].find((b) => b.querySelector('.switch-label')?.textContent === label)!;
const buttonByText = (el: HTMLElement, text: string) => [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === text)!;

async function slide(input: HTMLInputElement, value: number) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, String(value));
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
async function type(area: HTMLTextAreaElement, value: string) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(area, value);
    area.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
async function click(b: HTMLElement) {
  await act(async () => b.click());
}

describe('A-005 Demo', () => {
  it('Start: Beispielplan, vier Schritte, leere Live-Regionen, Zahlen als erfunden markiert', async () => {
    const el = await render();
    for (const id of ['hypothesis', 'plan', 'setup', 'run']) expect(section(el, id)).not.toBeNull();
    const plan = section(el, 'plan').textContent!;
    expect(plan).toContain('53.211');
    expect(plan).toContain('106.422');
    expect(plan).toContain('8 Wochen');
    expect(plan).toContain('Laufzeit passt');
    expect(section(el, 'hypothesis').textContent).toContain('Alle drei Teile sind da.');
    expect(section(el, 'run').textContent).toContain('Zahlen erfunden');
    expect(section(el, 'run').textContent).toContain('Lauf 1 von 5');
    expect(section(el, 'run').textContent).toContain('112.000');
    for (const id of ['hypothesis', 'plan', 'run']) expect(live(el, id).textContent).toBe('');
    expect(el.querySelector('.insight')).not.toBeNull();
    expect((el.textContent!.match(/Dynamic Yield/g) ?? []).length).toBe(1);
  });

  it('Hypothese: fehlender Grund und zwei Änderungen werden mit Zeichen und Wort angezeigt', async () => {
    const el = await render();
    const [because, believe] = fields(el);
    await type(because!, '');
    expect(section(el, 'hypothesis').textContent).toContain('Es fehlt der Grund');
    await type(believe!, 'größere Bilder und ein neuer Preis mehr Käufe bringen');
    expect(section(el, 'hypothesis').textContent).toContain('zwei Änderungen');
    expect(section(el, 'hypothesis').querySelectorAll('.ot-issues .icon').length).toBe(2);
  });

  it('Hypothese: leeres Mittelfeld meldet die fehlende Vermutung statt „Alle drei Teile sind da“', async () => {
    const el = await render();
    const [, believe] = fields(el);
    await type(believe!, '');
    expect(section(el, 'hypothesis').textContent).toContain('Es fehlt die Vermutung');
    const list = section(el, 'hypothesis').querySelector('.ot-issues')!;
    expect(list.textContent).toContain('Es fehlt die Vermutung');
    expect(list.textContent).not.toContain('Alle drei Teile sind da');
  });

  it('Planer: Randwerte ohne NaN oder Infinity, Warnung über 8 Wochen', async () => {
    const el = await render();
    const [base, mde, visits, share] = ranges(el, 'plan');
    await slide(base!, 1);
    await slide(mde!, 5);
    await slide(visits!, 0);
    await slide(share!, 10);
    const text = el.textContent!;
    expect(text).not.toMatch(/NaN|Infinity|undefined/);
    expect(section(el, 'plan').textContent).toContain('Über 8 Wochen');
    expect(section(el, 'plan').textContent).toContain('637.010');
    expect(live(el, 'plan').textContent).toContain('Über 8 Wochen');
  });

  it('Planer: am anderen Ende kürzer als eine Woche', async () => {
    const el = await render();
    const [base, mde, visits] = ranges(el, 'plan');
    await slide(base!, 10);
    await slide(mde!, 30);
    await slide(visits!, 5);
    expect(section(el, 'plan').textContent).toContain('Kürzer als eine Woche');
    expect(el.textContent).not.toMatch(/NaN|Infinity|undefined/);
  });

  it('Zuteilung vor Einwilligung: SRM schlägt an, das Ergebnis wird nicht gelesen', async () => {
    const el = await render();
    await click(switchByLabel(el, 'Zuteilung vor Einwilligung'));
    const run = section(el, 'run').textContent!;
    expect(run).toContain('Nicht auswerten: Aufteilung passt nicht');
    expect(run).toContain('passt nicht');
    expect(run).toContain('Erst die Aufteilung');
    expect(live(el, 'run').textContent).toContain('Nicht auswerten');
  });

  it('Doppeltes Ereignis: Abweichung im Werkzeug als „prüfen“ markiert', async () => {
    const el = await render();
    await click(switchByLabel(el, 'Doppeltes Ereignis'));
    const table = section(el, 'run').querySelector('table')!.textContent!;
    expect(table).toContain('prüfen');
    expect(section(el, 'run').querySelector('.insight')!.textContent).toContain('Abgleich mit dem Shop');
  });

  it('alle Fehlerquellen zugleich und jeder Effekt bleiben endlich', async () => {
    const el = await render();
    for (const label of ['Flackern', 'Zuteilung vor Einwilligung', 'Doppeltes Ereignis', 'Ereignis fehlt bei Adblocker']) {
      await click(switchByLabel(el, label));
    }
    const [effect] = ranges(el, 'run');
    for (const v of [-10, 0, 20]) {
      await slide(effect!, v);
      expect(el.textContent).not.toMatch(/NaN|Infinity|undefined/);
    }
  });

  it('Nächster Lauf zählt bis 5 und beginnt dann von vorn', async () => {
    const el = await render();
    const next = buttonByText(el, 'Nächster Lauf');
    await click(next);
    expect(section(el, 'run').textContent).toContain('Lauf 2 von 5');
    expect(live(el, 'run').textContent).not.toBe('');
    for (let i = 0; i < 4; i++) await click(next);
    expect(section(el, 'run').textContent).toContain('Lauf 1 von 5');
  });

  it('Tabelle im Scrollbereich mit Namen und Beschriftung', async () => {
    const el = await render();
    const region = section(el, 'run').querySelector('.table-scroll')!;
    expect(region.getAttribute('role')).toBe('region');
    expect(region.getAttribute('tabindex')).toBe('0');
    expect(region.getAttribute('aria-label')).toBeTruthy();
    expect(region.querySelector('caption')).not.toBeNull();
  });

  it('CSS nutzt nur vorhandene Tokens und schaltet Bewegung ab', () => {
    const used = [...new Set(css.match(/var\(--[a-z0-9-]+/g)?.map((v) => v.slice(4)))];
    for (const name of used) expect(tokens, name).toContain(`${name}:`);
    expect(css).toContain('prefers-reduced-motion');
    expect(css).not.toMatch(/#[0-9a-f]{3,6}\b/i);
  });
});
