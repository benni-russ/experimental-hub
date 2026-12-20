import type { BackupServerData } from '@hub/shared';
import { describe, expect, it } from 'vitest';
import { backupFileName, buildBackup } from './backup';
import { blocked, fakeStorage } from './fakeStorage';

const server: BackupServerData = {
  schemaVersion: 2,
  progress: [{ projectId: 'A-001', startedAt: '2026-12-01T10:00:00.000Z', lastOpenedAt: '2026-12-02T10:00:00.000Z' }],
  notes: [],
  reflections: [],
  quizAttempts: [],
  ownCards: [],
  cardState: [],
};

const now = new Date('2026-12-20T08:30:00.000Z');

describe('Sicherung', () => {
  it('Format, Version, Zeitpunkt und Serverdaten', () => {
    const backup = buildBackup(server, fakeStorage().storage, now);
    expect(backup).toEqual({
      format: 'experimental-hub-sicherung',
      version: 1,
      erstellt: '2026-12-20T08:30:00.000Z',
      server,
      browser: {},
    });
  });

  it('nimmt alle Schlüssel mit hub- aus dem Browser, sonst nichts', () => {
    const { storage } = fakeStorage({
      'hub-modus': 'dunkel',
      'hub-code:B-001-code-01': '{"code":"x","passed":true}',
      'hub-lernrunde-max': '10',
      'andere-app': 'geheim',
      hub: 'ohne Bindestrich',
    });
    expect(buildBackup(server, storage, now).browser).toEqual({
      'hub-code:B-001-code-01': '{"code":"x","passed":true}',
      'hub-lernrunde-max': '10',
      'hub-modus': 'dunkel',
    });
  });

  it('gesperrter Speicher: Sicherung ohne Browserteil, keine Ausnahme', () => {
    expect(buildBackup(server, blocked, now).browser).toEqual({});
  });

  it('Dateiname nach lokalem Datum', () => {
    expect(backupFileName(new Date(2026, 11, 20, 23, 59))).toBe('experimental-hub-2026-12-20.json');
    expect(backupFileName(new Date(2027, 0, 5, 0, 1))).toBe('experimental-hub-2027-01-05.json');
  });
});
