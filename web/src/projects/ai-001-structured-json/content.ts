import type { ContentMeta } from '@hub/shared';

// Zahlen in diesen Texten: Schätzfrage 1.000 × 0,1 × 0,1 = 10 (90 % gültig je Versuch, 100 nach dem
// ersten), Demo 9 von 20 auf Anhieb, 15 mit Reparatur, 19 mit Nachfrage, 20 gültig und 18 richtig bei
// erzwungenem Schema, Anfrage 20 bricht ab. Alle in content.test.ts gegen evaluate() und runMessage().
// Das Modell ist nachgebaut; keine Zahl hier ist eine Aussage über echte Modelle.
// Quiz, Karten und Reflexion zeigen reinen Text: dort keine Backticks. Code-Aufgaben setzen `…` als Code.

const lines = (...l: string[]) => `${l.join('\n')}\n`;

export const meta: ContentMeta = {
  id: 'AI-001',
  slug: 'structured-json',
  title: 'Prompt → Structured JSON',
  track: 'ai',
  kind: 'project',
  question: 'Wie bekomme ich verlässlich strukturierte Ausgaben von einem Modell, und wie prüfe ich sie?',
  buildsOn: ['B-001'],
  leadsTo: ['AI-002'],
  intro: {
    text:
      'Ein Shop bekommt jeden Tag Kundenanfragen: Wo bleibt mein Paket, kann ich das zurückschicken, warum wurde doppelt abgebucht? ' +
      'Ein Sprachmodell soll sie vorsortieren, damit die richtige Person sie zuerst sieht. Eine freundliche Antwort in ganzen Sätzen hilft dabei nicht: ' +
      'Ein Programm braucht jedes Mal dieselben Felder mit denselben erlaubten Werten, also ein JSON-Objekt nach festem Schema. ' +
      'Hier siehst du, was ein Modell dabei typischerweise falsch macht, wie du jede Antwort prüfst und was Reparieren und Nachfragen bringen. ' +
      'Das Modell ist nachgebaut, nichts geht ins Internet. ' +
      'Schätz zuerst aus dem Bauch: Wenn 90 % der Antworten gültig sind und du jede ungültige einmal nachfragst, wie viele von 1.000 bleiben ungültig?',
    estimateQuestionId: 'AI-001-quiz-01',
  },
  quiz: [
    {
      id: 'AI-001-quiz-01',
      type: 'estimate',
      prompt:
        'Ein Modell liefert bei jedem Versuch zu 90 % gültiges JSON, egal wie oft du fragst. Von 1.000 Anfragen fragst du jede ungültige genau einmal nach. Wie viele bleiben ungültig?',
      answer: 10,
      tolerance: 0.5,
      unit: 'Anfragen',
      explanation:
        'Nach dem ersten Versuch sind 100 ungültig. Von ihnen scheitert beim zweiten Versuch wieder ein Zehntel: 1.000 × 0,1 × 0,1 = 10. ' +
        'Das gilt aber nur, wenn die Fehler unabhängig voneinander sind. In der Demo sind sie es nicht immer: Bei der Gutschein-Anfrage nennt das Modell ' +
        'auch beim zweiten Mal einen Wert, den das Schema nicht erlaubt, weil keine Kategorie passt. Nachfragen hilft gegen Ausrutscher, nicht gegen eine Lücke im Schema.',
    },
    {
      id: 'AI-001-quiz-02',
      type: 'choice',
      prompt: 'Das Modell antwortet mit einem freundlichen Satz und danach einem Codeblock mit gültigem JSON. Was macht JSON.parse mit der ganzen Antwort?',
      options: [
        'Es liest das Objekt im Codeblock heraus und übergeht den Satz.',
        'Es wirft einen SyntaxError, denn der Text als Ganzes ist kein JSON.',
        'Es liefert den ganzen Text als einen einzigen langen String.',
        'Es liefert ein Objekt, in dem der Satz als eigenes Feld steht.',
      ],
      correctIndex: 1,
      explanation:
        'JSON.parse sucht nicht nach JSON in einem Text, es verlangt, dass der ganze Text JSON ist. Schon das erste Wort des Satzes ist ungültig. ' +
        'Eine lokale Reparatur kann den Codeblock auspacken und vom ersten bis zum letzten geschweiften Klammerzeichen schneiden. ' +
        'Besser ist, es gar nicht so weit kommen zu lassen: Format im Prompt oder ein erzwungenes Schema.',
    },
    {
      id: 'AI-001-quiz-03',
      type: 'choice',
      prompt: 'Mit „Schema erzwungen“ besteht in der Demo jede Antwort die Schemaprüfung. Was folgt daraus?',
      options: [
        'Die Form stimmt; ob der Inhalt stimmt, zeigt erst ein Vergleich mit Erwartungen.',
        'Alle Einordnungen stimmen, ein Vergleich mit Erwartungen ist überflüssig.',
        'Das Modell macht ab jetzt keine Fehler mehr, auch keine inhaltlichen.',
        'Die Schemaprüfung im eigenen Code kann man ab jetzt ganz weglassen.',
      ],
      correctIndex: 0,
      explanation:
        'In der Demo sind so alle 20 Antworten gültig, aber nur 18 richtig. Beim Umtausch liest das Modell eine Produktfrage, und beim Gutschein muss es eine ' +
        'der vier Kategorien wählen und nimmt die falsche. Ein Schema prüft Felder, Typen und erlaubte Werte, nicht, ob die Einordnung stimmt. ' +
        'Dafür braucht es eine Testmenge mit Antworten, die ein Mensch vorher festgelegt hat.',
    },
    {
      id: 'AI-001-quiz-04',
      type: 'choice',
      prompt: 'Eine Antwort bricht mitten im JSON ab, weil das Längenlimit erreicht ist. Was ist die sinnvollste Reaktion?',
      options: [
        'Die fehlenden Klammern ergänzen und das Objekt weiterverarbeiten.',
        'Die vorhandenen Felder übernehmen und den Rest mit null auffüllen.',
        'Die Anfrage endgültig verwerfen, weil das Modell sie nicht kann.',
        'Als ungültig behandeln und neu fragen, mit kürzerer Antwort oder mehr Platz.',
      ],
      correctIndex: 3,
      explanation:
        'Was nach dem Abbruch gekommen wäre, weiß niemand. Ein zugeklammertes Objekt sähe gültig aus, obwohl ein Feld halb ist oder fehlt; die Reparatur in der Demo ' +
        'klammert deshalb nie zu. Bei Anfrage 20 bringt die Nachfrage eine kurze, gültige Antwort. Bricht es wieder ab, hilft ein höheres Limit ' +
        'oder eine Anweisung, die kein langes Begründungsfeld verlangt.',
    },
  ],
  reflection: [
    {
      id: 'AI-001-refl-01',
      prompt:
        'Erkläre einer Kollegin in eigenen Worten, warum ein Format im Prompt allein nicht reicht und was dein Code mit jeder Antwort eines Modells trotzdem tun muss.',
    },
    {
      id: 'AI-001-refl-02',
      prompt:
        'Wo würdest du in deiner Arbeit die Ausgabe eines Modells weiterverarbeiten? Welche Felder bräuchtest du, und was soll passieren, wenn eine Antwort ungültig bleibt?',
    },
    {
      id: 'AI-001-refl-03',
      prompt: 'Reparieren oder nachfragen: Welche Fehler würdest du selbst reparieren, welche nie, und warum?',
    },
  ],
  cards: [
    {
      id: 'AI-001-card-01',
      front: 'Was heißt strukturierte Ausgabe bei einem Sprachmodell?',
      back: 'Das Modell antwortet nicht in Sätzen, sondern mit einem Datenobjekt in festem Format, meist JSON nach einem Schema. So kann ein Programm die Antwort weiterverarbeiten, ohne zu raten.',
    },
    {
      id: 'AI-001-card-02',
      front: 'Was legt ein JSON Schema fest?',
      back: 'Welche Felder es gibt, welche Pflicht sind, welchen Typ sie haben und welche Werte erlaubt sind, etwa mit type, required, enum und pattern. Mit additionalProperties: false ist jedes weitere Feld ein Fehler.',
    },
    {
      id: 'AI-001-card-03',
      front: 'In welcher Reihenfolge prüfst du die Antwort eines Modells?',
      back: 'Erst JSON.parse: Ist es überhaupt JSON? Dann das Schema: Stimmen Felder, Typen und Werte? Zuletzt der Inhalt: Passt die Einordnung zu dem, was ein Mensch für diese Anfrage festgelegt hat?',
    },
    {
      id: 'AI-001-card-04',
      front: 'Was darf eine lokale Reparatur, und was nicht?',
      back: 'Sie darf Syntax richten: einen Codeblock auspacken, Text vor und nach dem Objekt abschneiden, ein Komma vor der schließenden Klammer streichen. Inhalte darf sie nicht erfinden: kein fehlendes Feld füllen, keinen Typ raten, kein abgebrochenes Objekt zuklammern.',
    },
    {
      id: 'AI-001-card-05',
      front: 'Wie sieht eine gute Nachfrage aus?',
      back: 'Sie schickt die konkrete Fehlermeldung mit, etwa „/urgent: erwartet boolean“, und bittet nur um das korrigierte Objekt. Dazu gehört eine Obergrenze für Versuche, denn jeder Aufruf kostet Zeit und Geld.',
    },
    {
      id: 'AI-001-card-06',
      front: 'Garantiert ein erzwungenes Schema richtige Antworten?',
      back: 'Nein, es sorgt dafür, dass die Form passt. In der Demo sind so alle 20 Antworten gültig, aber nur 18 richtig. Ob der Inhalt stimmt, zeigt erst der Vergleich mit einer Testmenge.',
    },
    {
      id: 'AI-001-card-07',
      front: 'Warum hilft Nachfragen nicht gegen jeden Fehler?',
      back: 'Weil sich manche Fehler wiederholen. Passt keine erlaubte Kategorie, nennt das Modell auch beim zweiten Mal einen unerlaubten Wert. Dann muss sich das Schema ändern, etwa um eine Kategorie für Sonstiges.',
    },
  ],
  codeTasks: [
    {
      id: 'AI-001-code-01',
      title: 'JSON herausschneiden',
      prompt:
        'Schreib `extractJson(text)`: Die Funktion bekommt die Rohantwort des Modells und gibt nur das Objekt darin als Text zurück, vom ersten `{` bis einschließlich dem letzten `}`. ' +
        'Gibt es kein `{` mit einem `}` dahinter, gib `null` zurück.\n\n' +
        'Aus `Gerne: {"urgent": true} Bis bald!` wird `{"urgent": true}`. Ein Codeblock um das Objekt fällt damit von selbst weg. ' +
        'Fehlt bei einer abgebrochenen Antwort das letzte `}`, ist das Ergebnis `null`: Zuklammern ist keine Reparatur. Der Code endet mit `return { extractJson };`.',
      starter: lines('function extractJson(text) {', '  // dein Code: vom ersten { bis zum letzten }', '  return text;', '}', '', 'return { extractJson };'),
      hints: [
        '`text.indexOf(\'{\')` findet die erste öffnende Klammer, `text.lastIndexOf(\'}\')` die letzte schließende. Beide liefern `-1`, wenn es keine gibt.',
        'Ist `start < 0` oder `end < start`, gib `null` zurück. Sonst `text.slice(start, end + 1)`: Das Ende gehört bei `slice` nicht mehr dazu, deshalb `+ 1`.',
      ],
      solution: lines(
        'function extractJson(text) {',
        "  const start = text.indexOf('{');",
        "  const end = text.lastIndexOf('}');",
        '  if (start < 0 || end < start) return null;',
        '  return text.slice(start, end + 1);',
        '}',
        '',
        'return { extractJson };',
      ),
    },
    {
      id: 'AI-001-code-02',
      title: 'Die Einordnung prüfen',
      prompt:
        'Schreib `checkTicket(value)`: Die Funktion prüft ein geparstes Objekt und gibt eine Liste von Meldungen zurück, leer heißt gültig. ' +
        'Jede Meldung beginnt mit dem Feldnamen und einem Doppelpunkt, etwa `\'urgent: fehlt\'`. Ist `value` gar kein Objekt (auch `null` oder ein Array), gib `[\'kein Objekt\']` zurück.\n\n' +
        'Pflicht sind genau vier Felder, andere sind nicht erlaubt: `category` ist `\'shipping\'`, `\'return\'`, `\'payment\'` oder `\'product\'`; ' +
        '`sentiment` ist `\'positive\'`, `\'neutral\'` oder `\'negative\'`; `orderId` ist `null` oder ein Text aus genau sechs Ziffern; `urgent` ist `true` oder `false`. ' +
        'Je Feld genügt eine Meldung. Der Code endet mit `return { checkTicket };`.',
      starter: lines(
        "const FIELDS = ['category', 'sentiment', 'orderId', 'urgent'];",
        '',
        'function checkTicket(value) {',
        '  const errors = [];',
        '  for (const field of FIELDS) {',
        '    if (!(field in value)) errors.push(`${field}: fehlt`);',
        '  }',
        '  // dein Code: kein Objekt, fremde Felder, Typen und erlaubte Werte',
        '  return errors;',
        '}',
        '',
        'return { checkTicket };',
      ),
      hints: [
        '`typeof null` ist auch `\'object\'`, und Arrays sind Objekte. Prüf deshalb zuerst `value === null` und `Array.isArray(value)`.',
        'Fremde Felder findest du mit `Object.keys(value)` und `FIELDS.includes(key)`. Für die Nummer: `typeof value.orderId === \'string\' && /^[0-9]{6}$/.test(value.orderId)`.',
      ],
      solution: lines(
        "const FIELDS = ['category', 'sentiment', 'orderId', 'urgent'];",
        "const CATEGORIES = ['shipping', 'return', 'payment', 'product'];",
        "const SENTIMENTS = ['positive', 'neutral', 'negative'];",
        '',
        'function checkTicket(value) {',
        "  if (typeof value !== 'object' || value === null || Array.isArray(value)) return ['kein Objekt'];",
        '  const errors = [];',
        '  for (const field of FIELDS) {',
        '    if (!(field in value)) errors.push(`${field}: fehlt`);',
        '  }',
        '  for (const key of Object.keys(value)) {',
        '    if (!FIELDS.includes(key)) errors.push(`${key}: nicht vorgesehen`);',
        '  }',
        "  if ('category' in value && !CATEGORIES.includes(value.category)) errors.push('category: nicht erlaubt');",
        "  if ('sentiment' in value && !SENTIMENTS.includes(value.sentiment)) errors.push('sentiment: nicht erlaubt');",
        "  const id = value.orderId;",
        "  if ('orderId' in value && id !== null && !(typeof id === 'string' && /^[0-9]{6}$/.test(id))) {",
        "    errors.push('orderId: null oder sechs Ziffern als Text');",
        '  }',
        "  if ('urgent' in value && typeof value.urgent !== 'boolean') errors.push('urgent: true oder false');",
        '  return errors;',
        '}',
        '',
        'return { checkTicket };',
      ),
    },
    {
      id: 'AI-001-code-03',
      title: 'Nachfragen mit Obergrenze',
      prompt:
        'Schreib `askUntilValid(ask, check, maxAttempts)`. `ask(feedback)` spielt das Modell: Es gibt ein Promise auf die Rohantwort als Text zurück. ' +
        'Beim ersten Aufruf ist `feedback` `null`, danach die Liste der Fehler aus dem Versuch davor. `check(value)` prüft ein geparstes Objekt wie in Aufgabe 2 und liefert eine Liste von Fehlern.\n\n' +
        'Ruf `ask` höchstens `maxAttempts`-mal auf. Ist eine Antwort kein JSON, zählt das als Fehler, die Liste ist dann `[\'kein gültiges JSON\']`. ' +
        'Bei Erfolg gib `{ ok: true, value, attempts }` zurück, sonst nach dem letzten Versuch `{ ok: false, errors, attempts }` mit den Fehlern dieses Versuchs. ' +
        '`attempts` ist die Zahl der Aufrufe. Die Funktion ist `async`; der Code endet mit `return { askUntilValid };`.',
      starter: lines(
        'async function askUntilValid(ask, check, maxAttempts) {',
        '  // dein Code: prüfen, bei Fehlern nachfragen, höchstens maxAttempts-mal',
        '  const value = JSON.parse(await ask(null));',
        '  return { ok: true, value, attempts: 1 };',
        '}',
        '',
        'return { askUntilValid };',
      ),
      hints: [
        'Eine Schleife `for (let attempt = 1; attempt <= maxAttempts; attempt++)`; vor ihr `let feedback = null;` und `let errors = [];`, damit beide den Durchlauf überleben.',
        '`JSON.parse` in ein eigenes `try { … } catch { … }`: Im `catch` setzt du `errors` auf die Meldung und machst mit `continue` weiter. Am Ende jedes Durchlaufs wird `feedback = errors;`.',
      ],
      solution: lines(
        'async function askUntilValid(ask, check, maxAttempts) {',
        '  let feedback = null;',
        '  let errors = [];',
        '  for (let attempt = 1; attempt <= maxAttempts; attempt++) {',
        '    const raw = await ask(feedback);',
        '    let value;',
        '    try {',
        '      value = JSON.parse(raw);',
        '    } catch {',
        "      errors = ['kein gültiges JSON'];",
        '      feedback = errors;',
        '      continue;',
        '    }',
        '    errors = check(value);',
        '    if (errors.length === 0) return { ok: true, value, attempts: attempt };',
        '    feedback = errors;',
        '  }',
        '  return { ok: false, errors, attempts: maxAttempts };',
        '}',
        '',
        'return { askUntilValid };',
      ),
    },
  ],
};
