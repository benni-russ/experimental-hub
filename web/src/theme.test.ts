import { describe, expect, it, vi } from 'vitest';
import { MODE_EVENT, saveChoice, storedChoice, storedMode } from './theme';
import { blocked, fakeStorage } from './settings/fakeStorage';

describe('Darstellung: drei Wahlen', () => {
  it('ohne Schlüssel: wie das System', () => {
    expect(storedChoice(fakeStorage().storage)).toBe('system');
    expect(storedMode(fakeStorage().storage)).toBeNull();
  });

  it('liest hell und dunkel, Unbekanntes gilt als System', () => {
    expect(storedChoice(fakeStorage({ 'hub-modus': 'hell' }).storage)).toBe('hell');
    expect(storedChoice(fakeStorage({ 'hub-modus': 'dunkel' }).storage)).toBe('dunkel');
    expect(storedChoice(fakeStorage({ 'hub-modus': 'lila' }).storage)).toBe('system');
  });

  it('„wie das System“ entfernt den Schlüssel', () => {
    const { data, storage } = fakeStorage({ 'hub-modus': 'dunkel' });
    saveChoice('system', storage);
    expect(data.has('hub-modus')).toBe(false);
    saveChoice('hell', storage);
    expect(data.get('hub-modus')).toBe('hell');
  });

  it('meldet die Wahl auf window, damit Kopfzeile und Seite Schritt halten', () => {
    const target = new EventTarget();
    vi.stubGlobal('window', target);
    try {
      const seen: string[] = [];
      target.addEventListener(MODE_EVENT, (e) => seen.push((e as CustomEvent<string>).detail));
      saveChoice('dunkel', fakeStorage().storage);
      saveChoice('system', fakeStorage().storage);
      expect(MODE_EVENT).toBe('hub-modus');
      expect(seen).toEqual(['dunkel', 'system']);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('gesperrter Speicher: Vorgabe System, keine Ausnahme', () => {
    expect(storedChoice(blocked)).toBe('system');
    expect(() => saveChoice('hell', blocked)).not.toThrow();
  });
});
