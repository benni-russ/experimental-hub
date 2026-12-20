// Höchstzahl Karten je Lernrunde, nur im Browser. Ohne Wahl (oder wenn der
// Speicher gesperrt ist) gilt „alle“ wie bisher.
import type { StorageGetter } from '../shell/rail';

export const REVIEW_LIMIT_KEY = 'hub-lernrunde-max';

export type ReviewLimit = 10 | 20 | 30 | null;

export const REVIEW_LIMITS: readonly Exclude<ReviewLimit, null>[] = [10, 20, 30];

export function readReviewLimit(storage: StorageGetter<'getItem'>): ReviewLimit {
  try {
    const raw = storage().getItem(REVIEW_LIMIT_KEY);
    return REVIEW_LIMITS.find((v) => String(v) === raw) ?? null;
  } catch {
    return null;
  }
}

export function writeReviewLimit(storage: StorageGetter<'setItem' | 'removeItem'>, limit: ReviewLimit): void {
  try {
    if (limit === null) storage().removeItem(REVIEW_LIMIT_KEY);
    else storage().setItem(REVIEW_LIMIT_KEY, String(limit));
  } catch {
    // Nicht merkbar: gilt nur bis zum Neuladen.
  }
}

/** Die ersten `limit` Einträge für diese Runde; `rest` bleibt fällig. */
export function applyLimit<T>(items: T[], limit: ReviewLimit): { round: T[]; rest: number } {
  if (limit === null || items.length <= limit) return { round: items, rest: 0 };
  return { round: items.slice(0, limit), rest: items.length - limit };
}
