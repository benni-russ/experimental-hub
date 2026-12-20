import type { MessageRun } from '../../ai/structuredOutput';
import { Icon, type IconName } from '../../design/components/Icon';
import { OUTCOME_SHORT, OUTCOME_WORD, outcomeOf, type Outcome } from './insights';

const ICON: Record<Outcome, IconName> = { correct: 'check', wrongContent: 'info', invalid: 'cross' };

interface OverviewProps {
  runs: MessageRun[];
  selected: number;
  onSelect: (id: number) => void;
  headingId: string;
}

/** Alle 20 Anfragen als Knöpfe: Zeichen und Wort zeigen das Ergebnis, ein Klick öffnet den Weg darunter. */
export function Overview({ runs, selected, onSelect, headingId }: OverviewProps) {
  const counts = (o: Outcome) => runs.filter((r) => outcomeOf(r) === o).length;
  return (
    <div className="so-overview">
      <p className="so-summary">
        {runs.length} Anfragen: <strong>{counts('correct')} gültig und richtig</strong>, {counts('wrongContent')} gültig mit falschem Inhalt, {counts('invalid')}{' '}
        ungültig.
      </p>
      <ul className="so-grid" aria-labelledby={headingId}>
        {runs.map((run) => {
          const outcome = outcomeOf(run);
          return (
            <li key={run.message.id}>
              <button
                type="button"
                className={`so-cell so-cell-${outcome}`}
                aria-pressed={run.message.id === selected}
                aria-label={`Anfrage ${run.message.id}: ${OUTCOME_WORD[outcome]}`}
                onClick={() => onSelect(run.message.id)}
              >
                <span className="so-cell-id">{run.message.id}</span>
                <span className="so-cell-state">
                  <Icon name={ICON[outcome]} size={14} /> {OUTCOME_SHORT[outcome]}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
