// Sicherung als Datei: alles vom Server plus die hub-Schlüssel im Browser
// (Code-Entwürfe, Darstellung, Lernrunde, Seitenleiste). Das Format ist für
// ein späteres Einspielen gebaut; Felder nur ergänzen, `version` sonst erhöhen.
import type { BackupServerData } from '@hub/shared';
import { storageKeys, type StorageGetter } from '../shell/rail';

export const BACKUP_FORMAT = 'experimental-hub-sicherung';

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: 1;
  erstellt: string;
  server: BackupServerData;
  browser: Record<string, string>;
}

export function browserEntries(storage: StorageGetter<'getItem' | 'key' | 'length'>): Record<string, string> {
  try {
    const keys = storageKeys(storage)
      .filter((k) => k.startsWith('hub-'))
      .sort();
    const out: Record<string, string> = {};
    for (const k of keys) {
      const v = storage().getItem(k);
      if (v !== null) out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export function buildBackup(
  server: BackupServerData,
  storage: StorageGetter<'getItem' | 'key' | 'length'>,
  now: Date,
): Backup {
  return { format: BACKUP_FORMAT, version: 1, erstellt: now.toISOString(), server, browser: browserEntries(storage) };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Nach dem Datum, das die Person auf ihrer Uhr sieht. */
export function backupFileName(now: Date): string {
  return `experimental-hub-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

/** Bietet die Sicherung als Download an (nur im Browser). */
export function downloadBackup(backup: Backup, now: Date): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = backupFileName(now);
  document.body.append(a);
  a.click();
  a.remove();
  // Erst nach dem Klick freigeben, sonst bricht manche Engine den Download ab.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
