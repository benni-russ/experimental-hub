import { useId, useMemo, useState } from 'react';
import { INSTRUCTIONS, MAX_ATTEMPTS, STRATEGIES, type RunOptions, type Strategy } from '../../ai/structuredOutput';
import { CodeBlock } from '../../design/components/CodeBlock';
import { Disclosure } from '../../design/components/Disclosure';
import { InsightBox } from '../../design/components/InsightBox';
import { SegmentedControl } from '../../design/components/SegmentedControl';
import { Switch } from '../../design/components/Switch';
import { Compare } from './Compare';
import { SCHEMA_TEXT, announcement, insightFor, runAll } from './insights';
import { Overview } from './Overview';
import { Trace } from './Trace';
import './structuredJson.css';

const STRATEGY_OPTIONS = STRATEGIES.map((s) => ({ value: s.id, label: s.label }));

// 20 Kundenanfragen, ein nachgebautes Modell, drei Arten zu fragen. Alles läuft lokal und ist
// deterministisch: dieselbe Einstellung liefert immer dieselben Antworten. Nichts wird gespeichert.
export default function Demo() {
  const strategyLabelId = useId();
  const [strategy, setStrategy] = useState<Strategy>('format');
  const [options, setOptions] = useState<RunOptions>({ repair: false, retry: false });
  const [selected, setSelected] = useState(2);
  // Live-Region bleibt im Baum und wird nur gefüllt; der Fokus bleibt, wo er ist.
  const [message, setMessage] = useState('');

  const runs = useMemo(() => runAll(strategy, options), [strategy, options]);
  const run = runs.find((r) => r.message.id === selected)!;

  const change = (nextStrategy: Strategy, nextOptions: RunOptions) => {
    setStrategy(nextStrategy);
    setOptions(nextOptions);
    setMessage(announcement(nextStrategy, nextOptions));
  };

  return (
    <div className="so-demo">
      <section className="so-section" aria-labelledby="so-h-prompt">
        <h3 id="so-h-prompt">Wie gefragt wird</h3>
        <p className="so-hint">
          Ein Shop lässt jede Kundenanfrage in vier Felder einordnen: Kategorie, Stimmung, Bestellnummer und ob es eilt. Das Modell ist nachgebaut; welche Fehler
          es wann macht, ist erfunden, die Prüfung dahinter nicht.
        </p>
        <div className="so-control">
          <span id={strategyLabelId} className="so-control-label">
            Strategie
          </span>
          <SegmentedControl
            label="Strategie"
            labelledBy={strategyLabelId}
            options={STRATEGY_OPTIONS}
            value={strategy}
            onChange={(s) => {
              if (s !== strategy) change(s, options);
            }}
          />
        </div>
        <blockquote className="so-instruction">{INSTRUCTIONS[strategy]}</blockquote>
        <Disclosure summary="Das Schema, gegen das jede Antwort geprüft wird">
          <p className="so-hint">
            {strategy === 'schema'
              ? 'Hier geht es als eigener Parameter mit, und die Antwort ist daran gebunden.'
              : 'Bei dieser Strategie sieht das Modell es nicht; geprüft wird trotzdem dagegen.'}
          </p>
          <CodeBlock code={SCHEMA_TEXT} label="Schema" />
        </Disclosure>
        <div className="so-switches">
          <Switch label="Lokal reparieren" checked={options.repair} onChange={(repair) => change(strategy, { ...options, repair })} />
          <Switch label="Mit Fehlermeldung nachfragen" checked={options.retry} onChange={(retry) => change(strategy, { ...options, retry })} />
        </div>
        <p className="so-hint">
          Reparieren richtet nur Syntax, ohne neuen Aufruf. Nachfragen schickt die Fehlermeldung zurück, höchstens {MAX_ATTEMPTS} Aufrufe je Anfrage.
        </p>
        <p className="visually-hidden so-live" aria-live="polite">
          {message}
        </p>
      </section>

      <section className="so-section" aria-labelledby="so-h-overview">
        <h3 id="so-h-overview">20 Anfragen</h3>
        <Overview runs={runs} selected={selected} onSelect={setSelected} headingId="so-h-overview" />
      </section>

      <section className="so-section" aria-labelledby="so-h-trace">
        <h3 id="so-h-trace">Anfrage {selected} Schritt für Schritt</h3>
        <Trace run={run} />
      </section>

      <section className="so-section" aria-labelledby="so-h-compare">
        <h3 id="so-h-compare">Im Vergleich</h3>
        <p className="so-hint">Alle drei Strategien mit den Schaltern von oben, gezählt über dieselben 20 Anfragen.</p>
        <Compare strategy={strategy} options={options} />
        <InsightBox title="Was die Zahlen zeigen">
          <p>{insightFor(strategy, options)}</p>
        </InsightBox>
      </section>
    </div>
  );
}
