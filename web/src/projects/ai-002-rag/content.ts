import type { ContentMeta } from '@hub/shared';

// Zahlen in diesen Texten: Schätzfrage 12 Artikel × 3 Abschnitte = 36 (5 Sätze zu je höchstens 2,
// nicht 60 / 2 = 30), Demo 28 Abschnitte bei 2 Sätzen, Frage 4 mit k = 3 und 10 Fragen. Alle in
// content.test.ts gegen retrieval.ts. Suche und Modell sind nachgebaut; keine Zahl ist eine Aussage
// über echte Systeme.
// Quiz, Karten und Reflexion zeigen reinen Text: dort keine Backticks. Code-Aufgaben setzen `…` als Code.

const lines = (...l: string[]) => `${l.join('\n')}\n`;

export const meta: ContentMeta = {
  id: 'AI-002',
  slug: 'rag',
  title: 'RAG einfach visualisiert',
  track: 'ai',
  kind: 'project',
  question: 'Wie findet ein RAG-System die passenden Stellen, bevor das Modell antwortet?',
  buildsOn: ['AI-001'],
  leadsTo: [],
  intro: {
    text:
      'Im Hilfe-Center von Nordlicht Sport steht, wie lange eine Lieferung dauert, wie eine Rücksendung geht und wofür ein Gutschein gilt. ' +
      'Ein Sprachmodell soll damit Kundenanfragen beantworten, wie du sie schon beim Einordnen als JSON gesehen hast. Das Hilfe-Center kennt es aber nicht: Es sieht nur, was im Prompt steht. ' +
      'Also sucht ein Programm vorher die passenden Stellen heraus und legt sie der Frage bei. Das heißt Retrieval-Augmented Generation, kurz RAG. ' +
      'Hier siehst du jeden Schritt: welche Wörter gesucht werden, welche Abschnitte gewinnen und was das Modell macht, wenn die richtige Stelle fehlt. ' +
      'Suche und Modell sind nachgebaut, nichts geht ins Internet. ' +
      'Schätz zuerst aus dem Bauch: Wie viele Abschnitte entstehen aus 12 Artikeln mit je 5 Sätzen, wenn ein Abschnitt höchstens 2 Sätze hat?',
    estimateQuestionId: 'AI-002-quiz-01',
  },
  quiz: [
    {
      id: 'AI-002-quiz-01',
      type: 'estimate',
      prompt: 'Ein Hilfe-Center hat 12 Artikel mit je 5 Sätzen. Du teilst jeden Artikel in Abschnitte von höchstens 2 Sätzen. Wie viele Abschnitte entstehen?',
      answer: 36,
      tolerance: 0.1,
      unit: 'Abschnitte',
      explanation:
        'Aus 5 Sätzen werden 3 Abschnitte: zwei mit 2 Sätzen und einer mit dem letzten Satz allein. 12 × 3 = 36. ' +
        'Wer 60 Sätze durch 2 teilt, kommt auf 30 und übersieht den Rest je Artikel; Abschnitte gehen nicht über die Grenze eines Artikels. ' +
        'In der Demo sind es bei 2 Sätzen 28 Abschnitte, weil die meisten Artikel nur 4 Sätze haben. Das Modell sieht davon nur die besten paar.',
    },
    {
      id: 'AI-002-quiz-02',
      type: 'choice',
      prompt: 'Die Frage „Wann bekomme ich mein Geld zurück?“ findet ohne Synonyme den Artikel zur Erstattung nicht. Woran liegt das?',
      options: [
        'Der Artikel ist zu lang, deshalb schneidet die Suche ihn vor dem Vergleich ab.',
        'Der Artikel sagt Erstattung und Betrag statt Geld; verglichen werden nur Wörter.',
        'Fragen, die mit Wann beginnen, übergeht die Suche grundsätzlich und ganz.',
        'Der Artikel steht zu weit hinten im Hilfe-Center und kommt nicht mehr dran.',
      ],
      correctIndex: 1,
      explanation:
        'Die Wortsuche zählt, welche Suchwörter in einem Abschnitt vorkommen. Geld steht in keinem Artikel, zurück nur bei Rücksendung, Umtausch und Passwort. ' +
        'Deshalb gewinnen dort falsche Abschnitte. Mit Synonymen kommen Erstattung und Betrag dazu, und Frage 4 findet ihre Stelle. ' +
        'Eine Bedeutungssuche mit Embeddings braucht keine solche Liste: Sie erkennt, dass Geld zurück und Erstattung nah beieinanderliegen.',
    },
    {
      id: 'AI-002-quiz-03',
      type: 'choice',
      prompt: 'Ohne Quellenpflicht antwortet das Modell auf die Frage nach dem Abholen im Laden: „Ja, du kannst jede Bestellung kostenlos in einer unserer Filialen abholen.“ Was ist passiert?',
      options: [
        'Die Suche hat den Artikel zur Abholung gefunden, nur zu weit unten.',
        'Das Modell hat sich beim Abschreiben aus der Quelle schlicht vertippt.',
        'Es gibt keinen passenden Artikel, und das Modell füllt die Lücke mit Erfundenem.',
        'Die Synonymliste hat das Wort Laden durch das Wort Filiale ersetzt.',
      ],
      correctIndex: 2,
      explanation:
        'Zum Abholen steht nichts im Hilfe-Center, die Treffer handeln von anderem. Ein Modell ohne Pflicht zur Quelle antwortet trotzdem, plausibel und falsch. ' +
        'Mit Quellenpflicht sagt es, dass es dazu nichts findet, und das ist hier die richtige Antwort. ' +
        'Die Synonymliste ersetzt übrigens nichts, sie ergänzt: Mit ihr kommt der Satz über die Filiale der Post nach oben, was die Erfindung eher noch begünstigt.',
    },
    {
      id: 'AI-002-quiz-04',
      type: 'choice',
      prompt: 'Warum ist ein einzelner Satz als Abschnitt oft zu klein?',
      options: [
        'Ein Satz hat zu wenige Buchstaben, um eine Punktzahl über null zu bekommen.',
        'Das Suchwort steht im einen Satz, die Antwort im nächsten; getrennt fehlt der Bezug.',
        'Kurze Abschnitte lassen sich im Prompt nicht mehr sauber nummerieren.',
        'Das Modell liest Abschnitte mit nur einem Satz grundsätzlich gar nicht.',
      ],
      correctIndex: 1,
      explanation:
        'Bei Frage 4 steht Erstattung im zweiten Satz des Artikels, wie lange es dauert, im dritten. Mit Synonymen und k = 3 findet die Suche die Stelle bei 2 Sätzen je Abschnitt, ' +
        'bei einem Satz nicht. Zu groß ist auch nicht gut: Dann steht viel Fremdes im Prompt, und ein langer Abschnitt mit einem Treffwort verliert gegen einen kurzen. ' +
        'Oft lohnt es sich, die Größe an einer Testmenge auszuprobieren, so wie hier mit 10 Fragen.',
    },
  ],
  reflection: [
    {
      id: 'AI-002-refl-01',
      prompt: 'Erkläre einer Kollegin in eigenen Worten, was zwischen der Kundenfrage und der Antwort des Modells passiert und an welcher Stelle es am häufigsten schiefgeht.',
    },
    {
      id: 'AI-002-refl-02',
      prompt:
        'Welche Texte aus deiner Arbeit würdest du einem Modell auf diese Weise mitgeben? Wie würdest du sie in Abschnitte teilen, und woran würdest du merken, dass die Suche danebenliegt?',
    },
    {
      id: 'AI-002-refl-03',
      prompt: 'Ein Modell soll lieber „Dazu finde ich nichts“ sagen als etwas erfinden. Wann wäre dir eine erfundene, aber plausible Antwort trotzdem lieber, und warum ist das gefährlich?',
    },
  ],
  cards: [
    {
      id: 'AI-002-card-01',
      front: 'Was heißt RAG?',
      back: 'Retrieval-Augmented Generation: Erst sucht ein Programm passende Stellen aus eigenen Texten, dann bekommt das Modell sie zusammen mit der Frage im Prompt und antwortet daraus.',
    },
    {
      id: 'AI-002-card-02',
      front: 'Warum teilt man Artikel in Abschnitte?',
      back: 'Damit nur das Passende in den Prompt kommt. Zu kleine Abschnitte reißen Zusammenhang auseinander, zu große bringen viel Fremdes mit und machen den Prompt lang.',
    },
    {
      id: 'AI-002-card-03',
      front: 'Was belohnt die Wortsuche BM25?',
      back: 'Seltene Suchwörter zählen mehr als häufige, eine Wiederholung im Abschnitt bringt immer weniger dazu, und lange Abschnitte werden gegenüber kurzen ausgeglichen.',
    },
    {
      id: 'AI-002-card-04',
      front: 'Was regelt k?',
      back: 'Wie viele Treffer in den Prompt kommen. Ein größeres k findet die richtige Stelle öfter, kostet aber mehr Text und bringt mehr Abschnitte mit, die nichts zur Frage sagen.',
    },
    {
      id: 'AI-002-card-05',
      front: 'Was können Embeddings, was die Wortsuche nicht kann?',
      back: 'Sie stellen Texte als lange Zahlenreihen dar, ähnliche Bedeutung liegt nah beieinander. So findet Geld zurück auch Erstattung, ohne dass jemand eine Synonymliste pflegt.',
    },
    {
      id: 'AI-002-card-06',
      front: 'Was bringt die Quellenpflicht?',
      back: 'Das Modell darf nur aus den mitgegebenen Stellen antworten und nennt zu jeder Aussage die Nummer. Fehlt die Stelle, sagt es das, statt zu erfinden, und jede Aussage lässt sich nachprüfen.',
    },
    {
      id: 'AI-002-card-07',
      front: 'Wann ist eine Antwort unvollständig?',
      back: 'Wenn sie zwei Stellen braucht und nur eine unter den Treffern ist. Das Modell beantwortet dann nur den gefundenen Teil und sagt, dass es zum Rest nichts findet.',
    },
  ],
  codeTasks: [
    {
      id: 'AI-002-code-01',
      title: 'Text in Suchwörter zerlegen',
      prompt:
        'Schreib `tokenize(text)`: Die Funktion macht aus einem Text eine Liste von Suchwörtern. Alles wird kleingeschrieben, jedes Zeichen außer Buchstaben und Ziffern trennt Wörter, ' +
        'leere Stücke fallen weg, und Wörter aus der Liste `STOPWORDS` (steht schon bereit) auch.\n\n' +
        'Aus `Wann kommt meine Bestellung?` wird `[\'kommt\', \'bestellung\']`. Die Grundform aus der Demo lässt du hier weg. Der Code endet mit `return { tokenize };`.',
      starter: lines(
        '// STOPWORDS ist eine Liste wie [\'der\', \'die\', \'das\', \'und\', …]',
        'function tokenize(text) {',
        '  // dein Code: klein, trennen, Leeres und Stoppwörter weg',
        "  return text.split(' ');",
        '}',
        '',
        'return { tokenize };',
      ),
      hints: [
        '`text.toLowerCase()` macht alles klein. `replace(/[^\\p{L}\\p{N}]+/gu, \' \')` ersetzt jede Folge von Zeichen, die weder Buchstabe noch Ziffer sind, durch ein Leerzeichen; das `u` am Ende braucht es für Umlaute.',
        'Danach `split(\' \')` und `filter((w) => w.length > 0 && !STOPWORDS.includes(w))`.',
      ],
      solution: lines(
        'function tokenize(text) {',
        '  return text',
        '    .toLowerCase()',
        "    .replace(/[^\\p{L}\\p{N}]+/gu, ' ')",
        "    .split(' ')",
        '    .filter((w) => w.length > 0 && !STOPWORDS.includes(w));',
        '}',
        '',
        'return { tokenize };',
      ),
    },
    {
      id: 'AI-002-code-02',
      title: 'Treffer zählen und sortieren',
      prompt:
        'Schreib `topK(words, chunks, k)`. `words` ist die Liste der Suchwörter, `chunks` eine Liste von Abschnitten wie `{ id: \'H03-1\', words: [\'artikel\', \'tagen\', …] }`. ' +
        'Zähl je Abschnitt, wie viele verschiedene Suchwörter in seinen `words` vorkommen; ein Suchwort zählt je Abschnitt höchstens einmal.\n\n' +
        'Abschnitte ohne Treffer fallen weg. Sortiert wird nach der Zahl absteigend, bei Gleichstand nach `id` aufsteigend. Gib die ersten `k` als `{ id, count }` zurück. ' +
        'Das ist eine einfache Form der Wortsuche; BM25 in der Demo gewichtet zusätzlich. Der Code endet mit `return { topK };`.',
      starter: lines(
        'function topK(words, chunks, k) {',
        '  // dein Code: zählen, Nullen weg, sortieren, die ersten k',
        '  return chunks.slice(0, k).map((c) => ({ id: c.id, count: 0 }));',
        '}',
        '',
        'return { topK };',
      ),
      hints: [
        'Mit `new Set(words)` zählt jedes Suchwort nur einmal. Für jeden Abschnitt: `[...unique].filter((w) => chunk.words.includes(w)).length`.',
        '`sort((a, b) => b.count - a.count || (a.id < b.id ? -1 : 1))` sortiert nach Zahl und bei Gleichstand nach ID. Danach `slice(0, k)`.',
      ],
      solution: lines(
        'function topK(words, chunks, k) {',
        '  const unique = [...new Set(words)];',
        '  return chunks',
        '    .map((chunk) => ({ id: chunk.id, count: unique.filter((w) => chunk.words.includes(w)).length }))',
        '    .filter((hit) => hit.count > 0)',
        '    .sort((a, b) => b.count - a.count || (a.id < b.id ? -1 : 1))',
        '    .slice(0, k);',
        '}',
        '',
        'return { topK };',
      ),
    },
    {
      id: 'AI-002-code-03',
      title: 'Den Prompt zusammensetzen',
      prompt:
        'Schreib `buildPrompt(question, hits)`. `hits` ist eine Liste von Treffern wie `{ id: \'H03-1\', text: \'Du kannst …\' }`, der beste zuerst. ' +
        'Der Prompt besteht aus Zeilen, verbunden mit `\'\\n\'`: zuerst `INSTRUCTION` (steht schon bereit), dann eine leere Zeile, dann `Quellen:`, ' +
        'dann je Treffer eine Zeile `[1] (H03-1) Du kannst …` mit fortlaufender Nummer ab 1, dann eine leere Zeile und zuletzt `Frage: ` mit der Frage.\n\n' +
        'Ohne Treffer steht statt der Quellen die Zeile `(keine Quellen gefunden)`. Die Nummern braucht das Modell, um seine Quellen zu nennen. Der Code endet mit `return { buildPrompt };`.',
      starter: lines(
        'function buildPrompt(question, hits) {',
        '  // dein Code: Anweisung, Quellen mit Nummer, Frage',
        "  return INSTRUCTION + '\\n' + question;",
        '}',
        '',
        'return { buildPrompt };',
      ),
      hints: [
        "`hits.map((hit, i) => '[' + (i + 1) + '] (' + hit.id + ') ' + hit.text)` baut die Quellenzeilen; `i` beginnt bei 0, deshalb `+ 1`.",
        "Sammle alle Zeilen in einem Array: `[INSTRUCTION, '', 'Quellen:', ...sources, '', 'Frage: ' + question]`, und verbinde sie mit `join('\\n')`. Ist `hits` leer, ist `sources` `['(keine Quellen gefunden)']`.",
      ],
      solution: lines(
        'function buildPrompt(question, hits) {',
        '  const sources =',
        "    hits.length === 0 ? ['(keine Quellen gefunden)'] : hits.map((hit, i) => `[${i + 1}] (${hit.id}) ${hit.text}`);",
        "  return [INSTRUCTION, '', 'Quellen:', ...sources, '', `Frage: ${question}`].join('\\n');",
        '}',
        '',
        'return { buildPrompt };',
      ),
    },
  ],
};
