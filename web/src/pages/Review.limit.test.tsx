// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Review } from './Review';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Eigene Karten brauchen nur ein bekanntes Projekt; so hängt der Test an keinem Inhalt.
let due: { cardId: string; projectId: string; box: number; dueAt: string; front: string; back: string }[] = [];
const card = (i: number) => ({
  cardId: `own-${i}`,
  projectId: 'A-001',
  box: 1,
  dueAt: '2026-12-20T10:00:00.000Z',
  front: `Frage ${i}`,
  back: `Antwort ${i}`,
});

let root: Root | null = null;
let host: HTMLElement | null = null;

const flush = () =>
  act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });

async function render(path = '/lernrunde') {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () =>
    root!.render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={[path]}>
          <Review />
        </MemoryRouter>
      </QueryClientProvider>,
    ),
  );
  await flush();
  return host;
}

const button = (text: string) =>
  [...host!.querySelectorAll('button')].find((b) => b.textContent?.includes(text)) as HTMLButtonElement | undefined;

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === 'POST' && url.includes('/api/review/')) {
        const id = decodeURIComponent(url.split('/').pop()!);
        due = due.filter((c) => c.cardId !== id);
        return Response.json({ box: 2, dueAt: '2026-12-22T10:00:00.000Z' });
      }
      if (url.endsWith('/api/review/due')) return Response.json(due);
      return Response.json({});
    }),
  );
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function rateAll(n: number) {
  for (let i = 0; i < n; i++) {
    await act(async () => button('Antwort zeigen')!.click());
    await act(async () => button('Gewusst')!.click());
    await flush();
  }
}

describe('Lernrunde mit Höchstzahl', () => {
  it('ohne Wahl: alle Karten in einer Runde', async () => {
    due = Array.from({ length: 12 }, (_, i) => card(i + 1));
    await render();
    expect(button('Alle lernen')).toBeDefined();
    await act(async () => button('Alle lernen')!.click());
    expect(host!.textContent).toContain('1 von 12');
  });

  it('10 je Runde: erst 10, dann „Noch 2 Karten fällig“ und die nächste Runde', async () => {
    localStorage.setItem('hub-lernrunde-max', '10');
    due = Array.from({ length: 12 }, (_, i) => card(i + 1));
    await render();
    // Die Übersicht zählt weiter alle.
    expect(host!.textContent).toContain('12 Karten fällig');
    await act(async () => button('10 Karten lernen')!.click());
    expect(host!.textContent).toContain('1 von 10');
    await rateAll(10);
    expect(host!.textContent).toContain('Lernrunde geschafft');
    expect(host!.textContent).toContain('Noch 2 Karten fällig');
    await act(async () => button('Nächste Runde')!.click());
    await flush();
    expect(host!.textContent).toContain('1 von 2');
    expect(host!.textContent).toContain('Frage 11');
  });

  it('gesperrter Speicher: alle, keine Ausnahme', async () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('gesperrt', 'SecurityError');
    });
    due = Array.from({ length: 12 }, (_, i) => card(i + 1));
    await render();
    expect(button('Alle lernen')).toBeDefined();
  });
});
