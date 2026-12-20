import {
  RAG_QUERIES,
  chunksOf,
  tokenize,
  STOPWORDS,
  evaluate,
  isCorrect,
  normalizeWords,
  stem,
  type ChunkSize,
  type Evaluation,
  type RagQuery,
  type RagSettings,
  type Verdict,
} from '../../ai/retrieval';
import type { IconName } from '../../design/components/Icon';

// Was die Demo aus dem Kern ableitet: Wörter für Urteile, Sätze für Live-Region und Erkenntnis,
// hervorgehobene Treffwörter. Jede Zahl in diesen Sätzen kommt aus evaluate().

export const VERDICT_WORD: Record<Verdict, string> = {
  correct: 'richtig mit Quelle',
  incomplete: 'unvollständig',
  none: 'nichts gefunden',
  invented: 'falsch (erfunden)',
  unrated: 'nicht bewertet',
};

export type Tone = 'ok' | 'warn' | 'fail' | 'neutral';

export const TONE_ICON: Record<Tone, IconName> = { ok: 'check', warn: 'info', fail: 'cross', neutral: 'search' };

/** Wie gut ein Urteil ist: „nichts gefunden“ ist bei der Frage ohne Artikel die richtige Antwort. */
export function toneOf(q: RagQuery | null, verdict: Verdict): Tone {
  if (verdict === 'unrated') return 'neutral';
  if (q && isCorrect(q, verdict)) return 'ok';
  return verdict === 'invented' ? 'fail' : 'warn';
}

/** Wort für ein Urteil; bei der Frage ohne Artikel mit dem Zusatz, dass es so stimmt. */
export function verdictLabel(q: RagQuery | null, verdict: Verdict): string {
  if (q && q.evidence.length === 0 && verdict === 'none') return 'nichts gefunden, richtig so';
  return VERDICT_WORD[verdict];
}

export const SIZE_LABEL: Record<ChunkSize, string> = { 1: '1 Satz', 2: '2 Sätze', 3: '3 Sätze' };
export const SIZES: ChunkSize[] = [1, 2, 3];
export const DEFAULT_SETTINGS: RagSettings = { k: 3, size: 2, synonyms: false, requireSources: true };

/** „Frage 4“ aus „F04“. */
export const queryNumber = (q: RagQuery) => Number(q.id.slice(1));

const onOff = (on: boolean) => (on ? 'an' : 'aus');
/** „unter dem ersten Treffer“ oder „unter den ersten 3 Treffern“. */
export const firstK = (k: number) => (k === 1 ? 'unter dem ersten Treffer' : `unter den ersten ${k} Treffern`);
/** Die Frage „Geld zurück“, die nur mit Synonymen ihren Artikel findet. */
export const MONEY_QUERY = 'F04';

export function settingsLabel(s: RagSettings): string {
  return `k = ${s.k}, ${SIZE_LABEL[s.size]} je Abschnitt, Synonyme ${onOff(s.synonyms)}, Quellenpflicht ${onOff(s.requireSources)}`;
}

/** Für die Live-Region nach jedem Umschalten. */
export function announcement(s: RagSettings): string {
  const e = evaluate(s);
  return `${settingsLabel(s)}: Stelle bei ${e.found} von ${e.answerable} Fragen gefunden, ${e.correct} von ${e.total} Antworten richtig.`;
}

/** Zeilen des Vergleichs: jede Abschnittsgröße mit und ohne Synonyme, bei k und Quellenpflicht von oben. */
export function compareRows(s: RagSettings): { size: ChunkSize; synonyms: boolean; current: boolean; e: Evaluation }[] {
  return SIZES.flatMap((size) =>
    [false, true].map((synonyms) => ({
      size,
      synonyms,
      current: size === s.size && synonyms === s.synonyms,
      e: evaluate({ ...s, size, synonyms }),
    })),
  );
}

/** Die Erkenntnis zur aktuellen Einstellung, mit den Zahlen, die die Tabelle zeigt. */
export function insightFor(s: RagSettings): string {
  const e = evaluate(s);
  const head = `Die nötige Stelle ist bei ${e.found} von ${e.answerable} Fragen ${firstK(s.k)}, ${e.correct} von ${e.total} Antworten stimmen.`;

  if (!s.requireSources) {
    const invented = e.perQuery.filter((v) => v === 'invented').length;
    const strict = evaluate({ ...s, requireSources: true });
    return (
      `${head} Ohne Quellenpflicht antwortet das Modell trotzdem auf jede Frage: ${invented === 1 ? '1 Antwort ist' : `${invented} Antworten sind`} erfunden, auch die zum Abholen im Laden, ` +
      `zu dem es gar keinen Artikel gibt. Mit Quellenpflicht wären ${strict.correct} richtig, bei derselben Suche.`
    );
  }

  if (e.found === e.answerable) {
    const fewer = s.k > 1 ? evaluate({ ...s, k: s.k - 1 }) : null;
    const cheaper =
      fewer && fewer.found === e.answerable ? ` Mit k = ${s.k - 1} reicht es auch, bei ${fewer.avgWords} Wörtern.` : '';
    return `${head} Alle Stellen sind dabei. Der Preis: im Mittel ${e.avgWords} Wörter Quellen im Prompt.${cheaper}`;
  }

  const parts = [head];
  if (!s.synonyms) {
    const syn = evaluate({ ...s, synonyms: true });
    if (syn.found > e.found) {
      const money = syn.perQuery[RAG_QUERIES.findIndex((q) => q.id === MONEY_QUERY)] === 'correct';
      parts.push(
        `Mit Synonymen wären es ${syn.found} von ${e.answerable}: ` +
          (money ? 'Wer „Geld zurück“ fragt, findet sonst den Artikel zur Erstattung nicht.' : 'Die Liste ergänzt Wörter, die im Hilfe-Center anders heißen.'),
      );
    }
  }
  if (s.size === 1) {
    const two = evaluate({ ...s, size: 2 });
    if (two.found > e.found) parts.push(`Mit 2 Sätzen je Abschnitt wären es ${two.found}: Ein einzelner Satz reißt Zusammenhang auseinander.`);
  }
  if (s.k === 1) parts.push('Frage 5 braucht zwei Artikel; mit nur einem Treffer ist ihre Antwort höchstens unvollständig.');
  if (parts.length === 1) {
    if (s.k < 5) {
      const more = evaluate({ ...s, k: s.k + 1 });
      parts.push(`Mit k = ${s.k + 1} wären es ${more.found} von ${e.answerable}, bei im Mittel ${more.avgWords} statt ${e.avgWords} Wörtern Quellen im Prompt.`);
    } else {
      parts.push('Auch mit 5 Treffern fehlen Stellen; hier helfen eher Synonyme oder eine andere Abschnittsgröße als ein größeres k.');
    }
  }
  return parts.join(' ');
}

export interface Segment {
  text: string;
  hit: boolean;
}

const STOP = new Set(STOPWORDS);

/** Zerlegt einen Abschnitt in Stücke; Wörter, deren Grundform ein Treffwort ist, sind markiert. */
export function highlight(text: string, matched: string[]): Segment[] {
  const hits = new Set(matched);
  const segments: Segment[] = [];
  for (const piece of text.split(/([\p{L}\p{N}]+)/u)) {
    if (piece === '') continue;
    const word = normalizeWords(piece)[0];
    const hit = word !== undefined && piece.length === word.length && !STOP.has(word) && hits.has(stem(word));
    const last = segments[segments.length - 1];
    if (last && last.hit === hit && !hit) last.text += piece;
    else segments.push({ text: piece, hit });
  }
  return segments;
}

export const findQuery = (id: string) => RAG_QUERIES.find((q) => q.id === id);

/** In wie vielen Abschnitten ein Wort vorkommt und welches idf-Gewicht es bei BM25 bekommt. */
export function idfWeight(word: string, size: ChunkSize = 2): { n: number; idf: number } {
  const chunks = chunksOf(size);
  const w = tokenize(word)[0];
  const n = w === undefined ? 0 : chunks.filter((c) => tokenize(c.text).includes(w)).length;
  return { n, idf: Math.log(1 + (chunks.length - n + 0.5) / (n + 0.5)) };
}
