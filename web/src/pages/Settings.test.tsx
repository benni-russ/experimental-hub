// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Settings } from './Settings';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const at = '2026-12-20T10:00:00.000Z';
const exportData = {
  schemaVersion: 2,
  progress: [
    { projectId: 'A-001', startedAt: at, lastOpenedAt: at },
    { projectId: 'A-001.1', startedAt: at, lastOpenedAt: at },
  ],
  notes: [{ projectId: 'A-001', note: 'x', postIdea: '', updatedAt: at }],
  reflections: [],
  quizAttempts: [],
  ownCards: [],
  cardState: [{ cardId: 'A-001-card-01', projectId: 'A-001', box: 1, dueAt: at, lastReviewedAt: null }],
};

let root: Root | null = null;
let host: HTMLElement | null = null;
let calls: { method: string; url: string }[] = [];
let deleteStatus = 204;

function stubFetch() {
  calls = [];
  deleteStatus = 204;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const method = init?.method ?? 'GET';
      calls.push({ method, url });
      if (method === 'DELETE') return deleteStatus === 204 ? new Response(null, { status: 204 }) : Response.json({ error: 'weg' }, { status: deleteStatus });
      if (url.endsWith('/api/state')) {
        return Response.json({ progress: exportData.progress, answeredReflections: [], dueCount: 0 });
      }
      if (url.endsWith('/api/export')) return Response.json(exportData);
      return new Response('{}', { status: 404 });
    }),
  );
}

async function render() {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () =>
    root!.render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <Settings />
        </MemoryRouter>
      </QueryClientProvider>,
    ),
  );
  // Anfragen abwarten
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
  return host;
}

const button = (el: HTMLElement, text: string) =>
  [...el.querySelectorAll('button')].find((b) => b.textContent?.includes(text)) as HTMLButtonElement;

beforeEach(() => {
  stubFetch();
  localStorage.clear();
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = null;
  host = null;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('data-modus');
});

describe('Einstellungen', () => {
  it('vier Abschnitte, Vorgaben ohne gespeicherte Wahl', async () => {
    const el = await render();
    expect([...el.querySelectorAll('h2')].map((h) => h.textContent)).toEqual([
      'Darstellung',
      'Lernrunde',
      'Daten sichern',
      'Lernstand zurücksetzen',
    ]);
    expect(button(el, 'Wie das System').getAttribute('aria-pressed')).toBe('true');
    expect(button(el, 'Alle').getAttribute('aria-pressed')).toBe('true');
  });

  it('Darstellung und Lernrunde werden gemerkt', async () => {
    const el = await render();
    await act(async () => button(el, 'Dunkel').click());
    expect(localStorage.getItem('hub-modus')).toBe('dunkel');
    expect(document.documentElement.getAttribute('data-modus')).toBe('dunkel');
    await act(async () => button(el, 'Wie das System').click());
    expect(localStorage.getItem('hub-modus')).toBeNull();
    expect(document.documentElement.hasAttribute('data-modus')).toBe(false);
    await act(async () => button(el, '20').click());
    expect(localStorage.getItem('hub-lernrunde-max')).toBe('20');
    expect(button(el, '20').getAttribute('aria-pressed')).toBe('true');
  });

  it('gesperrter Speicher: Seite läuft, Wahl gilt bis zum Neuladen', async () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('gesperrt', 'SecurityError');
    });
    const el = await render();
    expect(button(el, 'Wie das System').getAttribute('aria-pressed')).toBe('true');
    await act(async () => button(el, 'Hell').click());
    expect(button(el, 'Hell').getAttribute('aria-pressed')).toBe('true');
    await act(async () => button(el, '10').click());
    expect(button(el, '10').getAttribute('aria-pressed')).toBe('true');
  });

  it('Zurücksetzen trifft genau die gewählte ID, Dialog nennt, was verschwindet', async () => {
    localStorage.setItem('hub-code:A-001-code-01', '{}');
    localStorage.setItem('hub-code:A-001.1-code-01', '{}');
    const el = await render();
    const select = el.querySelector('select') as HTMLSelectElement;
    expect([...select.options].map((o) => o.value)).toEqual(['', 'alles', 'A-001', 'A-001.1']);
    expect(button(el, 'Zurücksetzen …').disabled).toBe(true);

    await act(async () => {
      select.value = 'A-001';
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await act(async () => button(el, 'Zurücksetzen …').click());
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    const dialog = el.querySelector('dialog') as HTMLDialogElement;
    expect(dialog).not.toBeNull();
    expect(dialog.textContent).toContain('1 Notiz');
    expect(dialog.textContent).toContain('Lernstand von 1 Karte');
    expect(dialog.textContent).toContain('1 Code-Entwurf in diesem Browser');
    expect(dialog.textContent).toContain('vorher');
    expect(document.activeElement?.textContent).toBe('Abbrechen');

    await act(async () => button(dialog, 'Endgültig zurücksetzen').click());
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(calls.filter((c) => c.method === 'DELETE').map((c) => c.url)).toEqual(['/api/projects/A-001/progress']);
    expect(localStorage.getItem('hub-code:A-001-code-01')).toBeNull();
    expect(localStorage.getItem('hub-code:A-001.1-code-01')).toBe('{}');
    expect(el.querySelector('dialog')).toBeNull();
    expect(el.textContent).toContain('ist zurückgesetzt');
  });

  async function openDialog(el: HTMLElement, id = 'A-001') {
    const select = el.querySelector('select') as HTMLSelectElement;
    await act(async () => {
      select.value = id;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await act(async () => button(el, 'Zurücksetzen …').click());
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    return el.querySelector('dialog') as HTMLDialogElement;
  }
  const settle = () =>
    act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

  it('Abbrechen gibt den Fokus an den auslösenden Knopf zurück', async () => {
    const el = await render();
    const dialog = await openDialog(el);
    await act(async () => button(dialog, 'Abbrechen').click());
    expect(el.querySelector('dialog')).toBeNull();
    expect(document.activeElement).toBe(button(el, 'Zurücksetzen …'));
  });

  it('Esc gibt den Fokus an den auslösenden Knopf zurück', async () => {
    const el = await render();
    const dialog = await openDialog(el);
    await act(async () => {
      dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    });
    expect(el.querySelector('dialog')).toBeNull();
    expect(document.activeElement).toBe(button(el, 'Zurücksetzen …'));
  });

  it('nach dem Zurücksetzen steht der Fokus auf der Statusmeldung', async () => {
    const el = await render();
    const dialog = await openDialog(el);
    await act(async () => button(dialog, 'Endgültig zurücksetzen').click());
    await settle();
    expect(el.querySelector('dialog')).toBeNull();
    expect(document.activeElement?.getAttribute('role')).toBe('status');
    expect(document.activeElement?.textContent).toContain('ist zurückgesetzt');
  });

  it('404 beim Zurücksetzen: Erfolg und frischer Lernstand vom Server', async () => {
    deleteStatus = 404;
    const el = await render();
    const dialog = await openDialog(el);
    const before = calls.filter((c) => c.method === 'GET' && c.url.endsWith('/api/state')).length;
    await act(async () => button(dialog, 'Endgültig zurücksetzen').click());
    await settle();
    await settle();
    expect(el.textContent).toContain('ist zurückgesetzt');
    expect(calls.filter((c) => c.method === 'GET' && c.url.endsWith('/api/state')).length).toBeGreaterThan(before);
  });
});
