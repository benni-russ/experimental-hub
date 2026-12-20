// Was beim Zurücksetzen verschwindet, gezählt aus der Sicherung. Genau die
// gewählte ID (A-005 trifft A-005.1 nicht); ohne ID alles.
import type { BackupServerData } from '@hub/shared';

export interface ResetCounts {
  notes: number;
  reflections: number;
  quizAttempts: number;
  cards: number;
  ownCards: number;
}

export function resetCounts(server: BackupServerData, projectId?: string): ResetCounts {
  const mine = <T extends { projectId: string }>(rows: T[]) =>
    projectId === undefined ? rows : rows.filter((r) => r.projectId === projectId);
  return {
    notes: mine(server.notes).filter((n) => n.note.trim() !== '' || n.postIdea.trim() !== '').length,
    reflections: mine(server.reflections).length,
    quizAttempts: mine(server.quizAttempts).length,
    // Eigene Karten stehen unten eigens; hier nur der Lernstand der Projektkarten.
    cards: mine(server.cardState).filter((c) => !c.cardId.startsWith('own-')).length,
    ownCards: mine(server.ownCards).length,
  };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Zeilen für den Dialog; Posten mit 0 entfallen. */
export function resetLines(counts: ResetCounts, drafts: number): string[] {
  const lines = [
    counts.notes > 0 && plural(counts.notes, 'Notiz', 'Notizen'),
    counts.reflections > 0 && plural(counts.reflections, 'Reflexionsantwort', 'Reflexionsantworten'),
    counts.quizAttempts > 0 && plural(counts.quizAttempts, 'Quizversuch', 'Quizversuche'),
    counts.cards > 0 && `Lernstand von ${plural(counts.cards, 'Karte', 'Karten')}`,
    counts.ownCards > 0 && plural(counts.ownCards, 'eigene Karte', 'eigene Karten'),
    drafts > 0 && `${plural(drafts, 'Code-Entwurf', 'Code-Entwürfe')} in diesem Browser`,
  ];
  return lines.filter((l): l is string => typeof l === 'string');
}
