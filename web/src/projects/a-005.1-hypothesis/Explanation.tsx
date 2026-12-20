import { useId, useState } from 'react';
import { Link } from 'react-router';
import { Icon } from '../../design/components/Icon';
import './hypothesis.css';

// Der Aufbau in drei Teilen und eine Übung mit fünf Beispielen, alle an derselben Idee (größere Bilder auf P01).

export const PARTS = [
  { word: 'Weil …', role: 'Grund', example: 'viele auf der Produktseite P01 die kleinen Bilder vergrößern und dann abspringen,' },
  { word: '… glauben wir, dass …', role: 'eine Änderung und ihre Wirkung', example: 'größere Produktbilder auf P01 mehr Besucher zum Kauf bringen,' },
  { word: '… messbar an …', role: 'Kennzahl', example: 'der Kaufrate der Besuche auf P01.' },
];

export const LEVELS = [
  { level: 'Seite', change: 'größere Bilder auf P01', metric: 'Kaufrate der Besuche auf P01' },
  { level: 'Schritt', change: 'kürzeres Formular an der Kasse', metric: 'Anteil, der die Kasse abschließt' },
  { level: 'ganzer Shop', change: 'neue Navigation im Kopf jeder Seite', metric: 'Kaufrate aller Besuche' },
];

export type Rating = 'good' | 'vague' | 'two-changes' | 'no-metric' | 'wrong-level';

export const RATINGS: { value: Rating; label: string }[] = [
  { value: 'good', label: 'Gut' },
  { value: 'vague', label: 'Zu vage' },
  { value: 'two-changes', label: 'Zwei Änderungen zugleich' },
  { value: 'no-metric', label: 'Keine Messgröße' },
  { value: 'wrong-level', label: 'Falsche Ebene' },
];

export const EXAMPLES: { id: string; text: string; answer: Rating; why: string }[] = [
  {
    id: 'level',
    text: 'Weil viele die kleinen Bilder auf P01 vergrößern, glauben wir, dass größere Bilder auf P01 mehr Käufe bringen, messbar an der Kaufrate aller Besuche im Shop.',
    answer: 'wrong-level',
    why: 'Die Änderung betrifft nur P01, die Kennzahl den ganzen Shop. Die vielen Besuche, die P01 nie sehen, verdünnen den Effekt, bis kein Test ihn mehr findet.',
  },
  {
    id: 'good',
    text: 'Weil viele die kleinen Bilder auf P01 vergrößern und dann abspringen, glauben wir, dass größere Bilder auf P01 mehr Besucher zum Kauf bringen, messbar an der Kaufrate der Besuche auf P01.',
    answer: 'good',
    why: 'Grund, eine Änderung mit Richtung und eine Kennzahl auf derselben Ebene wie die Änderung. Ein Ergebnis kann ihr widersprechen.',
  },
  {
    id: 'two',
    text: 'Weil P01 wenig verkauft, glauben wir, dass größere Bilder und ein günstigerer Preis auf P01 mehr Käufe bringen, messbar an der Kaufrate der Besuche auf P01.',
    answer: 'two-changes',
    why: 'Bilder und Preis ändern sich zugleich. Steigt die Kaufrate, weiß niemand, welche Änderung es war; vielleicht hat der Preis gewirkt und die Bilder haben geschadet.',
  },
  {
    id: 'vague',
    text: 'Bessere Bilder helfen dem Shop.',
    answer: 'vague',
    why: 'Kein Grund, keine Seite, keine Richtung, keine Kennzahl. Jedes Ergebnis passt dazu, also kann kein Test sie widerlegen.',
  },
  {
    id: 'metric',
    text: 'Weil viele die kleinen Bilder auf P01 vergrößern, glauben wir, dass größere Bilder auf P01 besser ankommen.',
    answer: 'no-metric',
    why: '„Besser ankommen“ ist keine Zahl. Erst eine Kennzahl wie die Kaufrate auf P01 sagt, woran der Test Erfolg oder Misserfolg abliest.',
  },
];

const labelOf = (r: Rating) => RATINGS.find((x) => x.value === r)!.label;

function Exercise() {
  const [answers, setAnswers] = useState<Partial<Record<string, Rating>>>({});
  const name = useId();
  const done = EXAMPLES.filter((e) => answers[e.id] !== undefined).length;
  const right = EXAMPLES.filter((e) => answers[e.id] === e.answer).length;
  return (
    <div className="hy-exercise">
      <ol className="hy-examples">
        {EXAMPLES.map((e, i) => {
          const chosen = answers[e.id];
          return (
            <li key={e.id} className="hy-example" data-row="example">
              <fieldset>
                <legend>
                  <span className="hy-number">Beispiel {i + 1}</span> {e.text}
                </legend>
                <div className="hy-options">
                  {RATINGS.map((r) => (
                    <label key={r.value} className="hy-option">
                      <input
                        type="radio"
                        name={`${name}-${e.id}`}
                        value={r.value}
                        checked={chosen === r.value}
                        onChange={() => setAnswers((a) => ({ ...a, [e.id]: r.value }))}
                      />
                      <span>{r.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <p className="hy-feedback" aria-live="polite">
                {chosen === undefined ? null : chosen === e.answer ? (
                  <span className="hy-right">
                    <Icon name="check" /> <strong>Richtig: {labelOf(e.answer)}.</strong> {e.why}
                  </span>
                ) : (
                  <span className="hy-wrong">
                    <Icon name="cross" /> <strong>Nicht ganz, hier passt {labelOf(e.answer)}.</strong> {e.why}
                  </span>
                )}
              </p>
            </li>
          );
        })}
      </ol>
      <p className="hy-score">
        {done} von {EXAMPLES.length} bewertet, {right} richtig.
      </p>
    </div>
  );
}

export default function Explanation() {
  return (
    <div className="hy-explanation">
      <h3>Drei Teile</h3>
      <p>Eine Hypothese für einen Test braucht einen Grund, genau eine Änderung mit ihrer Wirkung und eine Kennzahl. Am Beispiel aus A-005:</p>
      <dl className="hy-parts">
        {PARTS.map((p) => (
          <div key={p.word} className="hy-part">
            <dt>
              <strong>{p.word}</strong> <span className="hy-role">{p.role}</span>
            </dt>
            <dd>{p.example}</dd>
          </div>
        ))}
      </dl>

      <h3>Eine Hypothese, eine Änderung</h3>
      <p>
        Jeder Test prüft genau eine Änderung. Wer zwei Dinge zugleich ändert, erfährt nur, dass sich etwas getan hat, nicht was. Gibt es mehrere Ideen, werden es
        mehrere Tests, nacheinander oder sauber getrennt.
      </p>

      <h3>Ebene und Kennzahl</h3>
      <p>Die Kennzahl gehört auf dieselbe Ebene wie die Änderung. Sonst verdünnen Besuche, die die Änderung nie sehen, den Effekt.</p>
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Ebenen mit passender Kennzahl">
        <table className="hy-table">
          <caption>Welche Kennzahl zu welcher Ebene passt</caption>
          <thead>
            <tr>
              <th scope="col">Ebene</th>
              <th scope="col">Beispiel für eine Änderung</th>
              <th scope="col">Passende Kennzahl</th>
            </tr>
          </thead>
          <tbody>
            {LEVELS.map((l) => (
              <tr key={l.level} data-row="level">
                <th scope="row">{l.level}</th>
                <td>{l.change}</td>
                <td>{l.metric}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Haupt- und Schutzkennzahl</h3>
      <p>
        Die <strong>Hauptkennzahl</strong> entscheidet, ob die Änderung wirkt. Die <strong>Schutzkennzahl</strong> darf dabei nicht leiden: Größere Bilder sollen mehr
        Käufe bringen, aber nicht mehr Retouren oder eine langsamere Seite. Beide stehen vor dem Start fest.
      </p>

      <h3>Übung: fünf Hypothesen</h3>
      <p>Bewerte jedes Beispiel. Die Rückmeldung erscheint direkt darunter.</p>
      <Exercise />

      <h3>Und D-003.1?</h3>
      <p>
        <Link to="/projekt/D-003.1">UX-Beobachtung als Hypothese (D-003.1)</Link> beginnt früher: Dort wird aus einer Beobachtung im Usability-Test überhaupt erst
        eine Vermutung, mit Zielgruppe und Schutzkennzahl im Satz. Hier geht es um die knappe Form für den Testplan in{' '}
        <Link to="/projekt/A-005">A-005</Link> und um die typischen Fehler, die einen Test unbrauchbar machen.
      </p>
    </div>
  );
}
