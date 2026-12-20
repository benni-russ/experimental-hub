import { beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, type TestContext } from './testHelpers.js';

let t: TestContext;
beforeEach(() => {
  t = createTestContext();
});

const count = (table: string, projectId?: string): number =>
  (
    (projectId === undefined
      ? t.db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get()
      : t.db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE project_id = ?`).get(projectId)) as { n: number }
  ).n;

/** Legt für einen Versuch von allem etwas an. */
async function fill(projectId: string): Promise<void> {
  await t.open(projectId, [`${projectId}-card-01`]);
  await t.putRaw(`/api/projects/${projectId}/notes`, { note: `Notiz ${projectId}`, postIdea: '' });
  await t.putRaw(`/api/reflections/${projectId}-refl-01`, { projectId, answer: 'Antwort' });
  await t.postRaw('/api/quiz-attempts', {
    projectId,
    questionId: `${projectId}-quiz-01`,
    phase: 'before',
    answer: 'a',
    correct: true,
  });
  await t.postRaw('/api/own-cards', { projectId, front: 'F', back: 'B' });
}

describe('GET /api/export', () => {
  it('liefert alle Tabellen samt Schemaversion', async () => {
    await fill('A-001');
    const res = await t.getRaw('/api/export');
    expect(res.statusCode).toBe(200);
    const data = res.json();
    expect(data.schemaVersion).toBeGreaterThanOrEqual(2);
    expect(data.progress).toEqual([
      { projectId: 'A-001', startedAt: '2026-01-01T10:00:00.000Z', lastOpenedAt: '2026-01-01T10:00:00.000Z' },
    ]);
    expect(data.notes).toEqual([
      { projectId: 'A-001', note: 'Notiz A-001', postIdea: '', updatedAt: '2026-01-01T10:00:00.000Z' },
    ]);
    expect(data.reflections).toEqual([
      { questionId: 'A-001-refl-01', projectId: 'A-001', answer: 'Antwort', updatedAt: '2026-01-01T10:00:00.000Z' },
    ]);
    expect(data.quizAttempts).toEqual([
      {
        id: 1,
        projectId: 'A-001',
        questionId: 'A-001-quiz-01',
        phase: 'before',
        answer: 'a',
        correct: true,
        createdAt: '2026-01-01T10:00:00.000Z',
      },
    ]);
    expect(data.ownCards).toEqual([
      { id: 1, projectId: 'A-001', front: 'F', back: 'B', createdAt: '2026-01-01T10:00:00.000Z' },
    ]);
    expect(data.cardState.map((c: { cardId: string }) => c.cardId)).toEqual(['A-001-card-01', 'own-1']);
    expect(data.cardState[0]).toEqual({
      cardId: 'A-001-card-01',
      projectId: 'A-001',
      box: 1,
      dueAt: '2026-01-01T10:00:00.000Z',
      lastReviewedAt: null,
    });
  });

  it('leere Datenbank: leere Listen', async () => {
    const data = await t.get('/api/export');
    expect(data).toMatchObject({ progress: [], notes: [], reflections: [], quizAttempts: [], ownCards: [], cardState: [] });
  });
});

describe('DELETE /api/projects/:id/progress', () => {
  it('löscht genau diesen Versuch, die Mini-Einheit bleibt', async () => {
    await fill('A-005');
    await fill('A-005.1');
    const res = await t.deleteRaw('/api/projects/A-005/progress');
    expect(res.statusCode).toBe(204);
    for (const table of ['project_progress', 'notes', 'reflection_answers', 'quiz_attempts', 'own_cards', 'card_state']) {
      expect(count(table, 'A-005'), table).toBe(0);
      expect(count(table, 'A-005.1'), table).toBe(1 + (table === 'card_state' ? 1 : 0));
    }
    expect(t.allCardIds()).toEqual(['A-005.1-card-01', 'own-2']);
  });

  it('danach ist der Versuch unbekannt (404), Öffnen legt ihn frisch an', async () => {
    await fill('A-001');
    expect((await t.deleteRaw('/api/projects/A-001/progress')).statusCode).toBe(204);
    expect((await t.deleteRaw('/api/projects/A-001/progress')).statusCode).toBe(404);
    t.setNow('2026-02-01T10:00:00.000Z');
    await t.open('A-001', ['A-001-card-01']);
    expect(t.row('A-001-card-01')).toMatchObject({ box: 1, due_at: '2026-02-01T10:00:00.000Z' });
  });

  it('unbekannte ID → 404', async () => {
    const res = await t.deleteRaw('/api/projects/A-999/progress');
    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe('NOT_FOUND');
  });

  it('nur eine Notiz reicht, damit der Versuch bekannt ist', async () => {
    await t.putRaw('/api/projects/A-002/notes', { note: 'x', postIdea: '' });
    expect((await t.deleteRaw('/api/projects/A-002/progress')).statusCode).toBe(204);
    expect(count('notes')).toBe(0);
  });

  it.each(['A-005%', 'own-1', 'A_005', 'a-005', 'A-005.', '%25', 'A-005-card-01', 'A-0050', ' A-005'])(
    'schief geformte ID %s → 400, nichts gelöscht',
    async (id) => {
      await fill('A-005');
      const res = await t.deleteRaw(`/api/projects/${encodeURIComponent(id)}/progress`);
      expect(res.statusCode).toBe(400);
      expect(res.json().error.code).toBe('INVALID_INPUT');
      expect(count('project_progress', 'A-005')).toBe(1);
    },
  );
});

describe('DELETE /api/progress', () => {
  it('leert alles, die Schemaversion bleibt', async () => {
    await fill('A-001');
    await fill('A-002.1');
    const before = (await t.get('/api/export')).schemaVersion;
    expect((await t.deleteRaw('/api/progress')).statusCode).toBe(204);
    for (const table of ['project_progress', 'notes', 'reflection_answers', 'quiz_attempts', 'own_cards', 'card_state']) {
      expect(count(table), table).toBe(0);
    }
    expect((await t.get('/api/export')).schemaVersion).toBe(before);
    expect((await t.get('/api/state')).dueCount).toBe(0);
  });

  it('leere Datenbank: trotzdem 204', async () => {
    expect((await t.deleteRaw('/api/progress')).statusCode).toBe(204);
  });
});
