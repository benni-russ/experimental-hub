import { describe, expect, it } from 'vitest';
import { formatError, jsonTypeOf, showValue, validate, type Schema } from './jsonSchema';

const schema: Schema = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    size: { type: 'string', enum: ['S', 'M', 'L'] },
    code: { type: ['string', 'null'], pattern: '^[0-9]{3}$' },
    count: { type: 'integer' },
  },
  required: ['name', 'size'],
  additionalProperties: false,
};

describe('jsonTypeOf', () => {
  it('nennt die JSON-Typen, Arrays und null getrennt von Objekten', () => {
    expect([null, [], {}, 'a', 1, 1.5, true, undefined].map(jsonTypeOf)).toEqual([
      'null',
      'array',
      'object',
      'string',
      'number',
      'number',
      'boolean',
      'undefined',
    ]);
  });
});

describe('validate', () => {
  it('ein passendes Objekt hat keine Verstöße', () => {
    expect(validate({ name: 'Pulli', size: 'M' }, schema)).toEqual([]);
    expect(validate({ name: 'Pulli', size: 'M', code: null, count: 3 }, schema)).toEqual([]);
    expect(validate({ name: 'Pulli', size: 'M', code: '042' }, schema)).toEqual([]);
  });

  it('falscher Typ an der Wurzel beendet die Prüfung', () => {
    expect(validate(null, schema)).toEqual([{ path: '', message: 'erwartet object, bekommen null' }]);
    expect(validate([], schema)).toEqual([{ path: '', message: 'erwartet object, bekommen array' }]);
    expect(validate('x', schema)).toEqual([{ path: '', message: 'erwartet object, bekommen string "x"' }]);
  });

  it('fehlende Pflichtfelder, dann unerwartete Felder, dann die Felder selbst', () => {
    expect(validate({ extra: 1, count: 1.5 }, schema)).toEqual([
      { path: '/name', message: 'Pflichtfeld fehlt' },
      { path: '/size', message: 'Pflichtfeld fehlt' },
      { path: '/extra', message: 'Feld ist im Schema nicht vorgesehen' },
      { path: '/count', message: 'erwartet integer, bekommen number 1.5' },
    ]);
  });

  it('enum und pattern mit Wert in der Meldung', () => {
    expect(validate({ name: 'a', size: 'XL' }, schema)).toEqual([{ path: '/size', message: '"XL" ist nicht erlaubt; erlaubt sind S, M, L' }]);
    expect(validate({ name: 'a', size: 'S', code: '12' }, schema)).toEqual([{ path: '/code', message: '"12" passt nicht zum Muster ^[0-9]{3}$' }]);
    // pattern gilt nur für Strings; eine Zahl scheitert am Typ.
    expect(validate({ name: 'a', size: 'S', code: 123 }, schema)).toEqual([{ path: '/code', message: 'erwartet string oder null, bekommen number 123' }]);
  });

  it('ohne additionalProperties: false sind weitere Felder erlaubt', () => {
    expect(validate({ a: 1, b: 2 }, { type: 'object', properties: { a: { type: 'number' } } })).toEqual([]);
  });

  it('ein Feld namens hasOwnProperty bringt die Prüfung nicht durcheinander', () => {
    expect(validate({ name: 'a', size: 'S', hasOwnProperty: 1 }, schema)).toEqual([
      { path: '/hasOwnProperty', message: 'Feld ist im Schema nicht vorgesehen' },
    ]);
  });
});

describe('Meldungen', () => {
  it('kürzt lange Werte und nennt den Pfad', () => {
    expect(showValue('x'.repeat(40))).toHaveLength(30);
    expect(formatError({ path: '/urgent', message: 'Pflichtfeld fehlt' })).toBe('/urgent: Pflichtfeld fehlt');
    expect(formatError({ path: '', message: 'erwartet object, bekommen null' })).toBe('(ganzer Wert): erwartet object, bekommen null');
  });
});
