import type { ReactNode } from 'react';
import { formatError } from '../../ai/jsonSchema';
import {
  CATEGORY_LABEL,
  FAULT_LABEL,
  REPAIR_LABEL,
  SENTIMENT_LABEL,
  TICKET_FIELDS,
  type Attempt,
  type MessageRun,
  type Ticket,
} from '../../ai/structuredOutput';
import { Icon } from '../../design/components/Icon';
import { OUTCOME_WORD, outcomeOf } from './insights';

/** Zeichen und Wort für eine bestandene oder gescheiterte Stufe. */
function Verdict({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <span className={`tag so-verdict ${ok ? 'so-ok' : 'so-fail'}`}>
      <Icon name={ok ? 'check' : 'cross'} size={14} /> {children}
    </span>
  );
}

const show = (field: keyof Ticket, value: Ticket[keyof Ticket] | undefined) => {
  if (field === 'category' && typeof value === 'string' && value in CATEGORY_LABEL) return `${value} (${CATEGORY_LABEL[value as Ticket['category']]})`;
  if (field === 'sentiment' && typeof value === 'string' && value in SENTIMENT_LABEL) return `${value} (${SENTIMENT_LABEL[value as Ticket['sentiment']]})`;
  return JSON.stringify(value);
};

function AttemptSteps({ attempt }: { attempt: Attempt }) {
  return (
    <ol className="so-steps">
      {attempt.feedback ? (
        <li className="so-step">
          <span className="so-step-name">Nachfrage</span>
          <pre className="so-raw">{attempt.feedback}</pre>
        </li>
      ) : null}
      <li className="so-step">
        <span className="so-step-name">Rohantwort</span>
        <pre className="so-raw">{attempt.raw}</pre>
        {attempt.fault === 'ok' ? null : <span className="so-note">Was hier schiefgeht: {FAULT_LABEL[attempt.fault]}</span>}
      </li>
      {attempt.repair ? (
        <li className="so-step">
          <span className="so-step-name">Lokale Reparatur</span>
          {attempt.repair.steps.length === 0 ? (
            <span className="so-note">nichts zu reparieren</span>
          ) : (
            <ul className="so-list">
              {attempt.repair.steps.map((s) => (
                <li key={s}>{REPAIR_LABEL[s]}</li>
              ))}
            </ul>
          )}
        </li>
      ) : null}
      <li className="so-step">
        <span className="so-step-name">JSON.parse</span>
        {attempt.parsed.ok ? (
          <Verdict ok>geparst</Verdict>
        ) : (
          <>
            <Verdict ok={false}>kein gültiges JSON</Verdict>
            <code className="so-error">{attempt.parsed.error}</code>
          </>
        )}
      </li>
      {attempt.parsed.ok ? (
        <li className="so-step">
          <span className="so-step-name">Schema</span>
          {attempt.errors.length === 0 ? (
            <Verdict ok>passt</Verdict>
          ) : (
            <>
              <Verdict ok={false}>
                {attempt.errors.length === 1 ? '1 Verstoß' : `${attempt.errors.length} Verstöße`}
              </Verdict>
              <ul className="so-list so-errors">
                {attempt.errors.map((e) => (
                  <li key={`${e.path}:${e.message}`}>
                    <code>{formatError(e)}</code>
                  </li>
                ))}
              </ul>
            </>
          )}
        </li>
      ) : null}
    </ol>
  );
}

/** Der Weg einer Anfrage: jeder Versuch mit allen Stufen, am Ende der Inhalt gegen die Erwartung. */
export function Trace({ run }: { run: MessageRun }) {
  const outcome = outcomeOf(run);
  return (
    <div className="so-trace">
      <blockquote className="so-message">{run.message.text}</blockquote>
      {run.attempts.map((a) => (
        <section key={a.number} className="so-attempt" aria-label={`Versuch ${a.number}`}>
          <h4>Versuch {a.number}</h4>
          <AttemptSteps attempt={a} />
        </section>
      ))}
      <section className="so-attempt" aria-label="Inhalt">
        <h4>Inhalt</h4>
        {run.value ? (
          <div className="table-scroll so-table" tabIndex={0} role="region" aria-label={`Anfrage ${run.message.id}: erwartet und geliefert`}>
            <table>
              <thead>
                <tr>
                  <th scope="col">Feld</th>
                  <th scope="col">Erwartet</th>
                  <th scope="col">Modell</th>
                  <th scope="col">Stimmt</th>
                </tr>
              </thead>
              <tbody>
                {TICKET_FIELDS.map((f) => {
                  const same = !run.wrongFields.includes(f);
                  return (
                    <tr key={f}>
                      <th scope="row">
                        <code>{f}</code>
                      </th>
                      <td className="so-num">{show(f, run.message.expected[f])}</td>
                      <td className="so-num">{show(f, run.value?.[f])}</td>
                      <td>
                        <Verdict ok={same}>{same ? 'ja' : 'nein'}</Verdict>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="so-note">Keine gültige Antwort, also nichts zu vergleichen.</p>
        )}
        <p className="so-result">
          Ergebnis: <strong>{OUTCOME_WORD[outcome]}</strong>
          {run.attempts.length > 1 ? `, nach ${run.attempts.length} Aufrufen` : ', nach 1 Aufruf'}
        </p>
      </section>
    </div>
  );
}
