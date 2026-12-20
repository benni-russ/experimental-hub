import { useDeferredValue, useId, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../design/components/Button';
import { Icon } from '../../design/components/Icon';
import { InsightBox } from '../../design/components/InsightBox';
import { Metric } from '../../design/components/Metric';
import { Slider } from '../../design/components/Slider';
import { Switch } from '../../design/components/Switch';
import { useCalmSentence } from '../../learning/useCalmSentence';
import { formatPValue } from '../a-003-srm/srm';
import { EXAMPLE_HYPOTHESIS, HYPOTHESIS_HINTS, checkHypothesis, type Hypothesis } from './hypothesis';
import {
  VERDICT_TEXT,
  VERDICT_WORD,
  formatCount,
  formatDeviation,
  formatEffect,
  formatPercent,
  formatRate,
  formatRuntime,
  intervalText,
  planAnnouncement,
  planStatus,
  simulationAnnouncement,
  simulationInsight,
  sourceNotes,
} from './insights';
import { EXAMPLE_PLAN, PLAN_GRID, planTest, type PlanInput } from './plan';
import { FAULTS, SEEDS, STAGES, simulateTest, type Comparison, type Fault, type SourceCounts } from './simulate';
import './ownTest.css';

// Ein Test von A bis Z in vier Schritten: Hypothese, Planung, Anbindung mit Fehlerquellen, Testlauf
// mit drei Quellen. Jeder Besuch startet mit dem Beispiel; nichts wird gespeichert.

const VISITS = PLAN_GRID.visitsPerDay;
const EFFECTS = PLAN_GRID.trueEffect;

export default function Demo() {
  const [hypothesis, setHypothesisState] = useState<Hypothesis>(EXAMPLE_HYPOTHESIS);
  const [touched, setTouched] = useState(false);
  const [input, setInput] = useState<PlanInput>(EXAMPLE_PLAN);
  const [faults, setFaults] = useState<Fault[]>([]);
  const [trueEffect, setTrueEffect] = useState(10);
  const [run, setRun] = useState(0);
  const [planMessage, setPlanMessage] = useState('');
  const [simMessage, setSimMessage] = useState('');

  const plan = planTest(input)!;
  const status = planStatus(input, plan);
  // Der Testlauf zählt bis zu über einer Million Besuche einzeln aus; beim Ziehen darf er nachlaufen.
  const simInput = useDeferredValue(input);
  const sim = useMemo(() => simulateTest(simInput, trueEffect, faults, SEEDS[run]!)!, [simInput, trueEffect, faults, run]);
  const insight = simulationInsight(sim, simInput.mdeRel);

  const issues = checkHypothesis(hypothesis);
  const hypothesisSentence = useCalmSentence(issues.length === 0 ? 'Alle drei Teile sind da.' : issues.map((i) => HYPOTHESIS_HINTS[i]).join(' '));

  const setHypothesis = (update: (h: Hypothesis) => Hypothesis) => {
    setTouched(true);
    setHypothesisState(update);
  };
  const announceSim = (next: { input?: PlanInput; effect?: number; faults?: Fault[]; run?: number }) => {
    const r = simulateTest(next.input ?? input, next.effect ?? trueEffect, next.faults ?? faults, SEEDS[next.run ?? run]!);
    if (r) setSimMessage(simulationAnnouncement(r, (next.input ?? input).mdeRel));
  };
  const changePlan = (patch: Partial<PlanInput>) => setInput((prev) => ({ ...prev, ...patch }));
  const commitPlan = (patch: Partial<PlanInput>) => {
    const next = { ...input, ...patch };
    setInput(next);
    setPlanMessage(planAnnouncement(next, planTest(next)!));
  };
  const toggleFault = (f: Fault, on: boolean) => {
    const next = on ? FAULTS.map((x) => x.id).filter((id) => id === f || faults.includes(id)) : faults.filter((x) => x !== f);
    setFaults(next);
    announceSim({ faults: next });
  };
  const nextRun = () => {
    const next = (run + 1) % SEEDS.length;
    setRun(next);
    announceSim({ run: next });
  };

  return (
    <div className="ot-demo">
      <section className="ot-section" aria-labelledby="ot-h-hypothesis">
        <h3 id="ot-h-hypothesis">
          <span className="ot-step">Schritt 1</span> Hypothese
        </h3>
        <p className="ot-hint">
          Eine Hypothese hat drei Teile: einen Grund, genau eine Änderung mit ihrer Wirkung und eine Kennzahl. Wie man sie baut, steht in{' '}
          <Link to="/projekt/A-005.1">Hypothesen bilden (A-005.1)</Link>.
        </p>
        <HypothesisField label="Weil …" value={hypothesis.because} onChange={(because) => setHypothesis((h) => ({ ...h, because }))} />
        <HypothesisField label="… glauben wir, dass …" value={hypothesis.believe} onChange={(believe) => setHypothesis((h) => ({ ...h, believe }))} />
        <HypothesisField label="… messbar an …" value={hypothesis.measure} onChange={(measure) => setHypothesis((h) => ({ ...h, measure }))} />
        <ul className="ot-issues">
          {issues.length === 0 ? (
            <li className="ot-ok">
              <Icon name="check" /> <span>Alle drei Teile sind da.</span>
            </li>
          ) : (
            issues.map((i) => (
              <li key={i} className="ot-warn">
                <Icon name="info" /> <span>{HYPOTHESIS_HINTS[i]}</span>
              </li>
            ))
          )}
        </ul>
        <p className="ot-hint">Die Prüfung ist schlicht: Sie erinnert an die Pflichtteile, ob die Idee gut ist, sagt sie nicht.</p>
        <p className="visually-hidden" aria-live="polite">
          {touched ? hypothesisSentence : ''}
        </p>
      </section>

      <section className="ot-section" aria-labelledby="ot-h-plan">
        <h3 id="ot-h-plan">
          <span className="ot-step">Schritt 2</span> Planen
        </h3>
        <p className="ot-hint">
          Wie viele Besucher der Test braucht, kommt aus <Link to="/projekt/A-001">MDE und Stichprobe (A-001)</Link>, hier mit 95 % Sicherheit und 80 % Power.
        </p>
        <div className="ot-sliders">
          <Slider
            label="Basisrate (Kaufrate heute)"
            value={input.baseRate}
            min={1}
            max={10}
            step={0.5}
            format={formatPercent}
            onChange={(baseRate) => changePlan({ baseRate })}
            onCommit={(baseRate) => commitPlan({ baseRate })}
          />
          <Slider
            label="Kleinster Effekt, relativ (MDE)"
            value={input.mdeRel}
            min={5}
            max={30}
            step={5}
            format={formatPercent}
            onChange={(mdeRel) => changePlan({ mdeRel })}
            onCommit={(mdeRel) => commitPlan({ mdeRel })}
          />
          <Slider
            label="Besuche pro Tag"
            value={VISITS.indexOf(input.visitsPerDay)}
            min={0}
            max={VISITS.length - 1}
            step={1}
            format={(i) => formatCount(VISITS[i]!)}
            onChange={(i) => changePlan({ visitsPerDay: VISITS[i]! })}
            onCommit={(i) => commitPlan({ visitsPerDay: VISITS[i]! })}
          />
          <Slider
            label="Anteil im Test"
            value={input.share}
            min={10}
            max={100}
            step={10}
            format={formatPercent}
            onChange={(share) => changePlan({ share })}
            onCommit={(share) => commitPlan({ share })}
          />
        </div>
        <div className="ot-metrics">
          <Metric label="Je Variante" value={formatCount(plan.perVariant)} hint="Besucher" />
          <Metric label="Zusammen" value={formatCount(plan.total)} hint="Besucher" />
          <Metric label="Laufzeit" value={`${formatCount(plan.weeks)} ${plan.weeks === 1 ? 'Woche' : 'Wochen'}`} hint={`${formatCount(plan.days)} Tage, ganze Wochen`} />
        </div>
        <p className={`ot-status ot-status-${status.kind}`}>
          <Icon name={status.kind === 'ok' ? 'check' : 'info'} />
          <span>
            <strong>{status.title}.</strong> {status.text}
          </span>
        </p>
        <p className="visually-hidden" aria-live="polite">
          {planMessage}
        </p>
      </section>

      <section className="ot-section" aria-labelledby="ot-h-setup">
        <h3 id="ot-h-setup">
          <span className="ot-step">Schritt 3</span> Aufsetzen
        </h3>
        <p className="ot-hint">
          Ob ein Testwerkzeug wie Dynamic Yield oder ein anderes: Die Stufen hier sind allgemein und beschreiben kein bestimmtes Produkt. An vier Stellen kann
          es klemmen. Schalte die Fehlerquellen ein und sieh im Schritt 4, welche Zahl sie verrät.
        </p>
        <ol className="ot-stages">
          {STAGES.map((stage) => (
            <li key={stage.id} className="ot-stage">
              <strong>{stage.label}</strong>
              <span className="ot-hint">{stage.detail}</span>
              {stage.faults.map((id) => {
                const fault = FAULTS.find((f) => f.id === id)!;
                return (
                  <div key={id} className="ot-fault">
                    <Switch label={fault.label} checked={faults.includes(id)} onChange={(on) => toggleFault(id, on)} />
                    <span className="ot-hint">{fault.description}</span>
                  </div>
                );
              })}
            </li>
          ))}
        </ol>
      </section>

      <section className="ot-section" aria-labelledby="ot-h-run">
        <h3 id="ot-h-run">
          <span className="ot-step">Schritt 4</span> Simulieren und auswerten
        </h3>
        <p className="ot-hint">
          Ein Testlauf über die geplante Laufzeit mit {formatCount(sim.plan.visitors)} Besuchen. Den wahren Effekt kennst nur du; der Test muss ihn finden.
        </p>
        <span className="tag ot-invented">Zahlen erfunden</span>
        <div className="ot-run-controls">
          <Slider
            label="Wahrer Effekt der größeren Bilder"
            value={trueEffect}
            min={EFFECTS[0]!}
            max={EFFECTS[EFFECTS.length - 1]!}
            step={5}
            format={formatEffect}
            onChange={setTrueEffect}
            onCommit={(effect) => announceSim({ effect })}
          />
          <div className="ot-run">
            <Button variant="secondary" onClick={nextRun}>
              <Icon name="retry" /> Nächster Lauf
            </Button>
            <span className="ot-hint">
              Lauf {run + 1} von {SEEDS.length}
            </span>
          </div>
        </div>

        <SourceTable shop={sim.shop} tool={sim.tool} ga4={sim.ga4} reconcile={sim.reconcile} />
        <ul className="ot-notes">
          {(['shop', 'tool', 'ga4'] as const).flatMap((s) =>
            sourceNotes(s, sim.faults).map((note) => (
              <li key={`${s}-${note}`}>
                <strong>{SOURCE_LABEL[s]}:</strong> {note}
              </li>
            )),
          )}
        </ul>

        <ol className="ot-reading">
          <li>
            <strong>Aufteilung prüfen</strong> (<Link to="/projekt/A-003">SRM-Check, A-003</Link>):{' '}
            <span className={sim.srm.mismatch ? 'ot-warn' : 'ot-ok'}>
              <Icon name={sim.srm.mismatch ? 'cross' : 'check'} /> {sim.srm.mismatch ? 'passt nicht' : 'passt'}
            </span>
            , p {formatPValue(sim.srm.pValue).startsWith('<') ? '' : '= '}
            {formatPValue(sim.srm.pValue)}
          </li>
          <li>
            <strong>Quellen abgleichen:</strong> Werkzeug und GA4 gegen den Shop, Faustregel bis 5 %.
          </li>
          <li>
            <strong>Intervall lesen:</strong> Kaufrate A {sim.interval ? formatRate(sim.interval.rateA / 100) : '–'}, B {sim.interval ? formatRate(sim.interval.rateB / 100) : '–'}.{' '}
            {intervalText(sim)}.
          </li>
        </ol>
        <p className={`ot-verdict ot-verdict-${sim.verdict}`}>
          <Icon name={VERDICT_TEXT[sim.verdict].icon} /> <strong>{VERDICT_TEXT[sim.verdict].title}</strong>
        </p>
        <InsightBox title={insight.title}>
          <p>{insight.text}</p>
        </InsightBox>
        <p className="visually-hidden" aria-live="polite">
          {simMessage}
        </p>
      </section>
    </div>
  );
}

const SOURCE_LABEL = { shop: 'Shop', tool: 'Testwerkzeug', ga4: 'GA4' } as const;

function HypothesisField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div className="field ot-field">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} className="input textarea" rows={2} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function Deviation({ c }: { c: Comparison }) {
  return (
    <span className={c.verdict === 'normal' ? 'ot-ok' : 'ot-warn'}>
      {formatDeviation(c)} <Icon name={c.verdict === 'normal' ? 'check' : 'info'} /> {VERDICT_WORD[c.verdict]}
    </span>
  );
}

function SourceTable({
  shop,
  tool,
  ga4,
  reconcile,
}: {
  shop: SourceCounts;
  tool: SourceCounts;
  ga4: SourceCounts;
  reconcile: Record<'tool' | 'ga4', { visitors: Comparison; orders: Comparison }>;
}) {
  const rows = [
    { id: 'shop' as const, c: shop },
    { id: 'tool' as const, c: tool },
    { id: 'ga4' as const, c: ga4 },
  ];
  return (
    <div className="table-scroll" tabIndex={0} role="region" aria-label="Zählung der drei Quellen">
      <table className="ot-table">
        <caption>Besucher und Bestellungen je Quelle, Abweichung gegenüber dem Shop</caption>
        <thead>
          <tr>
            <th scope="col">Quelle</th>
            <th scope="col">Besucher A</th>
            <th scope="col">Besucher B</th>
            <th scope="col">Bestellungen A</th>
            <th scope="col">Bestellungen B</th>
            <th scope="col">Abweichung Besucher</th>
            <th scope="col">Abweichung Bestellungen</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ id, c }) => (
            <tr key={id}>
              <th scope="row">{SOURCE_LABEL[id]}</th>
              <td className="ot-num">{formatCount(c.visitorsA)}</td>
              <td className="ot-num">{formatCount(c.visitorsB)}</td>
              <td className="ot-num">{formatCount(c.ordersA)}</td>
              <td className="ot-num">{formatCount(c.ordersB)}</td>
              <td className="ot-num">{id === 'shop' ? 'Bezug' : <Deviation c={reconcile[id].visitors} />}</td>
              <td className="ot-num">{id === 'shop' ? 'Bezug' : <Deviation c={reconcile[id].orders} />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
