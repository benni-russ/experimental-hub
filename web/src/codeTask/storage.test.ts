import { describe, expect, it } from 'vitest';
import { readDraft, writeDraft } from './storage';

function fake() {
  const data = new Map<string, string>();
  return {
    data,
    storage: () => ({
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    }),
  };
}

describe('Entwurf im Browser-Speicher', () => {
  it('nutzt den Schlüssel hub-code:<id>', () => {
    const { data, storage } = fake();
    writeDraft(storage, 'B-001-code-01', { code: 'a', passed: false });
    expect([...data.keys()]).toEqual(['hub-code:B-001-code-01']);
  });

  it('Rundreise', () => {
    const { storage } = fake();
    writeDraft(storage, 't', { code: 'return {};', passed: true });
    expect(readDraft(storage, 't')).toEqual({ code: 'return {};', passed: true });
  });

  it('nichts gespeichert: null', () => {
    expect(readDraft(fake().storage, 't')).toBeNull();
  });

  it('kaputtes JSON oder falsche Form: null', () => {
    const { data, storage } = fake();
    data.set('hub-code:t', '{kaputt');
    expect(readDraft(storage, 't')).toBeNull();
    data.set('hub-code:t', JSON.stringify({ code: 5, passed: 'ja' }));
    expect(readDraft(storage, 't')).toBeNull();
    data.set('hub-code:t', 'null');
    expect(readDraft(storage, 't')).toBeNull();
  });

  it('werfender Speicher: Lesen null, Schreiben ohne Wurf', () => {
    const throwing = () => {
      throw new Error('gesperrt');
    };
    expect(readDraft(throwing, 't')).toBeNull();
    expect(() => writeDraft(throwing, 't', { code: '', passed: false })).not.toThrow();
    const throwingItems = () => ({
      getItem: throwing,
      setItem: throwing,
    });
    expect(readDraft(throwingItems, 't')).toBeNull();
    expect(() => writeDraft(throwingItems, 't', { code: '', passed: false })).not.toThrow();
  });
});

describe('clearDrafts', () => {
  it('löscht genau die Entwürfe dieses Versuchs, nicht die der Mini-Einheit', async () => {
    const { clearDrafts } = await import('./storage');
    const { fakeStorage } = await import('../settings/fakeStorage');
    const { data, storage } = fakeStorage({
      'hub-code:A-005-code-01': '{}',
      'hub-code:A-005-code-12': '{}',
      'hub-code:A-005.1-code-01': '{}',
      'hub-code:A-0050-code-01': '{}',
      'hub-code:XA-005-code-01': '{}',
      'hub-modus': 'hell',
    });
    clearDrafts(storage, 'A-005');
    expect([...data.keys()].sort()).toEqual([
      'hub-code:A-005.1-code-01',
      'hub-code:A-0050-code-01',
      'hub-code:XA-005-code-01',
      'hub-modus',
    ]);
  });

  it('Punkte in der ID gelten wörtlich', async () => {
    const { clearDrafts } = await import('./storage');
    const { fakeStorage } = await import('../settings/fakeStorage');
    const { data, storage } = fakeStorage({ 'hub-code:A-005.1-code-01': '{}', 'hub-code:A-005x1-code-01': '{}' });
    clearDrafts(storage, 'A-005.1');
    expect([...data.keys()]).toEqual(['hub-code:A-005x1-code-01']);
  });

  it('gesperrter Speicher: keine Ausnahme', async () => {
    const { clearDrafts } = await import('./storage');
    const { blocked } = await import('../settings/fakeStorage');
    expect(() => clearDrafts(blocked, 'A-005')).not.toThrow();
  });
});

describe('clearAllDrafts und countDrafts', () => {
  it('zählt je Versuch genau, ohne ID alle; löscht alle Entwürfe, sonst nichts', async () => {
    const { clearAllDrafts, countDrafts } = await import('./storage');
    const { blocked, fakeStorage } = await import('../settings/fakeStorage');
    const { data, storage } = fakeStorage({
      'hub-code:A-005-code-01': '{}',
      'hub-code:A-005.1-code-01': '{}',
      'hub-modus': 'hell',
      'hub-lernrunde-max': '10',
    });
    expect(countDrafts(storage, 'A-005')).toBe(1);
    expect(countDrafts(storage)).toBe(2);
    clearAllDrafts(storage);
    expect([...data.keys()].sort()).toEqual(['hub-lernrunde-max', 'hub-modus']);
    expect(countDrafts(blocked)).toBe(0);
    expect(() => clearAllDrafts(blocked)).not.toThrow();
  });
});
