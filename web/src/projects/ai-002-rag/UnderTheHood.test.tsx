import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { BM25, HELP_ARTICLES, RAG_QUERIES, answer, chunksOf, evaluate, retrieve, score, tokenize, type Chunk } from '../../ai/retrieval';
import { DEFAULT_SETTINGS as D, idfWeight } from './insights';
import UnderTheHood from './UnderTheHood';

const html = renderToStaticMarkup(
  <MemoryRouter>
    <UnderTheHood />
  </MemoryRouter>,
);
const prose = html
  .replace(/<[^>]+>/g, ' ')
  .replace(/&quot;/g, '"')
  .replace(/&#x27;/g, "'")
  .replace(/\s+/g, ' ');

describe('AI-002 Unter der Haube: zitierte Zahlen und Aussagen', () => {
  it('12 Hilfeartikel, 28 Abschnitte bei 2 Sätzen, 10 Fragen', () => {
    expect(HELP_ARTICLES).toHaveLength(12);
    expect(chunksOf(2)).toHaveLength(28);
    expect(RAG_QUERIES).toHaveLength(10);
    expect(prose).toContain('hier aus 12 Hilfeartikeln');
    expect(prose).toContain('bei 2 Sätzen gibt es 28 Abschnitte');
    expect(prose).toContain('die 10 Fragen sind erfunden');
  });

  it('Grundform: nur -en, -e, -n, -s ab, „Laufschuhe“ wird „laufschuh“; Füllwörter fallen weg', () => {
    expect(tokenize('Laufschuhe')).toEqual(['laufschuh']);
    expect(tokenize('und die ich')).toEqual([]);
    expect(prose).toContain('Endungen -en, -e, -n und -s ab, so wird aus „Laufschuhe“ „laufschuh“');
  });

  it('Formel mit allen Termen, k1 = 1,2 und b = 0,75', () => {
    expect(BM25).toEqual({ k1: 1.2, b: 0.75 });
    expect(prose).toContain('idf(w) · f · (k1 + 1) / (f + k1 · (1 − b + b · L / Lø))');
    expect(prose).toContain('idf(w) = ln(1 + (N − n + 0,5) / (n + 0,5))');
    expect(prose).toContain('k1 = 1,2 und b = 0,75');
  });

  it('seltene Wörter wiegen schwer: Zahlen für „Artikel“ und „Weichspüler“', () => {
    const common = idfWeight('Artikel');
    const rare = idfWeight('Weichspüler');
    expect(common.n).toBeGreaterThan(rare.n);
    expect(rare.n).toBeGreaterThan(0);
    expect(common.idf).toBeLessThan(rare.idf);
    const f = (n: number) => n.toFixed(2).replace('.', ',');
    expect(prose).toContain(`steht „Artikel“ in ${common.n} von 28 Abschnitten und bekommt das Gewicht ${f(common.idf)}, „Weichspüler“ steht in ${rare.n} und bekommt ${f(rare.idf)}`);
  });

  it('ein langer Abschnitt mit einem Treffwort zählt weniger als ein kurzer', () => {
    const mk = (id: string, t: string): Chunk => ({ id, articleId: id, index: 1, first: 0, count: 1, text: t });
    const [a, b] = score(['umtausch'], [mk('A', 'Umtausch geht.'), mk('B', 'Umtausch geht, wenn Größe, Farbe oder Schnitt nicht passen und alles ungetragen ist.')]);
    expect([a!.chunk.id, b!.chunk.id]).toEqual(['A', 'B']);
    expect(a!.score).toBeGreaterThan(b!.score);
    expect(prose).toContain('Ein langer Abschnitt mit einem Treffwort zählt weniger als ein kurzer.');
  });

  it('Geld zurück findet die Erstattung nur mit Synonymen', () => {
    const q = RAG_QUERIES.find((x) => x.id === 'F04')!;
    const ok = (synonyms: boolean) => answer(q, retrieve(q.text, { ...D, synonyms }).map((h) => h.chunk), true).verdict;
    expect([ok(false), ok(true)]).toEqual(['none', 'correct']);
    expect(prose).toContain('Wer „Geld zurück“ fragt, findet den Artikel zur Erstattung nur, wenn eine Synonymliste „Erstattung“ ergänzt.');
  });

  it('Abschnittsgröße: Trefferquote und Länge der Quellen aus evaluate()', () => {
    const [s1, s2, s3] = ([1, 2, 3] as const).map((size) => evaluate({ ...D, synonyms: true, size }));
    expect([s1!.found, s2!.found, s3!.found]).toEqual([7, 8, 9]);
    expect([s1!.avgWords, s2!.avgWords, s3!.avgWords]).toEqual([30, 53, 75]);
    expect(prose).toContain('Mit Synonymen und k = 3 findet die Suche die nötige Stelle bei 1 Satz je Abschnitt in 7 von 9 Fragen, bei 2 Sätzen in 8, bei 3 Sätzen in 9.');
    expect(prose).toContain('im Mittel 30, 53 und 75 Wörter');
  });

  it('ohne Quellenpflicht: erfundene Zusage zum Abholen, obwohl es keinen Artikel gibt', () => {
    const q = RAG_QUERIES.find((x) => x.id === 'F06')!;
    expect(q.evidence).toEqual([]);
    expect(answer(q, retrieve(q.text, D).map((h) => h.chunk), false).verdict).toBe('invented');
    expect(prose).toContain('Bei der Frage nach dem Abholen im Laden gibt es gar keinen Artikel');
  });

  it('Embeddings nur beschrieben, ohne Zahlen; Verweis auf AI-001 und Wikipedia', () => {
    const part = prose.slice(prose.indexOf('Was Embeddings anders machen'), prose.indexOf('Warum Quellen'));
    expect(part).not.toMatch(/\d/);
    expect(part).toContain('Die Demo nutzt nur die Wortsuche');
    expect(html).toContain('href="/projekt/AI-001"');
    expect(html).toContain('https://de.wikipedia.org/wiki/Okapi_BM25');
    expect(html).toContain('rel="noreferrer"');
  });
});
