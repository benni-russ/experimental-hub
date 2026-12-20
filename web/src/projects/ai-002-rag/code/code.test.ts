import { describe, expect, it } from 'vitest';
import { HELP_ARTICLES, RAG_QUERIES, STOPWORDS, buildPrompt, chunkArticles, normalizeWords, retrieve } from '../../../ai/retrieval';
import { runChecks } from '../../../codeTask/runChecks';
import type { CheckModule, RunResult } from '../../../codeTask/types';
import { meta } from '../content';
import checks01, { CASES } from './01.checks';
import checks02, { CHUNKS } from './02.checks';
import checks03, { HITS } from './03.checks';

const MODULES: Record<string, CheckModule> = {
  'AI-002-code-01': checks01,
  'AI-002-code-02': checks02,
  'AI-002-code-03': checks03,
};

const failures = (r: RunResult) => (r.status === 'ok' ? r.results.filter((c) => !c.passed) : [r]);
const solutionOf = (n: number) => meta.codeTasks?.[n]?.solution ?? '';
// Die Musterlösung als Funktion, so wie der Worker sie aufruft, mit denselben Globals.
const load = <T,>(n: number, globals: Record<string, unknown> = {}) =>
  (new Function(...Object.keys(globals), solutionOf(n)) as (...a: unknown[]) => T)(...Object.values(globals));

const coreWords = (text: string) => normalizeWords(text).filter((w) => !STOPWORDS.includes(w));

describe('AI-002 Code-Aufgaben', () => {
  it('es sind genau diese drei', () => {
    expect(meta.codeTasks?.map((t) => t.id)).toEqual(['AI-002-code-01', 'AI-002-code-02', 'AI-002-code-03']);
    expect(checks01.exportsNeeded).toEqual(['tokenize']);
    expect(checks02.exportsNeeded).toEqual(['topK']);
    expect(checks03.exportsNeeded).toEqual(['buildPrompt']);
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

describe('AI-002 Musterlösungen gegen den Kern', () => {
  it('Aufgabe 1 zerlegt wie der Kern ohne Grundform, für jeden Satz und jede Frage', () => {
    const { tokenize } = load<{ tokenize: (t: string) => string[] }>(0, { STOPWORDS: [...STOPWORDS] });
    const texts = [...HELP_ARTICLES.flatMap((a) => a.sentences), ...RAG_QUERIES.map((q) => q.text)];
    for (const t of texts) expect(tokenize(t), t).toEqual(coreWords(t));
    for (const [, text, expected] of CASES) expect(coreWords(text), text).toEqual(expected);
  });

  it('die Wörter der Prüfung 2 sind Auszüge aus Abschnitten des Hilfe-Centers (2 Sätze)', () => {
    const chunks = chunkArticles(HELP_ARTICLES, 2);
    for (const c of CHUNKS) {
      const core = chunks.find((x) => x.id === c.id)!;
      const words = coreWords(core.text);
      for (const w of c.words) expect(words, `${c.id} ${w}`).toContain(w);
    }
  });

  it('Aufgabe 3 baut genau den Prompt der Demo, für jede Frage mit der Standardeinstellung', () => {
    const { buildPrompt: own } = load<{ buildPrompt: (q: string, h: { id: string; text: string }[]) => string }>(2, {
      INSTRUCTION: buildPrompt('', []).split('\n')[0],
    });
    for (const q of RAG_QUERIES) {
      for (const k of [1, 3, 5]) {
        const hits = retrieve(q.text, { k, size: 2, synonyms: true }).map((h) => h.chunk);
        expect(own(q.text, hits), `${q.id} k ${k}`).toBe(buildPrompt(q.text, hits));
      }
    }
    expect(own('x', [])).toBe(buildPrompt('x', []));
    const core = chunkArticles(HELP_ARTICLES, 1);
    for (const h of HITS) expect(core.some((c) => c.text === h.text), h.id).toBe(true);
  });
});

// Typische Fehler: Jede Variante ist die Musterlösung mit genau einer Änderung.
describe('AI-002 Prüfungen erkennen typische Fehler', () => {
  const failed = async (module: CheckModule, code: string) => {
    const r = await runChecks(module, code);
    expect(r.status).toBe('ok');
    return r.status === 'ok' ? r.results.filter((c) => !c.passed).map((c) => c.name) : [];
  };
  const mutate = (n: number, from: string, to: string) => {
    expect(solutionOf(n), `Musterlösung enthält ${from}`).toContain(from);
    return solutionOf(n).replace(from, to);
  };

  it('tokenize: ohne u-Flag zerfallen Umlaute', async () => {
    const names = await failed(checks01, mutate(0, "/[^\\p{L}\\p{N}]+/gu, ' '", "/[^a-z0-9]+/g, ' '"));
    expect(names).toContain('Umlaute und ß bleiben Buchstaben');
  });

  it('tokenize: Kleinschreibung vergessen', async () => {
    const names = await failed(checks01, mutate(0, '    .toLowerCase()\n', ''));
    expect(names).toContain('Großbuchstaben werden klein');
  });

  it('tokenize: leere Stücke bleiben stehen', async () => {
    const names = await failed(checks01, mutate(0, 'w.length > 0 && ', ''));
    expect(names).toContain('Nur Zeichen ergeben eine leere Liste');
  });

  it('tokenize: Stoppwörter bleiben stehen', async () => {
    const names = await failed(checks01, mutate(0, ' && !STOPWORDS.includes(w)', ''));
    expect(names).toContain('Beispiel aus der Aufgabe');
  });

  it('topK: Nullen bleiben drin', async () => {
    const names = await failed(checks02, mutate(1, '    .filter((hit) => hit.count > 0)\n', ''));
    expect(names).toContain('Abschnitte ohne Treffer fallen weg');
  });

  it('topK: Gleichstand nicht nach ID', async () => {
    const names = await failed(checks02, mutate(1, ' || (a.id < b.id ? -1 : 1)', ''));
    expect(names).toContain('Gleichstand nach ID aufsteigend');
  });

  it('topK: doppelte Suchwörter zählen doppelt', async () => {
    const names = await failed(checks02, mutate(1, 'const unique = [...new Set(words)];', 'const unique = words;'));
    expect(names).toContain('Ein doppeltes Suchwort zählt auch nur einmal');
  });

  it('topK: aufsteigend statt absteigend', async () => {
    const names = await failed(checks02, mutate(1, 'b.count - a.count', 'a.count - b.count'));
    expect(names).toContain('Bester Abschnitt zuerst');
  });

  it('buildPrompt: Nummern ab 0', async () => {
    const names = await failed(checks03, mutate(2, '[${i + 1}]', '[${i}]'));
    expect(names).toContain('Zwei Treffer, nummeriert ab 1');
  });

  it('buildPrompt: ohne Treffer fehlt der Hinweis', async () => {
    const names = await failed(checks03, mutate(2, "hits.length === 0 ? ['(keine Quellen gefunden)'] : ", ''));
    expect(names).toContain('Ohne Treffer steht das im Prompt');
  });

  it('buildPrompt: ID der Quelle fehlt', async () => {
    const names = await failed(checks03, mutate(2, ' (${hit.id})', ''));
    expect(names).toContain('Ein Treffer');
  });
});
