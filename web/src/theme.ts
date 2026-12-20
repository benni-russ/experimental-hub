// Hell/dunkel: ohne Wahl folgt die Seite dem System (prefers-color-scheme in
// tokens.css). Die Wahl setzt data-modus auf <html> und bleibt im Browser;
// „wie das System“ heißt: kein Schlüssel. Schon der Zugriff auf localStorage
// kann werfen (privates Fenster); dann gilt die Wahl nur für diese Sitzung.
import { browserStorage, type StorageGetter } from './shell/rail';

export type Mode = 'hell' | 'dunkel';
export type ModeChoice = Mode | 'system';

const KEY = 'hub-modus';

/** Ereignis auf `window` nach jeder Wahl; `detail` ist die ModeChoice. */
export const MODE_EVENT = 'hub-modus';

export function storedChoice(storage: StorageGetter<'getItem'> = browserStorage): ModeChoice {
  try {
    const v = storage().getItem(KEY);
    return v === 'hell' || v === 'dunkel' ? v : 'system';
  } catch {
    return 'system';
  }
}

export function storedMode(storage: StorageGetter<'getItem'> = browserStorage): Mode | null {
  const choice = storedChoice(storage);
  return choice === 'system' ? null : choice;
}

export function applyMode(mode: Mode | null): void {
  if (mode) document.documentElement.setAttribute('data-modus', mode);
  else document.documentElement.removeAttribute('data-modus');
}

/** Merkt die Wahl, wendet sie an und meldet sie (Kopfzeile und Einstellungen). */
export function saveChoice(
  choice: ModeChoice,
  storage: StorageGetter<'setItem' | 'removeItem'> = browserStorage,
): void {
  try {
    if (choice === 'system') storage().removeItem(KEY);
    else storage().setItem(KEY, choice);
  } catch {
    // Nicht merkbar: gilt nur bis zum Neuladen.
  }
  if (typeof document !== 'undefined') applyMode(choice === 'system' ? null : choice);
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(MODE_EVENT, { detail: choice }));
}

export const DARK_QUERY = '(prefers-color-scheme: dark)';

export function effectiveMode(): Mode {
  const set = document.documentElement.getAttribute('data-modus');
  if (set === 'hell' || set === 'dunkel') return set;
  return window.matchMedia(DARK_QUERY).matches ? 'dunkel' : 'hell';
}
