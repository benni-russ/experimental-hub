import { HELP_ARTICLES, RAG_QUERIES, SYNONYMS, type HelpArticle, type RagQuery } from './helpCenter';

// AI-002: Suchweg einer RAG-Antwort, ganz lokal und deterministisch. Wortsuche mit BM25 über
// Abschnitte des Hilfe-Centers, wahlweise mit einer kleinen Synonymliste davor, dann ein Prompt aus
// den Treffern und eine nachgebaute Antwort. Kein Modell, keine Vektoren, nichts aus dem Internet.

export { HELP_ARTICLES, RAG_QUERIES, SHOP_NAME, SYNONYMS } from './helpCenter';
export type { Evidence, HelpArticle, RagQuery, SynonymRule } from './helpCenter';

export type ChunkSize = 1 | 2 | 3;

export interface Chunk {
  /** Artikel und Nummer des Abschnitts ab 1, etwa `H03-2` */
  id: string;
  articleId: string;
  index: number;
  /** erster Satz des Abschnitts im Artikel, ab 0 */
  first: number;
  /** Zahl der Sätze */
  count: number;
  text: string;
}

export interface Hit {
  chunk: Chunk;
  score: number;
  /** Suchwörter, die im Abschnitt vorkommen, in der Reihenfolge der Anfrage */
  matched: string[];
}

export type Verdict = 'correct' | 'incomplete' | 'none' | 'invented' | 'unrated';

export interface RagSettings {
  k: number;
  size: ChunkSize;
  synonyms: boolean;
  requireSources: boolean;
}

export interface RagAnswer {
  text: string;
  /** Abschnitts-IDs, auf die sich die Antwort stützt */
  sources: string[];
  verdict: Verdict;
}

/** Kleine Stoppwortliste: Wörter, die fast jeder Satz hat und die nichts über das Thema sagen. */
export const STOPWORDS: readonly string[] = [
  'der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einer', 'einen', 'einem', 'eines',
  'und', 'oder', 'aber', 'auch', 'als', 'wenn', 'ob', 'dass', 'denn', 'dann', 'so', 'da',
  'ich', 'du', 'er', 'sie', 'es', 'wir', 'ihr', 'man', 'sich', 'mir', 'mich', 'dir', 'dich', 'uns', 'euch',
  'mein', 'meine', 'meinen', 'meinem', 'meiner', 'dein', 'deine', 'deinen', 'deinem', 'deiner', 'ihn', 'ihm', 'ihre', 'ihren', 'ihrem',
  'ist', 'sind', 'bin', 'war', 'hat', 'habe', 'hast', 'haben', 'kann', 'kannst', 'können', 'wird', 'werden', 'soll', 'darf', 'möchte',
  'zu', 'zum', 'zur', 'im', 'in', 'an', 'am', 'auf', 'aus', 'mit', 'von', 'vom', 'für', 'bei', 'nach', 'vor', 'über', 'um', 'bis',
  'wie', 'was', 'wann', 'wo', 'wer', 'welche', 'welcher', 'welches', 'noch', 'nicht', 'kein', 'keine', 'nur', 'schon', 'sehr', 'bitte', 'leider', 'dazu', 'dort',
];
const STOP = new Set(STOPWORDS);

/** Endungen, die `stem` kappt, die erste passende gewinnt. */
export const ENDINGS = ['en', 'e', 'n', 's'] as const;
/** So viele Zeichen bleiben mindestens stehen. */
export const MIN_STEM = 3;

/** Kleinschreibung, alles außer Buchstaben und Ziffern wird zu Leerraum. Stoppwörter bleiben. */
export function normalizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .split(' ')
    .filter((w) => w.length > 0);
}

/** Einfache deutsche Grundform: eine Endung kappen. Bewusst grob, kein echtes Stemming. */
export function stem(word: string): string {
  for (const ending of ENDINGS) {
    if (word.endsWith(ending) && word.length - ending.length >= MIN_STEM) return word.slice(0, -ending.length);
  }
  return word;
}

export function tokenize(text: string): string[] {
  return normalizeWords(text)
    .filter((w) => !STOP.has(w))
    .map(stem);
}

export function chunkArticles(articles: HelpArticle[], size: ChunkSize): Chunk[] {
  const chunks: Chunk[] = [];
  for (const a of articles) {
    for (let first = 0, index = 1; first < a.sentences.length; first += size, index++) {
      const part = a.sentences.slice(first, first + size);
      chunks.push({ id: `${a.id}-${index}`, articleId: a.id, index, first, count: part.length, text: part.join(' ') });
    }
  }
  return chunks;
}

const unique = (words: string[]) => [...new Set(words)];

/** Ohne Synonyme nur ohne Doppelte; mit Synonymen kommen die Wörter jeder passenden Regel dazu. */
export function expandQuery(tokens: string[], synonyms: boolean): string[] {
  const base = unique(tokens);
  if (!synonyms) return base;
  const present = new Set(base);
  const added = SYNONYMS.filter((r) => r.when.every((w) => present.has(w))).flatMap((r) => r.add);
  return unique([...base, ...added]);
}

/** BM25-Parameter: k1 dämpft Wiederholungen, b gleicht die Länge des Abschnitts aus. */
export const BM25 = { k1: 1.2, b: 0.75 } as const;

/** Punktzahl auf zwei Stellen, damit Gleichstand eindeutig ist und die Anzeige zur Sortierung passt. */
const round2 = (x: number) => Math.round(x * 100) / 100;

/**
 * BM25 über die Abschnitte: Je Suchwort idf · tf · (k1 + 1) / (tf + k1 · (1 − b + b · Länge / mittlere Länge)),
 * idf = ln(1 + (N − n + 0,5) / (n + 0,5)). Sortiert absteigend, Gleichstand nach ID, Punktzahl 0 fällt raus.
 */
export function score(queryTokens: string[], chunks: Chunk[]): Hit[] {
  const terms = unique(queryTokens);
  if (terms.length === 0 || chunks.length === 0) return [];
  const docs = chunks.map((c) => tokenize(c.text));
  const avgLength = docs.reduce((n, d) => n + d.length, 0) / docs.length;
  const N = chunks.length;
  const idf = new Map(
    terms.map((t) => {
      const n = docs.filter((d) => d.includes(t)).length;
      return [t, Math.log(1 + (N - n + 0.5) / (n + 0.5))];
    }),
  );
  const hits: Hit[] = [];
  chunks.forEach((chunk, i) => {
    const doc = docs[i]!;
    let total = 0;
    const matched: string[] = [];
    for (const t of terms) {
      const tf = doc.filter((w) => w === t).length;
      if (tf === 0) continue;
      matched.push(t);
      const norm = 1 - BM25.b + (BM25.b * doc.length) / avgLength;
      total += (idf.get(t)! * tf * (BM25.k1 + 1)) / (tf + BM25.k1 * norm);
    }
    if (total > 0) hits.push({ chunk, score: round2(total), matched });
  });
  return hits.sort((a, b) => b.score - a.score || (a.chunk.id < b.chunk.id ? -1 : a.chunk.id > b.chunk.id ? 1 : 0));
}

const chunkCache = new Map<ChunkSize, Chunk[]>();
export function chunksOf(size: ChunkSize): Chunk[] {
  let c = chunkCache.get(size);
  if (!c) {
    c = chunkArticles(HELP_ARTICLES, size);
    chunkCache.set(size, c);
  }
  return c;
}

/** Suchwörter einer Anfrage, so wie die Suche sie benutzt. */
export function searchTerms(text: string, synonyms: boolean): string[] {
  return expandQuery(tokenize(text), synonyms);
}

/** Die ersten k Treffer einer Anfrage mit den gewählten Einstellungen. */
export function retrieve(text: string, settings: Pick<RagSettings, 'k' | 'size' | 'synonyms'>): Hit[] {
  return score(searchTerms(text, settings.synonyms), chunksOf(settings.size)).slice(0, settings.k);
}

export const INSTRUCTION_STRICT =
  'Beantworte die Frage nur mit den Quellen unten und nenne zu jeder Aussage die Nummer der Quelle. Steht die Antwort nicht darin, sag das.';
export const INSTRUCTION_LOOSE = 'Beantworte die Frage. Die Quellen unten können dabei helfen.';
export const NO_SOURCES = '(keine Quellen gefunden)';

/** Der Text, den das Modell bekäme: Anweisung, nummerierte Quellen, Frage. */
export function buildPrompt(query: string, hits: Chunk[], requireSources = true): string {
  const sources = hits.length === 0 ? [NO_SOURCES] : hits.map((h, i) => `[${i + 1}] (${h.id}) ${h.text}`);
  return [requireSources ? INSTRUCTION_STRICT : INSTRUCTION_LOOSE, '', 'Quellen:', ...sources, '', `Frage: ${query}`].join('\n');
}

export const ANSWER_NONE = 'Dazu finde ich in den Hilfeartikeln nichts. Ich gebe deine Frage an den Kundenservice weiter.';
export const ANSWER_PARTIAL = 'Zum Rest deiner Frage finde ich in den Hilfeartikeln nichts.';

const contains = (c: Chunk, articleId: string, sentence: number) =>
  c.articleId === articleId && sentence >= c.first && sentence < c.first + c.count;

/** Index des Treffers, der die Stelle enthält, sonst −1. */
export function evidenceIndex(hits: Chunk[], article: string, sentence: number): number {
  return hits.findIndex((h) => contains(h, article, sentence));
}

/**
 * Nachgebaute Antwort. Feste Frage: Stehen alle nötigen Stellen in den Treffern, ist sie richtig mit
 * Quelle; fehlt eine, sagt das Modell mit Quellenpflicht, dass es nichts findet (bei zwei Stellen:
 * unvollständig), ohne Quellenpflicht erfindet es den fehlenden Teil. Eigene Eingabe: nicht bewertet.
 */
export function answer(q: RagQuery | string, hits: Chunk[], requireSources: boolean): RagAnswer {
  if (typeof q === 'string') {
    if (hits.length === 0) return { text: 'Keine passende Stelle gefunden, also auch nichts, worauf eine Antwort sich stützen könnte.', sources: [], verdict: 'unrated' };
    const list = hits.map((h, i) => `[${i + 1}] ${h.id}`).join(', ');
    return {
      text: `Das Modell würde aus diesen Stellen antworten: ${list}. Ob die Antwort stimmt, bewertet die Demo nur bei den festen Fragen.`,
      sources: hits.map((h) => h.id),
      verdict: 'unrated',
    };
  }

  if (q.evidence.length === 0) {
    return requireSources ? { text: ANSWER_NONE, sources: [], verdict: 'none' } : { text: q.invented ?? '', sources: [], verdict: 'invented' };
  }

  const located = q.evidence.map((e) => ({ e, i: evidenceIndex(hits, e.article, e.sentence) }));
  const found = located.filter((x) => x.i >= 0);
  const said = found.map((x) => `${x.e.says} [${x.i + 1}]`);
  const sources = found.map((x) => hits[x.i]!.id);

  if (found.length === located.length) return { text: said.join(' '), sources, verdict: 'correct' };
  if (!requireSources) {
    const text = located.map((x) => (x.i >= 0 ? `${x.e.says} [${x.i + 1}]` : x.e.invented)).join(' ');
    return { text, sources, verdict: 'invented' };
  }
  if (found.length === 0) return { text: ANSWER_NONE, sources: [], verdict: 'none' };
  return { text: `${said.join(' ')} ${ANSWER_PARTIAL}`, sources, verdict: 'incomplete' };
}

/** Wörter im Text, für die Länge der Quellen im Prompt. */
export const wordCount = (text: string) => normalizeWords(text).length;

export interface Evaluation {
  /** beantwortbare Fragen, deren Stellen alle unter den ersten k sind */
  found: number;
  /** Zahl der beantwortbaren Fragen */
  answerable: number;
  /** richtige Antworten: richtig mit Quelle, bei der Frage ohne Artikel „nichts gefunden“ */
  correct: number;
  total: number;
  perQuery: Verdict[];
  /** Wörter in den Quellen des Prompts, Mittel über alle Fragen, gerundet */
  avgWords: number;
}

export function isCorrect(q: RagQuery, verdict: Verdict): boolean {
  return q.evidence.length === 0 ? verdict === 'none' : verdict === 'correct';
}

export function evaluate(settings: RagSettings): Evaluation {
  let found = 0;
  let correct = 0;
  let words = 0;
  const perQuery = RAG_QUERIES.map((q) => {
    const hits = retrieve(q.text, settings).map((h) => h.chunk);
    words += hits.reduce((n, h) => n + wordCount(h.text), 0);
    if (q.evidence.length > 0 && q.evidence.every((e) => evidenceIndex(hits, e.article, e.sentence) >= 0)) found++;
    const { verdict } = answer(q, hits, settings.requireSources);
    if (isCorrect(q, verdict)) correct++;
    return verdict;
  });
  const answerable = RAG_QUERIES.filter((q) => q.evidence.length > 0).length;
  return { found, answerable, correct, total: RAG_QUERIES.length, perQuery, avgWords: Math.round(words / RAG_QUERIES.length) };
}
