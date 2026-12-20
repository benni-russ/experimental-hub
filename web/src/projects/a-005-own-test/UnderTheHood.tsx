import { Link } from 'react-router';
import { formatPercent } from './insights';
import { ALPHA, MAX_DAYS, POWER } from './plan';
import { BASE_DEVIATION, FAULT_EFFECT, SEEDS, TOLERANCE_PERCENT } from './simulate';
import './ownTest.css';

const pct = (factor: number) => formatPercent(Math.round(Math.abs(factor - 1) * 1000) / 10);

// Die Annahmen der Demo, alle aus den Konstanten in plan.ts und simulate.ts.
export default function UnderTheHood() {
  return (
    <div className="ot-hood">
      <h3>Planen</h3>
      <p>
        Die Stichprobe je Variante kommt aus derselben Formel wie in <Link to="/projekt/A-001">A-001</Link>, mit α = {String(ALPHA).replace('.', ',')} zweiseitig und
        {' '}{formatPercent(POWER * 100)} Power. Der MDE ist relativ: 10 % auf 3 % heißt 0,3 Prozentpunkte. Die Laufzeit ist die Stichprobe für beide Varianten,
        geteilt durch die Besuche im Test pro Tag, aufgerundet auf ganze Tage und dann auf ganze Wochen.
      </p>
      <ul>
        <li>
          <strong>Ganze Wochen:</strong> Unter der Woche und am Wochenende kaufen andere Menschen. Nur ganze Wochen enthalten jeden Wochentag gleich oft.
        </li>
        <li>
          <strong>Höchstens {MAX_DAYS / 7} Wochen:</strong> Je länger ein Test läuft, desto mehr ändert sich nebenbei: Sortiment, Werbung, Saison. Cookies verfallen,
          und dieselbe Person landet ein zweites Mal im Test, womöglich in der anderen Variante. Die Grenze ist eine Faustregel dieses Hubs.
        </li>
      </ul>

      <h3>Warum drei Quellen nie gleich zählen</h3>
      <p>
        Der Shop speichert jede Bestellung mit ihrer Variante; er ist hier die Bezugsquelle. Das Testwerkzeug zählt erst, wenn sein Skript geladen ist. GA4 grenzt
        Besuche nach eigenen Regeln ab und zählt nur, wer eingewilligt hat und keinen Blocker nutzt. In der Simulation steckt das in festen, erfundenen Faktoren:
      </p>
      <ul>
        <li>Testwerkzeug: {pct(BASE_DEVIATION.tool.visitors)} weniger Besucher, Bestellungen vollständig.</li>
        <li>
          GA4: {pct(BASE_DEVIATION.ga4.visitors)} weniger Besucher, {pct(BASE_DEVIATION.ga4.orders)} weniger Bestellungen.
        </li>
        <li>
          Fehlerquellen: Flackern lässt {formatPercent(FAULT_EFFECT.flicker * 100)} des Effekts übrig, vor der Einwilligung landen{' '}
          {formatPercent(FAULT_EFFECT.beforeConsent * 100)} der B-Besucher in A, ein doppeltes Ereignis verdoppelt die Bestellungen im Werkzeug, ein Adblocker nimmt
          GA4 noch einmal {pct(FAULT_EFFECT.adblock)}.
        </li>
      </ul>
      <p>
        Bis {TOLERANCE_PERCENT} % Abweichung gelten als normal. Das ist eine Faustregel dieses Hubs, keine Branchenzahl. Wichtiger als die Grenze: Die Abweichung
        sollte in A und B gleich groß und über die Zeit stabil sein. Trifft sie eine Variante stärker, verzerrt sie das Ergebnis.
      </p>

      <h3>Auswerten in fester Reihenfolge</h3>
      <ol>
        <li>
          Aufteilung prüfen mit dem χ²-Test aus <Link to="/projekt/A-003">A-003</Link>, auf den Zahlen des Werkzeugs. Schlägt er an, endet die Auswertung hier.
        </li>
        <li>Quellen abgleichen: Werkzeug und GA4 gegen den Shop, Besucher und Bestellungen.</li>
        <li>Intervall lesen: 95-%-Intervall für den Unterschied der Kaufraten B − A in Prozentpunkten. Liegt es ganz über oder unter 0, ist der Unterschied nachweisbar.</li>
      </ol>

      <h3>Grenzen</h3>
      <ul>
        <li>
          Die Simulation kennt {SEEDS.length} feste Läufe. So siehst du, wie stark derselbe Test schwankt, und jeder Lauf lässt sich wiederholen.
        </li>
        <li>
          Peeking ist nicht eingebaut: Die Demo wertet nur am Ende aus. In echt verführt jeder Zwischenstand zum Stoppen beim ersten Treffer, und das treibt die
          Fehlalarme hoch.
        </li>
        <li>Alle Effekte, Abweichungen und Besucherzahlen sind erfunden. Echte Werkzeuge und Shops weichen anders ab, die Reihenfolge der Prüfung bleibt.</li>
      </ul>
    </div>
  );
}
