import { describe, expect, it } from 'vitest';
import {
  HELP_ARTICLES,
  RAG_QUERIES,
  STOPWORDS,
  SYNONYMS,
  answer,
  buildPrompt,
  chunkArticles,
  evaluate,
  expandQuery,
  normalizeWords,
  retrieve,
  score,
  stem,
  tokenize,
  type Chunk,
  type RagSettings,
} from './retrieval';

const query = (id: string) => RAG_QUERIES.find((q) => q.id === id)!;
const DEFAULT: RagSettings = { k: 3, size: 2, synonyms: false, requireSources: true };
const hitsFor = (id: string, settings: Partial<RagSettings> = {}) => {
  const s = { ...DEFAULT, ...settings };
  return retrieve(query(id).text, s).map((h) => h.chunk);
};
const verdictFor = (id: string, settings: Partial<RagSettings> = {}) => {
  const s = { ...DEFAULT, ...settings };
  return answer(query(id), hitsFor(id, s), s.requireSources).verdict;
};

describe('Korpus und Anfragen', () => {
  it('12 Artikel H01–H12 mit Titel und 3 bis 6 Sätzen', () => {
    expect(HELP_ARTICLES.map((a) => a.id)).toEqual(['H01', 'H02', 'H03', 'H04', 'H05', 'H06', 'H07', 'H08', 'H09', 'H10', 'H11', 'H12']);
    for (const a of HELP_ARTICLES) {
      expect(a.title.length).toBeGreaterThan(0);
      expect(a.sentences.length).toBeGreaterThanOrEqual(3);
      expect(a.sentences.length).toBeLessThanOrEqual(6);
      for (const s of a.sentences) expect(s).toMatch(/[.!?]$/);
    }
  });

  it('10 feste Fragen; jede Stelle zeigt auf einen vorhandenen Satz', () => {
    expect(RAG_QUERIES.map((q) => q.id)).toEqual(['F01', 'F02', 'F03', 'F04', 'F05', 'F06', 'F07', 'F08', 'F09', 'F10']);
    for (const q of RAG_QUERIES) {
      expect(q.needs).toEqual(q.evidence.map((e) => e.article));
      for (const e of q.evidence) {
        const article = HELP_ARTICLES.find((a) => a.id === e.article);
        expect(article, `${q.id} ${e.article}`).toBeDefined();
        expect(article!.sentences[e.sentence], `${q.id} ${e.article} Satz ${e.sentence}`).toBeDefined();
      }
    }
  });

  it('mindestens zwei Fragen stammen aus AI-001, eine braucht zwei Artikel, eine hat keinen', () => {
    expect(RAG_QUERIES.filter((q) => q.fromAi001 !== undefined).length).toBeGreaterThanOrEqual(2);
    expect(RAG_QUERIES.filter((q) => q.needs.length === 2).map((q) => q.id)).toEqual(['F05']);
    expect(RAG_QUERIES.filter((q) => q.needs.length === 0).map((q) => q.id)).toEqual(['F06']);
    expect(query('F06').invented).toBeTruthy();
  });

  it('Rücksendung und Umtausch sind sich absichtlich ähnlich', () => {
    const words = (id: string) => new Set(HELP_ARTICLES.find((a) => a.id === id)!.sentences.flatMap(tokenize));
    const shared = [...words('H03')].filter((w) => words('H04').has(w));
    expect(shared.length).toBeGreaterThanOrEqual(4);
  });
});

describe('tokenize', () => {
  it('Kleinschreibung, Satzzeichen weg, Stoppwörter weg', () => {
    const t = tokenize('Wann kommt meine Bestellung?');
    expect(t).toContain('bestellung');
    expect(t).not.toContain('meine');
    expect(t).not.toContain('bestellung?');
  });

  it('kappt einfache Endungen, aber nur bei genug Rest', () => {
    expect(stem('rücksendungen')).toBe('rücksendung');
    expect(stem('laufschuhe')).toBe('laufschuh');
    expect(stem('jacken')).toBe('jack');
    expect(stem('unterwegs')).toBe('unterweg');
    expect(stem('tage')).toBe('tag');
    expect(stem('ja')).toBe('ja');
    expect(stem('es')).toBe('es');
  });

  it('nur Stoppwörter oder nur Zeichen ergeben eine leere Liste, ohne Ausnahme', () => {
    expect(tokenize('und die der')).toEqual([]);
    expect(tokenize('')).toEqual([]);
    expect(tokenize('   ?!… —– ;:')).toEqual([]);
    expect(tokenize('<script>alert(1)</script>')).toEqual(['script', 'alert', '1', 'script']);
  });

  it('sehr lange Eingabe läuft durch', () => {
    const long = 'Rücksendung '.repeat(5000);
    expect(tokenize(long)).toHaveLength(5000);
  });

  it('normalizeWords lässt Stoppwörter stehen und kappt nichts', () => {
    expect(normalizeWords('Wann kommt meine Bestellung?')).toEqual(['wann', 'kommt', 'meine', 'bestellung']);
    expect(STOPWORDS).toContain('meine');
  });
});

describe('chunkArticles', () => {
  it('Größe 2 ergibt je Artikel ceil(n/2) Abschnitte', () => {
    const chunks = chunkArticles(HELP_ARTICLES, 2);
    for (const a of HELP_ARTICLES) {
      expect(chunks.filter((c) => c.articleId === a.id)).toHaveLength(Math.ceil(a.sentences.length / 2));
    }
  });

  it('IDs wie H03-2, Zählung ab 1, Text aus den Sätzen', () => {
    const chunks = chunkArticles(HELP_ARTICLES, 2);
    const c = chunks.find((x) => x.id === 'H03-2')!;
    const a = HELP_ARTICLES.find((x) => x.id === 'H03')!;
    expect(c).toMatchObject({ articleId: 'H03', index: 2, first: 2, count: 2 });
    expect(c.text).toBe(`${a.sentences[2]} ${a.sentences[3]}`);
  });

  it('Größe 1 und 3', () => {
    const total = HELP_ARTICLES.reduce((n, a) => n + a.sentences.length, 0);
    expect(chunkArticles(HELP_ARTICLES, 1)).toHaveLength(total);
    expect(chunkArticles(HELP_ARTICLES, 3)).toHaveLength(HELP_ARTICLES.reduce((n, a) => n + Math.ceil(a.sentences.length / 3), 0));
  });
});

describe('expandQuery', () => {
  it('ohne Synonyme bleibt alles, wie es ist', () => {
    expect(expandQuery(['geld', 'zurück'], false)).toEqual(['geld', 'zurück']);
  });

  it('„Geld zurück“ wird um Erstattung ergänzt, doppelte Wörter fallen weg', () => {
    const e = expandQuery(['geld', 'zurück', 'geld'], true);
    expect(e.slice(0, 2)).toEqual(['geld', 'zurück']);
    expect(e).toContain('erstattung');
    expect(new Set(e).size).toBe(e.length);
  });

  it('jede Gruppe der Liste ist schon in Grundform', () => {
    for (const s of SYNONYMS) {
      for (const w of [...s.when, ...s.add]) expect(tokenize(w), w).toEqual([w]);
    }
  });
});

describe('score', () => {
  const chunks = chunkArticles(HELP_ARTICLES, 2);

  it('sortiert absteigend, Gleichstand nach ID, Punktzahl 0 fällt raus', () => {
    const [word] = tokenize('Rücksendeschein');
    expect(word).toBe('rücksendeschei');
    const result = score([word!], chunks);
    expect(result.length).toBeGreaterThan(0);
    for (const r of result) expect(r.score).toBeGreaterThan(0);
    for (let i = 1; i < result.length; i++) {
      const [a, b] = [result[i - 1]!, result[i]!];
      expect(a.score > b.score || (a.score === b.score && a.chunk.id < b.chunk.id)).toBe(true);
    }
    expect(result.every((r) => r.matched.includes(word!))).toBe(true);
    expect(new Set(result.map((r) => r.chunk.articleId))).toEqual(new Set(['H03', 'H04']));
  });

  it('keine Suchwörter oder kein Treffer: leere Liste', () => {
    expect(score([], chunks)).toEqual([]);
    expect(score(['xylophon'], chunks)).toEqual([]);
  });

  it('seltenes Wort zählt mehr als häufiges', () => {
    const one = (w: string) => score([w], chunks)[0]!.score;
    expect(one('weichspüler')).toBeGreaterThan(one('bestellung'));
  });
});

describe('buildPrompt', () => {
  const hits: Chunk[] = chunkArticles(HELP_ARTICLES, 2).slice(0, 2);

  it('nummerierte Quellen, dann die Frage', () => {
    const p = buildPrompt('Wie lange dauert die Lieferung?', hits);
    expect(p).toContain(`[1] (${hits[0]!.id}) ${hits[0]!.text}`);
    expect(p).toContain(`[2] (${hits[1]!.id}) ${hits[1]!.text}`);
    expect(p.trimEnd().endsWith('Frage: Wie lange dauert die Lieferung?')).toBe(true);
    expect(p).toContain('nur mit den Quellen');
  });

  it('ohne Treffer steht das im Prompt; ohne Quellenpflicht ändert sich die Anweisung', () => {
    expect(buildPrompt('x', [])).toContain('(keine Quellen gefunden)');
    expect(buildPrompt('x', hits, false)).not.toContain('nur mit den Quellen');
  });
});

describe('answer', () => {
  it('Synonym-Frage F04 findet ihren Artikel nur mit Synonymen', () => {
    for (const size of [1, 2, 3] as const) {
      for (const k of [1, 2, 3, 4, 5]) {
        expect(hitsFor('F04', { size, k }).some((c) => c.articleId === 'H05'), `size ${size} k ${k}`).toBe(false);
      }
    }
    expect(hitsFor('F04', { synonyms: true }).some((c) => c.articleId === 'H05')).toBe(true);
    expect(verdictFor('F04', { synonyms: true })).toBe('correct');
    expect(verdictFor('F04')).toBe('none');
  });

  it('Zwei-Artikel-Frage F05: unvollständig bei k = 1, richtig bei k ≥ 2', () => {
    expect(verdictFor('F05', { k: 1 })).toBe('incomplete');
    for (const k of [2, 3, 4, 5]) expect(verdictFor('F05', { k })).toBe('correct');
    const a = answer(query('F05'), hitsFor('F05', { k: 1 }), true);
    expect(a.sources).toHaveLength(1);
    expect(a.text).toContain(query('F05').evidence.find((e) => a.sources[0]!.startsWith(e.article))!.says);
  });

  it('Frage ohne Artikel F06: „nichts gefunden“ mit Quellenpflicht, erfunden ohne', () => {
    expect(verdictFor('F06')).toBe('none');
    expect(verdictFor('F06', { requireSources: false })).toBe('invented');
    expect(answer(query('F06'), hitsFor('F06'), false).text).toBe(query('F06').invented);
  });

  it('richtige Antwort nennt ihre Quellen mit Nummer', () => {
    const hits = hitsFor('F08');
    const a = answer(query('F08'), hits, true);
    expect(a.verdict).toBe('correct');
    const n = hits.findIndex((h) => h.id === a.sources[0]) + 1;
    expect(a.text).toContain(`[${n}]`);
  });

  it('eigene Eingabe wird nicht bewertet, auch leer nicht', () => {
    expect(answer('', [], true).verdict).toBe('unrated');
    expect(answer('', [], true).sources).toEqual([]);
    const hits = retrieve('Rücksendeschein', DEFAULT).map((h) => h.chunk);
    const own = answer('Rücksendeschein', hits, true);
    expect(own.verdict).toBe('unrated');
    expect(own.sources).toEqual(hits.map((h) => h.id));
  });
});

describe('evaluate', () => {
  const ALL: RagSettings[] = [];
  for (const k of [1, 2, 3, 4, 5]) for (const size of [1, 2, 3] as const) for (const synonyms of [false, true]) for (const requireSources of [false, true]) ALL.push({ k, size, synonyms, requireSources });

  it('perQuery deckt sich mit answer() je Frage, für alle 60 Einstellungen', () => {
    expect(ALL).toHaveLength(60);
    for (const s of ALL) {
      const e = evaluate(s);
      expect(e.perQuery).toEqual(RAG_QUERIES.map((q) => answer(q, retrieve(q.text, s).map((h) => h.chunk), s.requireSources).verdict));
      expect(e.found).toBeLessThanOrEqual(9);
      expect(e.correct).toBeLessThanOrEqual(10);
      expect(Number.isFinite(e.avgWords)).toBe(true);
    }
  });

  it('Quellenpflicht ändert die Trefferquote nicht, ohne sie gibt es nie „nichts gefunden“', () => {
    for (const s of ALL.filter((x) => x.requireSources)) {
      const without = evaluate({ ...s, requireSources: false });
      const withSources = evaluate(s);
      expect(without.found).toBe(withSources.found);
      expect(without.perQuery).not.toContain('none');
      expect(withSources.perQuery).not.toContain('invented');
    }
  });

  it('feste Zahlen: Standard, mit Synonymen, Abschnitte zu klein, beste Einstellung', () => {
    const pick = (s: RagSettings) => {
      const e = evaluate(s);
      return [e.found, e.answerable, e.correct, e.total, e.avgWords];
    };
    expect(pick(DEFAULT)).toEqual([6, 9, 7, 10, 50]);
    expect(pick({ ...DEFAULT, synonyms: true })).toEqual([8, 9, 9, 10, 53]);
    expect(pick({ ...DEFAULT, size: 1, synonyms: true })).toEqual([7, 9, 8, 10, 30]);
    expect(pick({ ...DEFAULT, size: 3, synonyms: true })).toEqual([9, 9, 10, 10, 75]);
    expect(pick({ ...DEFAULT, requireSources: false })).toEqual([6, 9, 6, 10, 50]);
  });
});

describe('eigene Eingaben am Rand (Review)', () => {
  const inputs = ['', '   ', 'und die', '?!?', '<b>"Rücksendung"</b> & 100 % ✓', 'ß'.repeat(10000), 'Rücksendung '.repeat(2000), '\u0000\n\t'];
  it('keine Ausnahme, Urteil immer „unrated“, Prompt immer mit Frage', () => {
    for (const text of inputs) {
      for (const synonyms of [false, true]) {
        const hits = retrieve(text, { k: 5, size: 2, synonyms }).map((h) => h.chunk);
        const a = answer(text, hits, true);
        expect(a.verdict).toBe('unrated');
        expect(buildPrompt(text, hits)).toContain(`Frage: ${text}`);
        if (tokenize(text).length === 0) expect(hits).toEqual([]);
      }
    }
  });
});
