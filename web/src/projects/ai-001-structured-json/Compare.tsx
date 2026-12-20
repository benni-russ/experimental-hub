import { STRATEGIES, evaluate, type RunOptions, type Strategy } from '../../ai/structuredOutput';

/** Alle drei Strategien mit den aktuellen Schaltern, die gewählte hervorgehoben. */
export function Compare({ strategy, options }: { strategy: Strategy; options: RunOptions }) {
  return (
    <div className="table-scroll so-table so-compare" tabIndex={0} role="region" aria-label="Strategien im Vergleich">
      <table>
        <thead>
          <tr>
            <th scope="col">Strategie</th>
            <th scope="col">Auf Anhieb gültig</th>
            <th scope="col">Am Ende gültig</th>
            <th scope="col">Richtig</th>
            <th scope="col">Aufrufe</th>
          </tr>
        </thead>
        <tbody>
          {STRATEGIES.map((s) => {
            const e = evaluate(s.id, options);
            const current = s.id === strategy;
            return (
              <tr key={s.id} className={current ? 'is-current' : undefined}>
                <th scope="row">
                  {s.label}
                  {current ? <span className="visually-hidden"> (gewählt)</span> : null}
                </th>
                <td className="so-num">
                  {e.firstTry} von {e.total}
                </td>
                <td className="so-num">
                  {e.valid} von {e.total}
                </td>
                <td className="so-num">
                  {e.correct} von {e.total}
                </td>
                <td className="so-num">{e.calls}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
