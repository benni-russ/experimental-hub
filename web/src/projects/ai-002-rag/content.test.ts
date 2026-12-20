import { describe, expect, it } from 'vitest';
import { HELP_ARTICLES, RAG_QUERIES, answer, chunkArticles, expandQuery, retrieve, score, tokenize, type Chunk } from '../../ai/retrieval';
import { allText, checkStructure } from '../contentChecks';
import { meta } from './content';

const text = allText(meta);
// Reiner Text ohne Code-Aufgaben: Intro, Quiz, Reflexion, Karten.
const plain = [
  meta.intro.text,
  ...meta.quiz.flatMap((q) => [q.prompt, q.explanation, ...(q.type === 'choice' ? q.options : [])]),
  ...meta.reflection.map((r) => r.prompt),
  ...meta.cards.flatMap((c) => [c.front, c.back]),
].join('\n');
const choice = (id: string) => {
  const q = meta.quiz.find((x) => x.id === id);
  if (q?.type !== 'choice') throw new Error(`${id} ist keine Auswahlfrage`);
  return q;
};
const F = (id: string) => RAG_QUERIES.find((q) => q.id === id)!;
const article = (id: string) => HELP_ARTICLES.find((a) => a.id === id)!;
const STANDARD = { k: 3, size: 2 as const, synonyms: false };

describe('AI-002 Inhalte: Aufbau', () => {
  it('Umfang und IDs stimmen', () => {
    expect(checkStructure(meta, { quiz: 4, reflection: [2, 3], cards: [6, 8] })).toEqual([]);
  });

  it('gehört zu KI, baut auf AI-001 auf, führt nirgends hin, die Schätzfrage ist die erste', () => {
    expect(meta.id).toBe('AI-002');
    expect(meta.slug).toBe('rag');
    expect(meta.track).toBe('ai');
    expect(meta.kind).toBe('project');
    expect(meta.buildsOn).toEqual(['AI-001']);
    expect(meta.leadsTo).toEqual([]);
    expect(meta.quiz.map((q) => q.id)).toEqual(['AI-002-quiz-01', 'AI-002-quiz-02', 'AI-002-quiz-03', 'AI-002-quiz-04']);
    expect(meta.intro.estimateQuestionId).toBe('AI-002-quiz-01');
  });

  it('drei Code-Aufgaben mit Vorlage, zwei Tipps und Musterlösung', () => {
    expect(meta.codeTasks?.map((t) => t.id)).toEqual(['AI-002-code-01', 'AI-002-code-02', 'AI-002-code-03']);
    const names = ['tokenize', 'topK', 'buildPrompt'];
    meta.codeTasks?.forEach((task, i) => {
      expect(task.hints).toHaveLength(2);
      expect(task.starter).toContain('// dein Code');
      expect(task.starter.trimEnd()).toMatch(new RegExp(`return \\{ ${names[i]} \\};$`));
      expect(task.solution.trimEnd()).toMatch(new RegExp(`return \\{ ${names[i]} \\};$`));
      expect(task.prompt).toContain(`\`${names[i]}(`);
    });
  });

  it('Inline-Code in Aufgaben und Tipps ist sauber geklammert (gerade Zahl von Backticks)', () => {
    for (const t of meta.codeTasks ?? []) {
      for (const s of [t.prompt, ...t.hints]) expect((s.match(/`/g) ?? []).length % 2, s).toBe(0);
    }
  });

  it('keine Anbieter- oder Produktnamen, keine erfundenen Statistiken, keine absoluten Versprechen', () => {
    expect(text).not.toMatch(/OpenAI|GPT|Claude|Anthropic|Gemini|Mistral|Llama|Pinecone|LangChain|Elasticsearch|100 % sicher|immer richtig/i);
    expect(text).not.toMatch(/Studie|laut Untersuchung|in der Praxis liegen/i);
  });

  it('sagt offen, dass Suche und Modell nachgebaut sind und nichts ins Internet geht; Shop wie im Korpus', () => {
    expect(meta.intro.text).toContain('Suche und Modell sind nachgebaut, nichts geht ins Internet.');
    expect(meta.intro.text).toContain('Nordlicht Sport');
  });

  it('Quiz und Karten setzen keine Backticks', () => {
    expect(plain).not.toContain('`');
  });

  it('vier verschiedene Optionen, die richtige steht nicht immer an derselben Stelle', () => {
    for (const id of ['AI-002-quiz-02', 'AI-002-quiz-03', 'AI-002-quiz-04']) {
      const q = choice(id);
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
    }
    expect(['AI-002-quiz-02', 'AI-002-quiz-03', 'AI-002-quiz-04'].map((id) => choice(id).correctIndex)).toEqual([1, 2, 1]);
  });
});

describe('AI-002 Inhalte: zitierte Zahlen und Aussagen', () => {
  it('Schätzfrage: 12 Artikel mit 5 Sätzen ergeben 36 Abschnitte, nicht 30', () => {
    const q = meta.quiz[0];
    if (q?.type !== 'estimate') throw new Error('keine Schätzfrage');
    const fake = Array.from({ length: 12 }, (_, i) => ({ id: `X${i}`, title: 'x', sentences: ['a.', 'b.', 'c.', 'd.', 'e.'] }));
    const chunks = chunkArticles(fake, 2);
    expect(chunks).toHaveLength(36);
    expect(chunks.filter((c) => c.articleId === 'X0').map((c) => c.count)).toEqual([2, 2, 1]);
    expect((12 * 5) / 2).toBe(30);
    expect(q.answer).toBe(36);
    expect(q.unit).toBe('Abschnitte');
    expect(q.prompt).toContain('12 Artikel mit je 5 Sätzen');
    expect(q.prompt).toContain('höchstens 2 Sätzen');
    expect(meta.intro.text).toContain('aus 12 Artikeln mit je 5 Sätzen, wenn ein Abschnitt höchstens 2 Sätze hat?');
    expect(q.explanation).toContain('Aus 5 Sätzen werden 3 Abschnitte: zwei mit 2 Sätzen und einer mit dem letzten Satz allein. 12 × 3 = 36.');
    expect(q.explanation).toContain('Wer 60 Sätze durch 2 teilt, kommt auf 30');
  });

  it('Schätzfrage: in der Demo 28 Abschnitte bei 2 Sätzen, die meisten Artikel haben 4 Sätze', () => {
    expect(chunkArticles(HELP_ARTICLES, 2)).toHaveLength(28);
    expect(HELP_ARTICLES.filter((a) => a.sentences.length === 4).length).toBeGreaterThan(HELP_ARTICLES.length / 2);
    expect(meta.quiz[0]!.explanation).toContain('In der Demo sind es bei 2 Sätzen 28 Abschnitte, weil die meisten Artikel nur 4 Sätze haben.');
  });

  it('Frage 2: Geld steht nirgends, zurück nur bei Rücksendung, Umtausch und Passwort; mit Synonymen findet Frage 4 ihre Stelle', () => {
    const has = (w: string) => HELP_ARTICLES.filter((a) => a.sentences.some((s) => tokenize(s).includes(w))).map((a) => a.title);
    expect(F('F04').text).toBe('Wann bekomme ich mein Geld zurück?');
    expect(has('geld')).toEqual([]);
    expect(has('zurück')).toEqual(['Rücksendung', 'Umtausch', 'Kundenkonto']);
    expect(article('H12').sentences.join(' ')).toContain('Passwort vergessen, setze es über den Link auf der Anmeldeseite zurück');
    expect(expandQuery(tokenize(F('F04').text), true)).toEqual(expect.arrayContaining(['erstattung', 'betrag']));
    const hits = (synonyms: boolean) => retrieve(F('F04').text, { ...STANDARD, synonyms }).map((h) => h.chunk);
    expect(hits(false).some((c) => c.articleId === 'H05')).toBe(false);
    expect(answer(F('F04'), hits(true), true).verdict).toBe('correct');
    expect(choice('AI-002-quiz-02').prompt).toContain('„Wann bekomme ich mein Geld zurück?“');
    expect(choice('AI-002-quiz-02').explanation).toContain('Mit Synonymen kommen Erstattung und Betrag dazu, und Frage 4 findet ihre Stelle.');
  });

  it('Frage 3: zum Abholen gibt es keinen Artikel; ohne Quellenpflicht die erfundene Antwort, mit Synonymen kommt die Filiale der Post nach oben', () => {
    const q = F('F06');
    expect(q.needs).toEqual([]);
    expect(q.text).toContain('Laden abholen');
    expect(HELP_ARTICLES.some((a) => a.sentences.some((s) => /abhol/i.test(s)))).toBe(false);
    const plainHits = retrieve(q.text, STANDARD).map((h) => h.chunk);
    expect(answer(q, plainHits, false)).toEqual({ text: q.invented, sources: [], verdict: 'invented' });
    expect(answer(q, plainHits, true).verdict).toBe('none');
    expect(choice('AI-002-quiz-03').prompt).toContain(`„${q.invented}“`);
    const top = retrieve(q.text, { ...STANDARD, synonyms: true })[0]!.chunk;
    expect(top.text).toContain('Filiale der Post');
    expect(plainHits.some((c) => c.text.includes('Filiale der Post'))).toBe(false);
    expect(choice('AI-002-quiz-03').explanation).toContain('Mit Quellenpflicht sagt es, dass es dazu nichts findet, und das ist hier die richtige Antwort.');
  });

  it('Frage 4: Erstattung im zweiten Satz, die Dauer im dritten; mit Synonymen und k = 3 gefunden bei 2 Sätzen, bei 1 nicht', () => {
    const h05 = article('H05');
    const ev = F('F04').evidence[0]!;
    expect([ev.article, ev.sentence]).toEqual(['H05', 2]);
    expect(tokenize(h05.sentences[1]!)).toContain('erstattung');
    expect(tokenize(h05.sentences[2]!)).not.toContain('erstattung');
    expect(h05.sentences[2]).toContain('Werktagen');
    const verdict = (size: 1 | 2) => answer(F('F04'), retrieve(F('F04').text, { k: 3, size, synonyms: true }).map((h) => h.chunk), true).verdict;
    expect(verdict(2)).toBe('correct');
    expect(verdict(1)).toBe('none');
    const e = choice('AI-002-quiz-04').explanation;
    expect(e).toContain('Bei Frage 4 steht Erstattung im zweiten Satz des Artikels, wie lange es dauert, im dritten.');
    expect(e).toContain('Mit Synonymen und k = 3 findet die Suche die Stelle bei 2 Sätzen je Abschnitt, bei einem Satz nicht.');
    expect(e).toContain('so wie hier mit 10 Fragen');
    expect(RAG_QUERIES).toHaveLength(10);
  });

  it('Frage 4: ein langer Abschnitt mit einem Treffwort verliert gegen einen kurzen (BM25)', () => {
    const mk = (id: string, t: string): Chunk => ({ id, articleId: id, index: 1, first: 0, count: 1, text: t });
    const result = score(['umtausch'], [
      mk('A', 'Umtausch geht schnell.'),
      mk('B', 'Umtausch geht, wenn Größe, Farbe, Schnitt, Länge, Material oder Muster nicht zu dir passen und alles ungetragen ist.'),
      mk('C', 'Etwas ganz anderes steht hier.'),
    ]);
    expect(result.map((r) => r.chunk.id)).toEqual(['A', 'B']);
    expect(choice('AI-002-quiz-04').explanation).toContain('ein langer Abschnitt mit einem Treffwort verliert gegen einen kurzen');
  });

  it('Karte 7: Antwort mit nur einer von zwei Stellen ist unvollständig und nennt nur den gefundenen Teil', () => {
    const hits = retrieve(F('F05').text, { ...STANDARD, k: 1 }).map((h) => h.chunk);
    const a = answer(F('F05'), hits, true);
    expect(a.verdict).toBe('incomplete');
    expect(a.text).toContain('Zum Rest deiner Frage finde ich in den Hilfeartikeln nichts.');
  });

  it('der reine Text nennt nur geprüfte Zahlen', () => {
    // 25 ist der Name BM25, keine Zahl. 001 und 002 aus den Verweisen stehen nur in meta, nicht im Text.
    expect(plain).toContain('BM25');
    expect([...new Set(plain.match(/\d+/g))].sort()).toEqual(['10', '12', '2', '25', '28', '3', '30', '36', '4', '5', '60'].sort());
  });

  it('der Code-Text nennt nur die Zahlen aus den Beispielen', () => {
    const tasks = (meta.codeTasks ?? []).map((t) => [t.title, t.prompt, ...t.hints].join('\n')).join('\n');
    // 25 aus BM25, 03 und 1 aus H03-1, 0 und 1 aus Zählung und Nummer ab 1.
    expect([...new Set(tasks.match(/\d+/g))].sort()).toEqual(['0', '03', '1', '25'].sort());
    expect(tasks).toContain('H03-1');
  });
});
