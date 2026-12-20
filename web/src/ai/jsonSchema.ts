// Ein kleiner Prüfer für eine Teilmenge von JSON Schema, für AI-001. Er kennt nur, was
// die Demo braucht: type (auch als Liste), enum, pattern, properties, required und
// additionalProperties: false. Reine Logik, keine Abhängigkeiten.

export type JsonType = 'string' | 'number' | 'integer' | 'boolean' | 'null' | 'object' | 'array';

export interface Schema {
  type?: JsonType | readonly JsonType[];
  enum?: readonly (string | number | boolean | null)[];
  /** regulärer Ausdruck, gilt nur für Strings */
  pattern?: string;
  properties?: Record<string, Schema>;
  required?: readonly string[];
  /** false: Felder, die nicht unter properties stehen, sind ein Fehler */
  additionalProperties?: boolean;
}

/** Ein Verstoß: wo (JSON Pointer, '' ist der ganze Wert) und was. */
export interface SchemaError {
  path: string;
  message: string;
}

/** Der JSON-Typ eines Werts, wie JSON Schema ihn nennt; ganze Zahlen heißen hier 'number'. */
export function jsonTypeOf(value: unknown): JsonType | 'undefined' {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (value === undefined) return 'undefined';
  const t = typeof value;
  if (t === 'string' || t === 'number' || t === 'boolean') return t;
  return 'object';
}

function matchesType(value: unknown, type: JsonType): boolean {
  if (type === 'integer') return typeof value === 'number' && Number.isInteger(value);
  return jsonTypeOf(value) === type;
}

/** Kurze Darstellung eines Werts für Meldungen. */
export function showValue(value: unknown): string {
  const text = JSON.stringify(value) ?? String(value);
  return text.length > 30 ? `${text.slice(0, 29)}…` : text;
}

const isPlainObject = (v: unknown): v is Record<string, unknown> => jsonTypeOf(v) === 'object';

/**
 * Prüft `value` gegen `schema` und liefert alle Verstöße, leer heißt gültig.
 * Reihenfolge: Typ (bei falschem Typ endet die Prüfung dort), dann enum und pattern,
 * bei Objekten fehlende Pflichtfelder, unerwartete Felder und zuletzt die Felder selbst.
 */
export function validate(value: unknown, schema: Schema, path = ''): SchemaError[] {
  const errors: SchemaError[] = [];
  const add = (message: string, at = path) => errors.push({ path: at, message });

  if (schema.type !== undefined) {
    const types: readonly JsonType[] = typeof schema.type === 'string' ? [schema.type] : schema.type;
    if (!types.some((t) => matchesType(value, t))) {
      const actual = jsonTypeOf(value);
      const shown = actual === 'object' || actual === 'array' || actual === 'undefined' || actual === 'null' ? '' : ` ${showValue(value)}`;
      add(`erwartet ${types.join(' oder ')}, bekommen ${actual}${shown}`);
      return errors;
    }
  }

  if (schema.enum !== undefined && !schema.enum.some((option) => option === value)) {
    add(`${showValue(value)} ist nicht erlaubt; erlaubt sind ${schema.enum.map((o) => String(o)).join(', ')}`);
  }

  if (schema.pattern !== undefined && typeof value === 'string' && !new RegExp(schema.pattern).test(value)) {
    add(`${showValue(value)} passt nicht zum Muster ${schema.pattern}`);
  }

  if (isPlainObject(value)) {
    const properties = schema.properties ?? {};
    for (const key of schema.required ?? []) {
      if (!Object.prototype.hasOwnProperty.call(value, key)) add('Pflichtfeld fehlt', `${path}/${key}`);
    }
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!Object.prototype.hasOwnProperty.call(properties, key)) add('Feld ist im Schema nicht vorgesehen', `${path}/${key}`);
      }
    }
    for (const [key, sub] of Object.entries(properties)) {
      if (Object.prototype.hasOwnProperty.call(value, key)) errors.push(...validate(value[key], sub, `${path}/${key}`));
    }
  }

  return errors;
}

/** Ein Verstoß als eine Zeile, etwa „/urgent: erwartet boolean, bekommen string "ja"“. */
export function formatError(error: SchemaError): string {
  return `${error.path === '' ? '(ganzer Wert)' : error.path}: ${error.message}`;
}
