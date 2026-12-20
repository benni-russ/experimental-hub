import type { ContentMeta } from '@hub/shared';

// Die Texte hier nennen keine Zahlen; content.test.ts prüft das.
// Karten und Reflexion zeigen reinen Text: keine Backticks.
// Kein Werkzeug- oder Anbietername: Der Vorschlag in der Erklärung ist erfunden.

export const meta: ContentMeta = {
  id: 'AI-001.1',
  slug: 'copilot',
  title: 'KI als Coding-Co-Pilot',
  track: 'ai',
  kind: 'unit',
  question: 'Wenn eine KI beim Programmieren hilft: Was muss ich trotzdem selbst verstehen?',
  buildsOn: [],
  leadsTo: [],
  attachedTo: 'AI-001',
  intro: {
    text:
      'Ein Coding-Assistent schreibt dir in Sekunden eine Funktion, die prüft, ob die Antwort eines Modells ein gültiges Ticket ist. Der Code sieht ordentlich aus und läuft für dein Beispiel. ' +
      'Hier legst du ihn neben die Schemaprüfung aus dem Projekt und siehst, wo er durchlässt, was nicht durch darf. Danach geht es darum, was du selbst verstehen musst, damit dir so etwas auffällt.',
  },
  quiz: [],
  reflection: [
    {
      id: 'AI-001.1-refl-01',
      prompt:
        'Denk an Code, den du zuletzt mit KI-Hilfe geschrieben oder übernommen hast. Woran hättest du gemerkt, wenn er in einem Sonderfall falsch gewesen wäre?',
    },
    {
      id: 'AI-001.1-refl-02',
      prompt:
        'Welche Fälle würdest du einem Assistenten als Tests vorgeben, bevor du ihn eine Prüffunktion für deine eigenen Daten schreiben lässt, und warum gerade diese?',
    },
  ],
  cards: [
    {
      id: 'AI-001.1-card-01',
      front: 'Wobei hilft ein Coding-Assistent zuverlässig, wobei nicht?',
      back: 'Er liefert schnell ein Gerüst, erklärt Fehlermeldungen und kennt die Schreibweise vieler Funktionen. Ob der Code alles abdeckt, was deine Daten verlangen, weiß er nicht; das kannst nur du anhand der Vorgaben prüfen.',
    },
    {
      id: 'AI-001.1-card-02',
      front: 'Warum reicht es nicht, dass vorgeschlagener Code für dein Beispiel läuft?',
      back: 'Ein Beispiel zeigt nur den einen Fall, der klappt. Fehler stecken in den anderen: falscher Typ, fehlendes Feld, unerlaubter Wert, null statt Objekt. Erst Tests mit genau diesen Fällen zeigen, ob die Prüfung trägt.',
    },
    {
      id: 'AI-001.1-card-03',
      front: 'Welche JavaScript-Eigenheiten stecken oft in kurzen Prüffunktionen?',
      back: 'typeof null ergibt object, ein Array ist auch ein Objekt, und ein Vergleich mit undefined lässt jeden anderen Wert durch, auch einen Text. Wer das nicht weiß, liest über solche Lücken hinweg.',
    },
    {
      id: 'AI-001.1-card-04',
      front: 'Prüfung gibt false zurück oder wirft einen Fehler: Was ist der Unterschied?',
      back: 'Mit false kann der aufrufende Code umgehen, etwa nachfragen. Ein unerwarteter TypeError bricht die ganze Verarbeitung ab. Eine Prüffunktion für fremde Daten sollte bei jeder Eingabe antworten und nicht abstürzen.',
    },
  ],
};
