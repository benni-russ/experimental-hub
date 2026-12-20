import { describe, expect, it } from 'vitest';
import { blocked, fakeStorage } from './fakeStorage';
import { REVIEW_LIMIT_KEY, applyLimit, readReviewLimit, writeReviewLimit } from './reviewLimit';

describe('Höchstzahl je Lernrunde', () => {
  it('Schlüssel hub-lernrunde-max', () => expect(REVIEW_LIMIT_KEY).toBe('hub-lernrunde-max'));

  it('ohne Wahl: alle (null)', () => expect(readReviewLimit(fakeStorage().storage)).toBeNull());

  it('liest 10, 20, 30', () => {
    for (const v of [10, 20, 30] as const) {
      expect(readReviewLimit(fakeStorage({ 'hub-lernrunde-max': String(v) }).storage)).toBe(v);
    }
  });

  it('andere Werte gelten als alle', () => {
    for (const v of ['0', '15', '-10', 'abc', '', '10.5', '1e1']) {
      expect(readReviewLimit(fakeStorage({ 'hub-lernrunde-max': v }).storage)).toBeNull();
    }
  });

  it('schreibt die Zahl, „alle“ entfernt den Schlüssel', () => {
    const { data, storage } = fakeStorage();
    writeReviewLimit(storage, 20);
    expect(data.get('hub-lernrunde-max')).toBe('20');
    writeReviewLimit(storage, null);
    expect(data.has('hub-lernrunde-max')).toBe(false);
  });

  it('gesperrter Speicher: Vorgabe, keine Ausnahme', () => {
    expect(readReviewLimit(blocked)).toBeNull();
    expect(() => writeReviewLimit(blocked, 10)).not.toThrow();
    expect(() => writeReviewLimit(blocked, null)).not.toThrow();
  });
});

describe('applyLimit', () => {
  const items = Array.from({ length: 25 }, (_, i) => i);

  it('nimmt die ersten n, der Rest wird gezählt', () => {
    const { round, rest } = applyLimit(items, 10);
    expect(round).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(rest).toBe(15);
  });

  it('weniger Karten als die Grenze: alle, kein Rest', () => {
    expect(applyLimit(items, 30)).toEqual({ round: items, rest: 0 });
  });

  it('genau die Grenze: kein Rest', () => {
    expect(applyLimit(items.slice(0, 20), 20).rest).toBe(0);
  });

  it('ohne Grenze: alle', () => {
    expect(applyLimit(items, null)).toEqual({ round: items, rest: 0 });
  });

  it('leere Liste', () => expect(applyLimit([], 10)).toEqual({ round: [], rest: 0 }));
});
