import type { BackupServerData } from '@hub/shared';
import type Database from 'better-sqlite3';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { notFound } from '../lib/errors.js';
import { idSchema } from '../lib/schemas.js';

// Sicherung und Zurücksetzen. Die settings-Tabelle (Schemaversion) bleibt
// immer unberührt.

/**
 * Nur IDs von Versuchen: „A-005“, „A-005.1“, „AI-002“ oder „000“. Damit kommen
 * weder Karten- noch Fragen-IDs noch Zeichen wie % durch, die in einem
 * Vergleich als Muster gelten könnten.
 */
const projectIdParams = z.object({
  id: idSchema.regex(/^(?:[A-Z]{1,3}-)?\d{3}(?:\.\d{1,3})?$/, 'Das ist keine gültige Versuchs-ID.'),
});

/** Tabellen mit Lernstand je Versuch; card_state enthält auch die eigenen Karten (own-…). */
const PROJECT_TABLES = ['project_progress', 'notes', 'reflection_answers', 'quiz_attempts', 'own_cards', 'card_state'];

export function backupRoutes(db: Database.Database): FastifyPluginAsync {
  return async (app) => {
    app.get('/api/export', async (): Promise<BackupServerData> => {
      // Ein Lesevorgang in einer Transaktion: alle Tabellen auf demselben Stand.
      return db.transaction((): BackupServerData => {
        const version = db.prepare(`SELECT value FROM settings WHERE key = 'schema_version'`).get() as
          | { value: string }
          | undefined;
        const quizAttempts = db
          .prepare(
            `SELECT id, project_id AS projectId, question_id AS questionId, phase, answer, correct,
                    created_at AS createdAt
             FROM quiz_attempts ORDER BY id`,
          )
          .all() as (Omit<BackupServerData['quizAttempts'][number], 'correct'> & { correct: number })[];
        return {
          schemaVersion: version ? Number(version.value) : 0,
          progress: db
            .prepare(
              `SELECT project_id AS projectId, started_at AS startedAt, last_opened_at AS lastOpenedAt
               FROM project_progress ORDER BY project_id`,
            )
            .all() as BackupServerData['progress'],
          notes: db
            .prepare(
              `SELECT project_id AS projectId, note, post_idea AS postIdea, updated_at AS updatedAt
               FROM notes ORDER BY project_id`,
            )
            .all() as BackupServerData['notes'],
          reflections: db
            .prepare(
              `SELECT question_id AS questionId, project_id AS projectId, answer, updated_at AS updatedAt
               FROM reflection_answers ORDER BY project_id, question_id`,
            )
            .all() as BackupServerData['reflections'],
          quizAttempts: quizAttempts.map((r) => ({ ...r, correct: r.correct === 1 })),
          ownCards: db
            .prepare(
              `SELECT id, project_id AS projectId, front, back, created_at AS createdAt
               FROM own_cards ORDER BY id`,
            )
            .all() as BackupServerData['ownCards'],
          cardState: db
            .prepare(
              `SELECT card_id AS cardId, project_id AS projectId, box, due_at AS dueAt,
                      last_reviewed_at AS lastReviewedAt
               FROM card_state ORDER BY card_id`,
            )
            .all() as BackupServerData['cardState'],
        };
      })();
    });

    app.delete('/api/projects/:id/progress', async (request, reply) => {
      const { id } = projectIdParams.parse(request.params);
      // Genau gleich, nicht nach Präfix: A-005 lässt A-005.1 stehen.
      const removed = db.transaction(() => {
        let changes = 0;
        for (const table of PROJECT_TABLES) {
          changes += db.prepare(`DELETE FROM ${table} WHERE project_id = ?`).run(id).changes;
        }
        return changes;
      })();
      if (removed === 0) throw notFound('Zu diesem Versuch gibt es keinen Lernstand.');
      reply.code(204).send();
    });

    app.delete('/api/progress', async (_request, reply) => {
      db.transaction(() => {
        for (const table of PROJECT_TABLES) db.prepare(`DELETE FROM ${table}`).run();
      })();
      reply.code(204).send();
    });
  };
}
