import { Link } from 'react-router';
import { CodeBlock } from '../../design/components/CodeBlock';
import { Icon } from '../../design/components/Icon';
import { InsightBox } from '../../design/components/InsightBox';
import { CASES, SUGGESTION_CODE, VERDICT_WORD, schemaVerdict, suggestionVerdict, type Verdict } from './suggestion';
import './copilot.css';

/** Zeichen und Wort; „gültig“ ist hier nicht von sich aus gut, darum zählt erst der Vergleich. */
function VerdictTag({ verdict }: { verdict: Verdict }) {
  return (
    <span className={`tag cp-verdict cp-${verdict.kind}`}>
      <Icon name={verdict.kind === 'valid' ? 'check' : 'cross'} size={14} /> {VERDICT_WORD[verdict.kind]}
      {verdict.kind === 'throws' ? ` (${verdict.reason})` : null}
    </span>
  );
}

// Was ein Mensch über den Vorschlag wissen muss, um die Lücken zu sehen. Jede Zeile nennt die Stelle im Code.
export const GAPS = [
  { code: "typeof ticket.category === 'string'", text: 'lässt jeden Text durch, auch „voucher“. Erlaubt sind nur vier Werte.' },
  { code: 'ticket.urgent !== undefined', text: 'lässt jeden Wert durch, auch den Text „ja“. Verlangt ist true oder false.' },
  { code: 'ticket.orderId.length === 6', text: 'zählt nur Zeichen, „abcdef“ besteht. Fehlt das Feld, ist es undefined, und .length wirft einen TypeError.' },
  { code: "typeof ticket === 'object'", text: 'ist auch für null wahr. Der nächste Zugriff auf ticket.category wirft dann.' },
  { code: '(fehlt)', text: 'Nichts prüft auf fremde Felder. Ein zusätzliches note geht unbemerkt durch.' },
];

export const CHECKLIST = [
  { title: 'Die Vorgabe', text: 'Welche Felder, Typen und Werte erlaubt sind. Ohne Schema kannst du nicht sagen, was dem Vorschlag fehlt.' },
  { title: 'Die Randfälle', text: 'Welche kaputten Eingaben in deinen Daten wirklich vorkommen. Sie stehen in keinem Vorschlag, du kennst sie aus der Praxis.' },
  { title: 'Die Sprache', text: 'Was typeof, undefined, null und Wahrheitswerte in JavaScript bedeuten. Daran hängen die meisten Lücken oben.' },
  { title: 'Das Verhalten bei Fehlern', text: 'Ob die Prüfung false zurückgibt oder abstürzt. Fremde Daten dürfen die Verarbeitung nicht abbrechen.' },
  { title: 'Die Tests', text: 'Ob ein grüner Test etwas Bemerkenswertes prüft oder nur das Beispiel wiederholt, das ohnehin läuft.' },
];

export default function Explanation() {
  const rows = CASES.map((c) => ({ ...c, suggestion: suggestionVerdict(c.value), schema: schemaVerdict(c.value) }));
  const agree = rows.filter((r) => r.suggestion.kind === r.schema.kind).length;

  return (
    <div className="cp-explain">
      <h3>Der Vorschlag</h3>
      <p>
        Die Frage an den Assistenten war: „Schreib mir eine Funktion, die prüft, ob ein Ticket gültig ist.“ Dazu ein Beispiel mit vier Feldern. Zurück kommt ein kurzer,
        lesbarer Vorschlag, der für das Beispiel stimmt. Er ist hier erfunden, aber typisch: Jede Zeile wirkt vernünftig.
      </p>
      <CodeBlock code={SUGGESTION_CODE} label="Vorgeschlagene Prüffunktion" />

      <h3>Vorschlag gegen Schema</h3>
      <p>
        Dieselben Eingaben gehen durch den Vorschlag und durch die Schemaprüfung aus <Link to="/projekt/AI-001">Prompt → Structured JSON (AI-001)</Link>. Beide laufen
        hier wirklich, die Tabelle rechnet beim Anzeigen.
      </p>
      <div
        className="table-scroll cp-wrap"
        tabIndex={0}
        role="region"
        aria-label="Tabelle: Eingaben, Urteil des Vorschlags und Urteil der Schemaprüfung, seitlich verschiebbar"
      >
        <table className="cp-table">
          <caption>Was der Vorschlag und die Schemaprüfung zu denselben Eingaben sagen</caption>
          <thead>
            <tr>
              <th scope="col">Eingabe</th>
              <th scope="col">Vorschlag</th>
              <th scope="col">Schemaprüfung</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} data-row="case" data-agree={r.suggestion.kind === r.schema.kind ? 'yes' : 'no'}>
                <th scope="row">{r.label}</th>
                <td>
                  <VerdictTag verdict={r.suggestion} />
                </td>
                <td>
                  <VerdictTag verdict={r.schema} />
                  {r.schema.kind === 'invalid' && r.schema.reason ? <code className="cp-reason">{r.schema.reason}</code> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <InsightBox title="Ein Beispiel ist kein Test">
        <p>
          Nur {agree === 1 ? 'eine' : agree} von {rows.length} Eingaben bewertet der Vorschlag wie das Schema: das gültige Ticket aus dem Beispiel. Alle anderen lässt er
          durch oder stürzt ab.
        </p>
      </InsightBox>

      <h3>Wo die Lücken stecken</h3>
      <ul className="cp-gaps">
        {GAPS.map((g) => (
          <li key={g.code}>
            <code>{g.code}</code> {g.text}
          </li>
        ))}
      </ul>
      <p>
        Keine dieser Lücken ist ein Tippfehler. Sie entstehen, weil der Vorschlag nur das Beispiel kennt und nicht die Regeln dahinter. Wie eine vollständige Prüfung
        aussieht, schreibst du in Aufgabe 2 von AI-001 selbst.
      </p>

      <h3>Was du selbst verstehen musst</h3>
      <ul className="cp-checklist">
        {CHECKLIST.map((c) => (
          <li key={c.title}>
            <strong>{c.title}:</strong> {c.text}
          </li>
        ))}
      </ul>

      <h3>So arbeitest du damit</h3>
      <p>
        Gib dem Assistenten die Vorgabe mit, nicht nur ein Beispiel: das Schema und die Randfälle, die du kennst. Lass zuerst die Tests schreiben und lies, ob sie die
        kaputten Fälle enthalten. Frag gezielt: Welche Eingabe lässt diese Prüfung durch, obwohl sie falsch ist? Und lies jede Zeile, bevor sie in dein Projekt geht.
        Wie Tests aussehen, die wirklich etwas bemerken, zeigt <Link to="/projekt/B-006">First Testing Playground (B-006)</Link>.
      </p>
    </div>
  );
}
