// Entwurf je Code-Aufgabe, nur im Browser. Wie bei der Seitenleiste kann schon
// der Zugriff auf localStorage werfen; dann gilt der Entwurf bis zum Neuladen.
import { storageKeys, type StorageGetter } from '../shell/rail';

export interface Draft {
  code: string;
  passed: boolean;
}

const key = (taskId: string) => `hub-code:${taskId}`;

export function readDraft(storage: StorageGetter<'getItem'>, taskId: string): Draft | null {
  try {
    const raw = storage().getItem(key(taskId));
    if (raw === null) return null;
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return null;
    const { code, passed } = value as Record<string, unknown>;
    if (typeof code !== 'string' || typeof passed !== 'boolean') return null;
    return { code, passed };
  } catch {
    return null;
  }
}

export function writeDraft(storage: StorageGetter<'setItem'>, taskId: string, draft: Draft): void {
  try {
    storage().setItem(key(taskId), JSON.stringify(draft));
  } catch {
    // Nicht merkbar: gilt nur bis zum Neuladen.
  }
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Löscht die Entwürfe genau eines Versuchs (`hub-code:<id>-code-NN`). Nicht
 * nach Präfix: `A-005` trifft `A-005.1` nicht.
 */
export function clearDrafts(storage: StorageGetter<'key' | 'length' | 'removeItem'>, projectId: string): void {
  try {
    const own = new RegExp(`^hub-code:${escapeRegExp(projectId)}-code-\\d+$`);
    for (const k of storageKeys(storage).filter((key) => own.test(key))) storage().removeItem(k);
  } catch {
    // Gesperrter Speicher: Dann gibt es auch keine Entwürfe.
  }
}

/** Alle Code-Entwürfe (Zurücksetzen von allem); andere hub-Schlüssel bleiben. */
export function clearAllDrafts(storage: StorageGetter<'key' | 'length' | 'removeItem'>): void {
  try {
    for (const k of storageKeys(storage).filter((key) => key.startsWith('hub-code:'))) storage().removeItem(k);
  } catch {
    // Gesperrter Speicher: Dann gibt es auch keine Entwürfe.
  }
}

/** Zahl der Entwürfe eines Versuchs, bzw. aller ohne ID; für den Bestätigungsdialog. */
export function countDrafts(storage: StorageGetter<'key' | 'length'>, projectId?: string): number {
  try {
    const own =
      projectId === undefined ? /^hub-code:/ : new RegExp(`^hub-code:${escapeRegExp(projectId)}-code-\\d+$`);
    return storageKeys(storage).filter((key) => own.test(key)).length;
  } catch {
    return 0;
  }
}
