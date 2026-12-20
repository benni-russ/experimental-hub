import { describe, expect, it } from 'vitest';
import { MESSAGES, evaluate, runMessage, stillInvalidShare, type RunOptions } from '../../ai/structuredOutput';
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
const card = (n: number) => meta.cards.find((c) => c.id === `AI-001-card-0${n}`)!.back;
const message = (id: number) => MESSAGES.find((m) => m.id === id)!;

const OFF: RunOptions = { repair: false, retry: false };
const BOTH: RunOptions = { repair: true, retry: true };

describe('AI-001 Inhalte: Aufbau', () => {
  it('Umfang und IDs stimmen', () => {
    expect(checkStructure(meta, { quiz: 4, reflection: [2, 3], cards: [6, 8] })).toEqual([]);
  });

  it('gehört zu KI, baut auf B-001 auf, führt zu AI-002, die Schätzfrage ist die erste', () => {
    expect(meta.id).toBe('AI-001');
    expect(meta.slug).toBe('structured-json');
    expect(meta.track).toBe('ai');
    expect(meta.kind).toBe('project');
    expect(meta.buildsOn).toEqual(['B-001']);
    expect(meta.leadsTo).toEqual(['AI-002']);
    expect(meta.quiz.map((q) => q.id)).toEqual(['AI-001-quiz-01', 'AI-001-quiz-02', 'AI-001-quiz-03', 'AI-001-quiz-04']);
    expect(meta.intro.estimateQuestionId).toBe('AI-001-quiz-01');
  });

  it('drei Code-Aufgaben mit Vorlage, zwei Tipps und Musterlösung', () => {
    expect(meta.codeTasks?.map((t) => t.id)).toEqual(['AI-001-code-01', 'AI-001-code-02', 'AI-001-code-03']);
    const names = ['extractJson', 'checkTicket', 'askUntilValid'];
    meta.codeTasks?.forEach((task, i) => {
      expect(task.hints).toHaveLength(2);
      expect(task.starter).toContain('// dein Code');
      expect(task.starter.trimEnd()).toMatch(new RegExp(`return \\{ ${names[i]} \\};$`));
      expect(task.solution.trimEnd()).toMatch(new RegExp(`return \\{ ${names[i]} \\};$`));
      expect(task.prompt).toContain(`\`${names[i]}(`);
    });
  });

  it('keine Anbieter- oder Produktnamen, keine erfundenen Statistiken, keine absoluten Versprechen', () => {
    expect(text).not.toMatch(/OpenAI|GPT|Claude|Anthropic|Gemini|Mistral|Llama|response_format|json_mode|function calling|100 % sicher|immer richtig/i);
    expect(text).not.toMatch(/Studie|laut Untersuchung|in der Praxis liegen/i);
  });

  it('sagt offen, dass das Modell nachgebaut ist und nichts ins Internet geht', () => {
    expect(meta.intro.text).toContain('Das Modell ist nachgebaut, nichts geht ins Internet.');
  });

  it('Quiz und Karten setzen keine Backticks', () => {
    expect(plain).not.toContain('`');
  });
});

describe('AI-001 Inhalte: Antwortpositionen', () => {
  it('vier verschiedene Optionen, die richtige steht nicht immer an derselben Stelle', () => {
    for (const id of ['AI-001-quiz-02', 'AI-001-quiz-03', 'AI-001-quiz-04']) {
      const q = choice(id);
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
    }
    expect(['AI-001-quiz-02', 'AI-001-quiz-03', 'AI-001-quiz-04'].map((id) => choice(id).correctIndex)).toEqual([1, 0, 3]);
  });
});

describe('AI-001 Inhalte: zitierte Zahlen', () => {
  it('Schätzfrage: 1.000 × 0,1 × 0,1 = 10, nach dem ersten Versuch 100', () => {
    const q = meta.quiz[0];
    if (q?.type !== 'estimate') throw new Error('keine Schätzfrage');
    expect(Math.round(1000 * stillInvalidShare(0.9, 2))).toBe(10);
    expect(Math.round(1000 * stillInvalidShare(0.9, 1))).toBe(100);
    expect(q.answer).toBe(10);
    expect(q.tolerance).toBe(0.5);
    expect(q.unit).toBe('Anfragen');
    expect(q.prompt).toContain('zu 90 % gültiges JSON');
    expect(q.prompt).toContain('Von 1.000 Anfragen fragst du jede ungültige genau einmal nach.');
    expect(meta.intro.text).toContain('Wenn 90 % der Antworten gültig sind und du jede ungültige einmal nachfragst, wie viele von 1.000 bleiben ungültig?');
    expect(q.explanation).toContain('Nach dem ersten Versuch sind 100 ungültig.');
    expect(q.explanation).toContain('1.000 × 0,1 × 0,1 = 10');
  });

  it('Schätzfrage: die Gutschein-Anfrage bleibt auch nachgefragt ungültig', () => {
    const voucher = runMessage(message(10), 'format', { repair: false, retry: true });
    expect(message(10).text).toContain('Geschenkgutschein');
    expect(voucher.attempts.map((a) => a.fault)).toEqual(['badEnum', 'badEnum']);
    expect(voucher.valid).toBe(false);
    expect(meta.quiz[0]?.explanation).toContain('Bei der Gutschein-Anfrage nennt das Modell auch beim zweiten Mal einen Wert, den das Schema nicht erlaubt');
  });

  it('erzwungenes Schema: 20 gültig, 18 richtig; daneben liegen Umtausch und Gutschein', () => {
    for (const options of [OFF, BOTH]) {
      const e = evaluate('schema', options);
      expect([e.total, e.valid, e.correct]).toEqual([20, 20, 18]);
    }
    const wrong = MESSAGES.filter((m) => !runMessage(m, 'schema', OFF).correct).map((m) => m.id);
    expect(wrong).toEqual([9, 10]);
    expect(message(9).text).toContain('tauschen');
    expect(message(10).text).toContain('gutschein');
    expect(runMessage(message(9), 'schema', OFF).wrongFields).toEqual(['category']);
    expect(runMessage(message(10), 'schema', OFF).wrongFields).toEqual(['category']);
    expect(choice('AI-001-quiz-03').explanation).toContain('In der Demo sind so alle 20 Antworten gültig, aber nur 18 richtig.');
    expect(choice('AI-001-quiz-03').explanation).toContain('Beim Umtausch liest das Modell eine Produktfrage, und beim Gutschein');
    expect(card(6)).toContain('In der Demo sind so alle 20 Antworten gültig, aber nur 18 richtig.');
  });

  it('Anfrage 20: bricht ab, ein Zuklammern gibt es nicht, die Nachfrage bringt eine gültige Antwort', () => {
    const plainRun = runMessage(message(20), 'format', { repair: true, retry: false });
    expect(plainRun.attempts[0]!.fault).toBe('truncated');
    expect(plainRun.attempts[0]!.failedAt).toBe('parse');
    expect(plainRun.attempts[0]!.repair!.text.trimEnd().endsWith('}')).toBe(false);
    const retried = runMessage(message(20), 'format', { repair: false, retry: true });
    expect(retried.attempts).toHaveLength(2);
    expect(retried.valid).toBe(true);
    expect(choice('AI-001-quiz-04').explanation).toContain('Bei Anfrage 20 bringt die Nachfrage eine kurze, gültige Antwort.');
  });

  it('Karte 5: die zitierte Meldung ist die echte Nachfrage zu Anfrage 3', () => {
    const run = runMessage(message(3), 'format', { repair: false, retry: true });
    expect(run.attempts[1]!.feedback).toContain('/urgent: erwartet boolean');
    expect(card(5)).toContain('„/urgent: erwartet boolean“');
  });

  it('Aufgabe 3 verweist auf Aufgabe 2, sonst nennt der Code-Text keine Zahl', () => {
    const tasks = (meta.codeTasks ?? []).map((t) => [t.title, t.prompt, ...t.hints].join('\n')).join('\n');
    expect(meta.codeTasks?.[2]?.prompt).toContain('wie in Aufgabe 2');
    expect([...new Set(tasks.match(/\d+/g))].sort()).toEqual(['0', '1', '2', '6', '9'].sort());
    expect(tasks).toContain('/^[0-9]{6}$/');
    expect(tasks).toContain('`-1`');
    expect(tasks).toContain('`+ 1`');
  });

  it('der reine Text nennt nur geprüfte Zahlen', () => {
    // Dezimalzahlen zerfallen am Komma und Tausenderpunkt: 0,1 in 0 und 1, 1.000 in 1 und 000.
    // 001 und 002 stammen aus den Verweisen auf B-001 und AI-002 (nur in meta, nicht im Text).
    expect([...new Set(plain.match(/\d+/g))].sort()).toEqual(['0', '000', '1', '10', '100', '18', '20', '90'].sort());
  });
});
