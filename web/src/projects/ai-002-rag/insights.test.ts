import { describe, expect, it } from 'vitest';
import { RAG_QUERIES, evaluate, retrieve, tokenize, type RagSettings } from '../../ai/retrieval';
import {
  DEFAULT_SETTINGS as D,
  MONEY_QUERY,
  VERDICT_WORD,
  announcement,
  compareRows,
  highlight,
  insightFor,
  toneOf,
  verdictLabel,
} from './insights';

const ALL: RagSettings[] = [];
for (const k of [1, 2, 3, 4, 5]) for (const size of [1, 2, 3] as const) for (const synonyms of [false, true]) for (const requireSources of [false, true]) ALL.push({ k, size, synonyms, requireSources });

const F = (id: string) => RAG_QUERIES.find((q) => q.id === id)!;

describe('AI-002 Urteile', () => {
  it('Wörter für jedes Urteil', () => {
    expect(VERDICT_WORD).toEqual({
      correct: 'richtig mit Quelle',
      incomplete: 'unvollständig',
      none: 'nichts gefunden',
      invented: 'falsch (erfunden)',
      unrated: 'nicht bewertet',
    });
  });

  it('„nichts gefunden“ ist nur bei der Frage ohne Artikel richtig', () => {
    expect(toneOf(F('F06'), 'none')).toBe('ok');
    expect(verdictLabel(F('F06'), 'none')).toBe('nichts gefunden, richtig so');
    expect(toneOf(F('F04'), 'none')).toBe('warn');
    expect(verdictLabel(F('F04'), 'none')).toBe('nichts gefunden');
    expect(toneOf(F('F04'), 'invented')).toBe('fail');
    expect(toneOf(F('F05'), 'incomplete')).toBe('warn');
    expect(toneOf(F('F05'), 'correct')).toBe('ok');
    expect(toneOf(null, 'unrated')).toBe('neutral');
  });
});

describe('AI-002 Vergleich', () => {
  it('sechs Zeilen, genau eine ist die aktuelle, Zahlen aus evaluate()', () => {
    for (const s of ALL) {
      const rows = compareRows(s);
      expect(rows).toHaveLength(6);
      expect(rows.filter((r) => r.current)).toHaveLength(1);
      const cur = rows.find((r) => r.current)!;
      expect([cur.size, cur.synonyms]).toEqual([s.size, s.synonyms]);
      expect(cur.e).toEqual(evaluate(s));
    }
  });
});

describe('AI-002 Sätze der Demo', () => {
  it('Ansage nach dem Umschalten', () => {
    expect(announcement(D)).toBe('k = 3, 2 Sätze je Abschnitt, Synonyme aus, Quellenpflicht an: Stelle bei 6 von 9 Fragen gefunden, 7 von 10 Antworten richtig.');
    expect(announcement({ ...D, k: 1, size: 1, synonyms: true, requireSources: false })).toBe(
      `k = 1, 1 Satz je Abschnitt, Synonyme an, Quellenpflicht aus: Stelle bei ${evaluate({ ...D, k: 1, size: 1, synonyms: true }).found} von 9 Fragen gefunden, ` +
        `${evaluate({ ...D, k: 1, size: 1, synonyms: true, requireSources: false }).correct} von 10 Antworten richtig.`,
    );
  });

  it('Erkenntnis für die Standardeinstellung und typische Schalter', () => {
    expect(insightFor(D)).toBe(
      'Die nötige Stelle ist bei 6 von 9 Fragen unter den ersten 3 Treffern, 7 von 10 Antworten stimmen. ' +
        'Mit Synonymen wären es 8 von 9: Wer „Geld zurück“ fragt, findet sonst den Artikel zur Erstattung nicht.',
    );
    expect(insightFor({ ...D, synonyms: true })).toBe(
      'Die nötige Stelle ist bei 8 von 9 Fragen unter den ersten 3 Treffern, 9 von 10 Antworten stimmen. ' +
        'Mit k = 4 wären es 9 von 9, bei im Mittel 70 statt 53 Wörtern Quellen im Prompt.',
    );
    expect(insightFor({ ...D, requireSources: false })).toBe(
      'Die nötige Stelle ist bei 6 von 9 Fragen unter den ersten 3 Treffern, 6 von 10 Antworten stimmen. ' +
        'Ohne Quellenpflicht antwortet das Modell trotzdem auf jede Frage: 4 Antworten sind erfunden, auch die zum Abholen im Laden, zu dem es gar keinen Artikel gibt. ' +
        'Mit Quellenpflicht wären 7 richtig, bei derselben Suche.',
    );
    expect(insightFor({ ...D, size: 3, synonyms: true })).toBe(
      'Die nötige Stelle ist bei 9 von 9 Fragen unter den ersten 3 Treffern, 10 von 10 Antworten stimmen. ' +
        'Alle Stellen sind dabei. Der Preis: im Mittel 75 Wörter Quellen im Prompt. Mit k = 2 reicht es auch, bei 51 Wörtern.',
    );
    expect(insightFor({ ...D, k: 1 })).toContain('unter dem ersten Treffer,');
    expect(insightFor({ ...D, k: 1 })).toContain('Frage 5 braucht zwei Artikel; mit nur einem Treffer ist ihre Antwort höchstens unvollständig.');
  });

  it('über alle 60 Einstellungen: jede Zahl stammt aus evaluate(), jede Aussage stimmt', () => {
    for (const s of ALL) {
      const e = evaluate(s);
      const text = insightFor(s);
      const where = JSON.stringify(s);
      expect(text, where).not.toMatch(/NaN|Infinity|undefined/);
      expect(text, where).toContain(`bei ${e.found} von ${e.answerable} Fragen`);
      expect(text, where).toContain(`${e.correct} von ${e.total} Antworten stimmen`);

      if (!s.requireSources) {
        const invented = e.perQuery.filter((v) => v === 'invented').length;
        expect(invented, where).toBeGreaterThanOrEqual(1);
        expect(e.perQuery[5], where).toBe('invented');
        expect(text, where).toContain(invented === 1 ? '1 Antwort ist erfunden' : `${invented} Antworten sind erfunden`);
        expect(text, where).toContain(`Mit Quellenpflicht wären ${evaluate({ ...s, requireSources: true }).correct} richtig`);
        continue;
      }

      const syn = evaluate({ ...s, synonyms: true });
      if (text.includes('Mit Synonymen wären es')) {
        expect(s.synonyms, where).toBe(false);
        expect(text, where).toContain(`Mit Synonymen wären es ${syn.found} von 9`);
        expect(syn.found, where).toBeGreaterThan(e.found);
        if (text.includes('Geld zurück')) {
          expect(syn.perQuery[RAG_QUERIES.findIndex((q) => q.id === MONEY_QUERY)], where).toBe('correct');
          expect(e.perQuery[RAG_QUERIES.findIndex((q) => q.id === MONEY_QUERY)], where).not.toBe('correct');
        }
      }
      if (text.includes('Mit 2 Sätzen je Abschnitt')) {
        expect(text, where).toContain(`wären es ${evaluate({ ...s, size: 2 }).found}:`);
        expect(evaluate({ ...s, size: 2 }).found, where).toBeGreaterThan(e.found);
      }
      if (text.includes('Frage 5 braucht')) {
        expect(s.k, where).toBe(1);
        expect(['incomplete', 'none'], where).toContain(e.perQuery[4]);
      }
      const more = text.match(/Mit k = (\d) wären es (\d) von 9, bei im Mittel (\d+) statt (\d+) Wörtern/);
      if (more) {
        const m = evaluate({ ...s, k: Number(more[1]) });
        expect(Number(more[1]), where).toBe(s.k + 1);
        expect([Number(more[2]), Number(more[3]), Number(more[4])], where).toEqual([m.found, m.avgWords, e.avgWords]);
      }
      if (text.includes('Alle Stellen sind dabei')) {
        expect(e.found, where).toBe(9);
        expect(text, where).toContain(`im Mittel ${e.avgWords} Wörter`);
        const cheaper = text.match(/Mit k = (\d) reicht es auch, bei (\d+) Wörtern/);
        if (cheaper) {
          const c = evaluate({ ...s, k: Number(cheaper[1]) });
          expect([c.found, c.avgWords], where).toEqual([9, Number(cheaper[2])]);
        }
      }
    }
  });
});

describe('AI-002 Treffwörter hervorheben', () => {
  it('markiert Wörter, deren Grundform getroffen ist, und lässt den Text unverändert', () => {
    const text = 'Die Rücksendung ist für dich kostenlos.';
    const segs = highlight(text, tokenize('Rücksendung kostenlos'));
    expect(segs.map((s) => s.text).join('')).toBe(text);
    expect(segs.filter((s) => s.hit).map((s) => s.text)).toEqual(['Rücksendung', 'kostenlos']);
  });

  it('Grundform: „Laufschuhe“ trifft „laufschuh“, Stoppwörter nie', () => {
    expect(highlight('Unsere Laufschuhe fallen normal aus.', ['laufschuh']).filter((s) => s.hit).map((s) => s.text)).toEqual(['Laufschuhe']);
    expect(highlight('die der das', ['die']).some((s) => s.hit)).toBe(false);
  });

  it('jeder Treffer der Demo hat mindestens ein markiertes Wort', () => {
    for (const q of RAG_QUERIES) {
      for (const h of retrieve(q.text, { k: 5, size: 2, synonyms: true })) {
        expect(highlight(h.chunk.text, h.matched).some((s) => s.hit), `${q.id} ${h.chunk.id}`).toBe(true);
      }
    }
  });
});
