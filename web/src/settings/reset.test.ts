import type { BackupServerData } from '@hub/shared';
import { describe, expect, it } from 'vitest';
import { resetCounts, resetLines } from './reset';

const at = '2026-12-20T10:00:00.000Z';
const server: BackupServerData = {
  schemaVersion: 2,
  progress: [
    { projectId: 'A-005', startedAt: at, lastOpenedAt: at },
    { projectId: 'A-005.1', startedAt: at, lastOpenedAt: at },
  ],
  notes: [
    { projectId: 'A-005', note: 'x', postIdea: '', updatedAt: at },
    { projectId: 'A-005.1', note: '', postIdea: '', updatedAt: at },
  ],
  reflections: [{ projectId: 'A-005.1', questionId: 'A-005.1-refl-01', answer: 'a', updatedAt: at }],
  quizAttempts: [
    { id: 1, projectId: 'A-005', questionId: 'A-005-quiz-01', phase: 'before', answer: 'a', correct: true, createdAt: at },
    { id: 2, projectId: 'A-005', questionId: 'A-005-quiz-01', phase: 'after', answer: 'a', correct: true, createdAt: at },
  ],
  ownCards: [{ id: 3, projectId: 'A-005', front: 'F', back: 'B', createdAt: at }],
  cardState: [
    { cardId: 'A-005-card-01', projectId: 'A-005', box: 1, dueAt: at, lastReviewedAt: null },
    { cardId: 'own-3', projectId: 'A-005', box: 1, dueAt: at, lastReviewedAt: null },
    { cardId: 'A-005.1-card-01', projectId: 'A-005.1', box: 2, dueAt: at, lastReviewedAt: at },
  ],
};

describe('Was beim Zurücksetzen verschwindet', () => {
  it('zählt genau die gewählte ID, nicht die Mini-Einheit', () => {
    expect(resetCounts(server, 'A-005')).toEqual({ notes: 1, reflections: 0, quizAttempts: 2, cards: 1, ownCards: 1 });
    expect(resetCounts(server, 'A-005.1')).toEqual({ notes: 0, reflections: 1, quizAttempts: 0, cards: 1, ownCards: 0 });
  });

  it('ohne ID: alles', () => {
    expect(resetCounts(server)).toEqual({ notes: 1, reflections: 1, quizAttempts: 2, cards: 2, ownCards: 1 });
  });

  it('Zeilen mit Einzahl und Mehrzahl, Nullen entfallen', () => {
    expect(resetLines(resetCounts(server, 'A-005'), 2)).toEqual([
      '1 Notiz',
      '2 Quizversuche',
      'Lernstand von 1 Karte',
      '1 eigene Karte',
      '2 Code-Entwürfe in diesem Browser',
    ]);
    expect(resetLines({ notes: 0, reflections: 0, quizAttempts: 0, cards: 0, ownCards: 0 }, 1)).toEqual([
      '1 Code-Entwurf in diesem Browser',
    ]);
  });
});
