import { Link } from 'react-router';
import { MAX_ATTEMPTS, MESSAGES, OUTPUT_LIMIT, evaluate, runMessage } from '../../ai/structuredOutput';
import { CodeBlock } from '../../design/components/CodeBlock';
import { SCHEMA_TEXT } from './insights';
import './structuredJson.css';

const JSON_SCHEMA_GUIDE = 'https://json-schema.org/understanding-json-schema';
const MDN_PARSE = 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse';

const OFF = { repair: false, retry: false };
const free = evaluate('free', { repair: true, retry: true });
const format = evaluate('format', OFF);
const formatRetry = evaluate('format', { repair: false, retry: true });
const formatBoth = evaluate('format', { repair: true, retry: true });
const schema = evaluate('schema', OFF);
const voucher = runMessage(MESSAGES.find((m) => m.id === 10)!, 'format', { repair: false, retry: true });

export default function UnderTheHood() {
  return (
    <div className="so-hood">
      <h3>Warum Freitext nicht reicht</h3>
      <p>
        Ein Sprachmodell schreibt Text, Stück für Stück, und wählt dabei jedes Mal das Passende. Ohne Vorgabe ist „Kategorie: Lieferung“ genauso passend wie{' '}
        <code>"category": "shipping"</code>. Für einen Menschen ist das dasselbe, für ein Programm nicht. In der Demo besteht deshalb bei Freitext keine der{' '}
        {free.total} Antworten das Schema ({free.valid} von {free.total}), auch mit Reparatur und Nachfrage nicht.
      </p>

      <h3>Drei Stufen der Vorgabe</h3>
      <p>
        <strong>Format im Prompt:</strong> Die Anweisung beschreibt Felder und erlaubte Werte in Worten. Das Modell hält sich meistens daran, aber nicht sicher: In der
        Demo sind so {format.firstTry} von {format.total} Antworten auf Anhieb gültig. Typisch sind ein Codeblock um das Objekt, ein freundlicher Satz davor, ein Komma
        zu viel, ein Text statt eines Wahrheitswerts oder ein Feld, das fehlt oder dazukommt.
      </p>
      <p>
        <strong>Schema als Teil der Anfrage:</strong> Viele Schnittstellen nehmen ein JSON Schema als eigenen Parameter an, oft als Beschreibung eines Werkzeugs, das
        das Modell mit passenden Argumenten aufrufen soll. Das ist genauer als eine Beschreibung in Worten. Wie streng es eingehalten wird, legt der Anbieter fest.
      </p>
      <p>
        <strong>Erzwungenes Schema:</strong> Beim Erzeugen lässt das System nur Zeichen zu, die zum Schema passen. Man spricht von eingeschränkter Dekodierung
        (constrained decoding); Anbieter nennen es oft strukturierte Ausgabe. Die Form ist dann gesichert, und so sind in der Demo alle {schema.valid} Antworten gültig.
        Prüfen musst du trotzdem: Eine Antwort kann am Längenlimit abbrechen, das Modell kann ablehnen, und welche Teile von JSON Schema durchgesetzt werden, steht in
        der Dokumentation des Anbieters. Verlass dich nicht darauf, dass es alle sind.
      </p>

      <h3>Das Schema der Demo</h3>
      <p>
        <code>type</code> legt den Typ fest, <code>enum</code> die erlaubten Werte, <code>pattern</code> ein Muster für Texte, <code>required</code> die Pflichtfelder.
        Mit <code>additionalProperties: false</code> ist jedes weitere Feld ein Fehler. <code>orderId</code> darf Text oder <code>null</code> sein: Wo eine Nachricht
        keine Nummer nennt, soll das Modell das sagen und nicht eine erfinden.
      </p>
      <CodeBlock code={SCHEMA_TEXT} label="Schema" />

      <h3>Prüfen in Schichten</h3>
      <p>
        Zuerst <code>JSON.parse</code>: Ist der ganze Text JSON? Wenn nicht, gibt es nichts weiter zu prüfen. Dann das Schema: Stimmen Felder, Typen und Werte? Jede
        Meldung nennt den Pfad, etwa <code>/urgent</code>, damit klar ist, welches Feld gemeint ist. Zuletzt der Inhalt: Passt die Einordnung zu dem, was ein Mensch für
        diese Anfrage erwartet? Diese letzte Schicht kann kein Schema übernehmen. In echten Projekten prüft meist eine Bibliothek das Schema; die Reihenfolge bleibt
        dieselbe, wie bei jeder Antwort einer API in <Link to="/projekt/B-001">JSON API Explorer (B-001)</Link>.
      </p>

      <h3>Reparieren oder nachfragen</h3>
      <p>
        Eine lokale Reparatur kostet keinen Aufruf, darf aber nur Syntax richten: Codeblock auspacken, Text drumherum abschneiden, ein Komma vor der schließenden Klammer
        streichen. Ein fehlendes Feld füllen, einen Typ raten oder ein abgebrochenes Objekt zuklammern hieße, Inhalt zu erfinden. Für alles andere fragst du nach und
        schickst die Fehlermeldung mit, mit einer Obergrenze: in der Demo höchstens {MAX_ATTEMPTS} Aufrufe je Anfrage. Jeder Aufruf kostet Zeit und Geld. Mit Format im
        Prompt und Nachfrage braucht die Demo {formatRetry.calls} Aufrufe für {formatRetry.valid} gültige Antworten, mit Reparatur davor nur {formatBoth.calls}.
      </p>

      <h3>Fehler sind nicht unabhängig</h3>
      <p>
        Die Rechnung aus der Schätzfrage, ungültig hoch Zahl der Versuche, stimmt nur, wenn jeder Versuch neu würfelt. Oft liegt der Grund aber in der Anfrage selbst.
        Beim Geschenkgutschein passt keine der erlaubten Kategorien, und das Modell nennt in beiden Versuchen einen Wert, den das Schema nicht erlaubt:{' '}
        {voucher.attempts.length} Aufrufe, am Ende {voucher.valid ? 'gültig' : 'ungültig'}. Hier hilft kein weiterer Versuch, sondern eine Änderung am Schema, etwa eine
        Kategorie für Sonstiges, oder die Übergabe an einen Menschen.
      </p>

      <h3>Mit einer Testmenge messen</h3>
      <p>
        Ob eine Anweisung besser ist als eine andere, zeigt erst eine feste Menge von Anfragen, deren richtige Einordnung vorher feststeht. Mit erzwungenem Schema sind in
        der Demo {schema.valid} Antworten gültig, aber nur {schema.correct} richtig. Ändert sich die Anweisung oder das Modell, läuft dieselbe Testmenge noch einmal,
        so wie Tests nach jeder Codeänderung in <Link to="/projekt/B-006">First Testing Playground (B-006)</Link>.
      </p>

      <h3>Was hier vereinfacht ist</h3>
      <p>
        Das Modell der Demo ist nachgebaut und deterministisch: Dieselbe Einstellung liefert immer dieselben Antworten. Echte Modelle können bei gleicher Anfrage
        verschieden antworten. Welche Fehler wie oft vorkommen, ist erfunden; die Prüfung dahinter nicht. Das Längenlimit zählt hier {OUTPUT_LIMIT} Zeichen, echte Modelle
        zählen in Tokens, also Wortstücken.
      </p>

      <h3>Wenn KI den Prüfcode schreibt</h3>
      <p>
        Einen Prüfer wie den aus Aufgabe 2 schlägt dir ein Coding-Assistent in Sekunden vor. Ob er wirklich alles prüft, was das Schema verlangt, musst du trotzdem
        selbst sehen. Darum geht es in <Link to="/projekt/AI-001.1">KI als Coding-Co-Pilot (AI-001.1)</Link>.
      </p>

      <h3>Zum Weiterlesen</h3>
      <ul className="so-list">
        <li>
          <a href={JSON_SCHEMA_GUIDE} target="_blank" rel="noreferrer">
            Understanding JSON Schema
          </a>{' '}
          (json-schema.org, englisch): alle Schlüsselwörter mit Beispielen
        </li>
        <li>
          <a href={MDN_PARSE} target="_blank" rel="noreferrer">
            JSON.parse()
          </a>{' '}
          (MDN, englisch): was als JSON gilt und wann ein SyntaxError kommt
        </li>
      </ul>
    </div>
  );
}
