import type { ContentMeta } from '@hub/shared';

// Zahlen in diesen Texten: Beispiel 3 %, MDE 10 %, 2.000 Besuche am Tag → 53.211 je Variante, 106.422 zusammen,
// 54 Tage, aufgerundet 56 Tage bzw. 8 Wochen; mit 50 % im Test 16 Wochen. Abgleich 3.400 zu 3.290 Bestellungen
// (rund 3 %, Faustregel 5 %), Adblocker 8 %, Werkzeug doppelt 6.800. Alle in content.test.ts mit planTest,
// compareSources und den Konstanten aus simulate.ts nachgerechnet. Quiz, Karten und Reflexion zeigen reinen Text:
// dort keine Backticks. Code-Aufgaben setzen `…` als Code.

const lines = (...l: string[]) => `${l.join('\n')}\n`;

export const meta: ContentMeta = {
  id: 'A-005',
  slug: 'own-test',
  title: 'Ein eigener Test von A bis Z',
  track: 'experimentation',
  kind: 'project',
  question: 'Wie wird aus einer Idee ein Test, dessen Ergebnis ich am Ende auch glauben kann?',
  buildsOn: ['A-001', 'A-003', 'D-003.1'],
  leadsTo: [],
  intro: {
    text:
      'Im Shop sollen die Produktbilder auf der Seite P01 größer werden. Die Idee klingt gut, aber bis ein Test sie bestätigt, ist es ein weiter Weg: ' +
      'eine Hypothese, die man widerlegen kann, eine Planung mit genug Besuchen, eine Anbindung, die richtig zählt, und eine Auswertung, die drei Quellen abgleicht. ' +
      'Hier gehst du den ganzen Weg einmal selbst, mit erfundenen Zahlen und einem Testlauf, den du beliebig wiederholen kannst. ' +
      'Schätz zuerst aus dem Bauch: 3 % der Besuche kaufen, der Test soll 10 % relativ mehr erkennen, und alle 2.000 Besuche am Tag kommen in den Test. Wie viele Tage braucht er?',
    estimateQuestionId: 'A-005-quiz-01',
  },
  quiz: [
    {
      id: 'A-005-quiz-01',
      type: 'estimate',
      prompt: 'Basisrate 3 %, der Test soll 10 % relativ erkennen, 2.000 Besuche am Tag kommen alle in den Test. Nach wie vielen Tagen ist die Stichprobe erreicht?',
      answer: 54,
      tolerance: 0.25,
      unit: 'Tage',
      explanation:
        'Je Variante braucht der Test 53.211 Besucher, zusammen 106.422. Bei 2.000 am Tag ist das nach 54 Tagen erreicht. ' +
        'Aufgerundet auf ganze Wochen läuft er 56 Tage, also 8 Wochen. Käme nur die Hälfte der Besuche in den Test, wären es schon 16 Wochen. ' +
        'Kleine Effekte auf kleine Raten brauchen viele Besuche.',
    },
    {
      id: 'A-005-quiz-02',
      type: 'choice',
      prompt: 'Der Shop zählt im Test 3.400 Bestellungen, GA4 nur 3.290. Was schließt du daraus?',
      options: [
        'Die Abweichung von rund 3 % ist für zwei Quellen normal, du prüfst nur, ob sie stabil bleibt.',
        'GA4 ist kaputt, und der ganze Test muss mit einer neuen Anbindung neu starten.',
        'Der Shop zählt Bestellungen doppelt, deshalb gilt nur die Zahl aus GA4 als richtig.',
        'Die Varianten sind ungleich verteilt, das ist ein Sample Ratio Mismatch.',
      ],
      correctIndex: 0,
      explanation:
        'Drei Quellen zählen nie genau gleich: andere Abgrenzung von Besuchen, fehlende Einwilligung, Werbeblocker. ' +
        'Als Faustregel dieses Hubs gelten bis 5 % als normal, mehr verdient eine Suche nach der Ursache. ' +
        'Ein SRM betrifft die Aufteilung auf A und B, nicht den Abgleich zweier Quellen.',
    },
    {
      id: 'A-005-quiz-03',
      type: 'choice',
      prompt: 'Das Werkzeug meldet 6.800 Bestellungen, der Shop 3.400. B liegt im Bericht trotzdem klar vorn. Was tust du?',
      options: [
        'Das Ergebnis übernehmen, weil das Verhältnis von B zu A trotzdem stimmen könnte.',
        'Die Zählung reparieren, denn jede Kaufrate im Bericht ist falsch und das Intervall mit.',
        'Den Test einfach doppelt so lange laufen lassen, bis sich die Zahlen angleichen.',
        'Nur die Besucherzahlen auswerten und die Bestellungen ganz aus dem Bericht nehmen.',
      ],
      correctIndex: 1,
      explanation:
        'Doppelt so viele Bestellungen wie im Shop heißt: Ein Ereignis wird zweimal gesendet. Damit ist jede Rate im Bericht falsch, und auch das Intervall rechnet mit falschen Zahlen. ' +
        'Länger laufen lassen ändert daran nichts. Erst reparieren, dann neu messen.',
    },
    {
      id: 'A-005-quiz-04',
      type: 'choice',
      prompt: 'Geplant sind 8 Wochen. Nach zwei Wochen ist B schon signifikant besser. Darfst du stoppen?',
      options: [
        'Ja, signifikant ist signifikant, egal zu welchem Zeitpunkt du nachschaust.',
        'Ja, aber nur, wenn die SRM-Prüfung in diesen zwei Wochen nicht anschlägt.',
        'Nein, wer zwischendurch schaut und beim ersten Treffer stoppt, sammelt Fehlalarme.',
        'Nein, ein Test muss immer genau doppelt so lange laufen wie geplant.',
      ],
      correctIndex: 2,
      explanation:
        'Das heißt Peeking: Jeder Blick ist eine neue Chance auf einen zufälligen Treffer. Wer beim ersten stoppt, findet viel öfter einen Effekt, den es nicht gibt. ' +
        'Laufzeit und Abbruchregel stehen vor dem Start fest. Früher aufhören geht nur mit Verfahren, die dafür gebaut sind.',
    },
    {
      id: 'A-005-quiz-05',
      type: 'choice',
      prompt: 'Warum sollte ein Test in ganzen Wochen laufen?',
      options: [
        'Weil sich die nötige Stichprobe nach einer Woche von selbst halbiert.',
        'Weil am Wochenende andere Menschen anders einkaufen als unter der Woche.',
        'Weil eine Woche immer genau die nötige Stichprobe für jeden Test liefert.',
        'Weil Zufallsschwankungen nach sieben Tagen ganz verschwinden.',
      ],
      correctIndex: 1,
      explanation:
        'Montags kaufen oft andere Menschen als sonntags. Läuft ein Test zehn Tage, sind manche Wochentage doppelt drin und verschieben das Ergebnis. ' +
        'Ganze Wochen gleichen das aus. Deshalb rundet der Planer die Laufzeit auf und warnt, wenn weniger als eine Woche nötig wäre.',
    },
  ],
  reflection: [
    {
      id: 'A-005-refl-01',
      prompt: 'Nimm eine eigene Testidee und schreib sie als Weil, glauben wir, messbar an. Welche Zahl aus Shop oder GA4 bräuchtest du für die Planung, und woher bekämst du sie?',
    },
    {
      id: 'A-005-refl-02',
      prompt: 'Welche der vier Fehlerquellen aus der Demo wäre in deinem Shop am wahrscheinlichsten, und an welcher Zahl würdest du sie zuerst bemerken?',
    },
    {
      id: 'A-005-refl-03',
      prompt: 'Der Planer sagt: über 8 Wochen. Was würdest du ändern, und was gibst du damit auf?',
    },
  ],
  cards: [
    {
      id: 'A-005-card-01',
      front: 'Welche vier Schritte hat ein Test von A bis Z?',
      back: 'Hypothese bilden, planen (Stichprobe und Laufzeit), aufsetzen (Zuteilung, Ausspielung, Ereignisse) und auswerten (Aufteilung prüfen, Quellen abgleichen, Intervall lesen).',
    },
    {
      id: 'A-005-card-02',
      front: 'Was geht in die Laufzeit eines Tests ein?',
      back: 'Die nötige Stichprobe aus Basisrate und kleinstem erkennbaren Effekt, die Besuche pro Tag und der Anteil davon im Test. Das Ergebnis wird auf ganze Wochen aufgerundet.',
    },
    {
      id: 'A-005-card-03',
      front: 'Warum zählen Shop, Testwerkzeug und GA4 nie genau gleich?',
      back: 'Sie zählen an verschiedenen Stellen: Der Shop jede Bestellung, das Werkzeug erst nach dem Laden seines Skripts, GA4 nur mit Einwilligung und ohne Werbeblocker. Kleine Abweichungen sind normal, große verdienen eine Suche.',
    },
    {
      id: 'A-005-card-04',
      front: 'Was ist eine brauchbare Faustregel für den Abgleich zweier Quellen?',
      back: 'In diesem Hub gelten bis 5 % Abweichung als normal. Das ist eine Faustregel, keine Branchenzahl. Wichtiger als die Grenze ist, dass die Abweichung in A und B gleich groß und über die Zeit stabil ist.',
    },
    {
      id: 'A-005-card-05',
      front: 'Was bewirkt Flackern in einem Test?',
      back: 'In B ist kurz die alte Fassung zu sehen, bevor das Skript sie tauscht. Ein Teil der Besucher sieht beide, der Effekt wird verwässert. Alle Quellen zählen gleich, deshalb fällt es im Abgleich nicht auf.',
    },
    {
      id: 'A-005-card-06',
      front: 'Warum ist eine Zuteilung vor der Einwilligung gefährlich?',
      back: 'Wer noch nicht zugestimmt hat, bekommt oft fest die alte Seite und landet in A. Dann ist A größer als geplant, und die SRM-Prüfung schlägt an. Das Ergebnis lässt sich nicht mehr lesen.',
    },
    {
      id: 'A-005-card-07',
      front: 'Was ist Peeking?',
      back: 'Während des Tests immer wieder aufs Ergebnis schauen und beim ersten signifikanten Wert stoppen. Jeder Blick ist eine neue Chance auf einen Zufallstreffer, deshalb steigen die Fehlalarme.',
    },
    {
      id: 'A-005-card-08',
      front: 'In welcher Reihenfolge liest du das Ergebnis?',
      back: 'Erst die Aufteilung prüfen, dann die Quellen abgleichen, dann das Intervall lesen. Schlägt die erste Prüfung an, wird der Rest nicht gelesen.',
    },
  ],
  codeTasks: [
    {
      id: 'A-005-code-01',
      title: 'Laufzeit in ganzen Wochen',
      prompt:
        'Schreib `testDays(perVariant, visitsPerDay, share)`. `perVariant` ist die nötige Zahl Besucher je Variante, `visitsPerDay` die Besuche pro Tag, `share` der Anteil im Test als Bruch (`0.5` heißt 50 %).\n\n' +
        'Der Test braucht `2 * perVariant` Besucher. Rechne aus, nach wie vielen ganzen Tagen das erreicht ist, und runde dann auf ganze Wochen auf, mindestens eine. ' +
        'Gib die Zahl der Tage zurück: `testDays(1000, 200, 1)` ist `14` (erst `10` Tage, dann aufgerundet). Kommen gar keine Besucher in den Test, gib `Infinity` zurück. ' +
        'Der Code endet mit `return { testDays };`.',
      starter: lines('function testDays(perVariant, visitsPerDay, share) {', '  // Tage bis zur Stichprobe, dann auf ganze Wochen', '  return 0;', '}', '', 'return { testDays };'),
      hints: [
        'Erst die Besucher pro Tag im Test: `visitsPerDay * share`. Ist das nicht größer als `0`, ist die Antwort `Infinity`.',
        '`Math.ceil(2 * perVariant / proTag)` ergibt die Tage. Für ganze Wochen teilst du durch `7`, rundest mit `Math.ceil` auf und nimmst wieder mal `7`.',
        'Achte auf „mindestens eine Woche“: `Math.max(1, wochen) * 7`.',
      ],
      solution: lines(
        'function testDays(perVariant, visitsPerDay, share) {',
        '  const perDay = visitsPerDay * share;',
        '  if (!(perDay > 0)) return Infinity;',
        '  const days = Math.ceil((perVariant * 2) / perDay);',
        '  return Math.max(1, Math.ceil(days / 7)) * 7;',
        '}',
        '',
        'return { testDays };',
      ),
    },
    {
      id: 'A-005-code-02',
      title: 'Zwei Quellen abgleichen',
      prompt:
        'Schreib `compareSources(reference, other)`. `reference` ist die Zahl der Bezugsquelle (etwa Bestellungen im Shop), `other` die einer anderen Quelle (etwa GA4).\n\n' +
        'Gib `{ percent, verdict }` zurück: `percent` ist die Abweichung von `other` gegenüber `reference` in Prozent, `verdict` ist `"normal"`, wenn sie höchstens 5 % beträgt (in beide Richtungen), sonst `"check"`. ' +
        '`compareSources(1000, 970)` ergibt `{ percent: -3, verdict: "normal" }`. Zählt die Bezugsquelle `0`: Sind beide `0`, ist es `{ percent: 0, verdict: "normal" }`, sonst `{ percent: null, verdict: "check" }`. ' +
        'Der Code endet mit `return { compareSources };`.',
      starter: lines('function compareSources(reference, other) {', '  return { percent: 0, verdict: "normal" };', '}', '', 'return { compareSources };'),
      hints: [
        'Die Abweichung ist `(other - reference) / reference * 100`. Ein negativer Wert heißt: Die andere Quelle zählt weniger.',
        'Für das Urteil zählt der Betrag: `Math.abs(percent) <= 5`. Genau 5 % sind noch normal.',
        'Prüf `reference <= 0` zuerst, sonst teilst du durch `0`.',
      ],
      solution: lines(
        'const TOLERANCE = 5;',
        '',
        'function compareSources(reference, other) {',
        '  if (reference <= 0) {',
        '    return other === reference ? { percent: 0, verdict: "normal" } : { percent: null, verdict: "check" };',
        '  }',
        '  const percent = ((other - reference) / reference) * 100;',
        '  return { percent, verdict: Math.abs(percent) <= TOLERANCE ? "normal" : "check" };',
        '}',
        '',
        'return { compareSources };',
      ),
    },
    {
      id: 'A-005-code-03',
      title: 'Hypothese auf Pflichtteile prüfen',
      prompt:
        'Schreib `checkHypothesis(h)`. `h` hat die Felder `because` (Weil …), `believe` (glauben wir, dass …) und `measure` (messbar an …).\n\n' +
        'Gib eine Liste von Hinweisen zurück, in dieser Reihenfolge: `"missing-because"`, wenn `because` kein Wort mit mindestens drei Zeichen enthält; `"missing-believe"`, wenn das für `believe` gilt; `"missing-measure"`, wenn es für `measure` gilt; ' +
        '`"two-changes"`, wenn `believe` eines der Wörter `und`, `sowie`, `außerdem`, `zusätzlich` oder `gleichzeitig` als eigenes Wort enthält (Groß- und Kleinschreibung egal). ' +
        'Wörter trennst du an allem, was kein Buchstabe und keine Ziffer ist; „Kunden“ enthält also kein eigenes „und“. Ist alles da, ist die Liste leer. Der Code endet mit `return { checkHypothesis };`.',
      starter: lines('function checkHypothesis(h) {', '  const issues = [];', '  return issues;', '}', '', 'return { checkHypothesis };'),
      hints: [
        'Eine Hilfsfunktion für Wörter: `text.toLowerCase().split(/[^\\p{L}\\p{N}]+/u).filter((w) => w.length > 0)`. Das `u` am Ende sorgt dafür, dass Umlaute als Buchstaben zählen.',
        'Inhalt hat ein Feld, wenn `words(text).some((w) => w.length >= 3)` gilt.',
        'Für zwei Änderungen: `words(h.believe).some((w) => JOINING.includes(w))` mit einer Liste `JOINING` der fünf Wörter.',
      ],
      solution: lines(
        'const JOINING = ["und", "sowie", "außerdem", "zusätzlich", "gleichzeitig"];',
        '',
        'function words(text) {',
        '  return text.toLowerCase().split(/[^\\p{L}\\p{N}]+/u).filter((w) => w.length > 0);',
        '}',
        '',
        'function hasContent(text) {',
        '  return words(text).some((w) => w.length >= 3);',
        '}',
        '',
        'function checkHypothesis(h) {',
        '  const issues = [];',
        '  if (!hasContent(h.because)) issues.push("missing-because");',
        '  if (!hasContent(h.believe)) issues.push("missing-believe");',
        '  if (!hasContent(h.measure)) issues.push("missing-measure");',
        '  if (words(h.believe).some((w) => JOINING.includes(w))) issues.push("two-changes");',
        '  return issues;',
        '}',
        '',
        'return { checkHypothesis };',
      ),
    },
  ],
};
