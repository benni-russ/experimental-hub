import { useId, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../design/components/Button';
import { Icon } from '../../design/components/Icon';
import { ALL_ITEMS, CHECKLIST, progressText } from './items';
import './checklist.css';

// Abhaken nur auf dieser Seite: Der Stand wird nicht gespeichert und ist beim nächsten Besuch leer.
export default function Checklist() {
  const [done, setDone] = useState<Set<string>>(() => new Set());
  const base = useId();
  const count = ALL_ITEMS.filter((i) => done.has(i.id)).length;
  const toggle = (id: string, on: boolean) =>
    setDone((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  return (
    <div className="cl-checklist">
      <p>
        Vierzehn Punkte, bevor ein Test startet. Hake ab, was erledigt ist. Der Stand bleibt nur, solange diese Seite offen ist. Den ganzen Weg in einer Demo
        zeigt <Link to="/projekt/A-005">Ein eigener Test von A bis Z (A-005)</Link>.
      </p>
      <div className="cl-progress">
        <p className="cl-progress-text" aria-live="polite">
          {count === ALL_ITEMS.length ? <Icon name="check" /> : null} <strong>{progressText(count, ALL_ITEMS.length)}</strong>
        </p>
        <Button variant="quiet" onClick={() => setDone(new Set())} disabled={count === 0}>
          <Icon name="retry" /> Alles zurücksetzen
        </Button>
      </div>
      {CHECKLIST.map((group) => (
        <section key={group.id} className="cl-group" aria-labelledby={`${base}-${group.id}`}>
          <h3 id={`${base}-${group.id}`}>
            {group.title}{' '}
            <span className="cl-count">
              {group.items.filter((i) => done.has(i.id)).length} von {group.items.length}
            </span>
          </h3>
          <ul className="cl-items">
            {group.items.map((item) => {
              const id = `${base}-${item.id}`;
              return (
                <li key={item.id} className="cl-item" data-item={item.id}>
                  <input id={id} type="checkbox" checked={done.has(item.id)} onChange={(e) => toggle(item.id, e.target.checked)} aria-describedby={`${id}-source`} />
                  <div className="cl-body">
                    <label htmlFor={id}>{item.text}</label>
                    <p id={`${id}-source`} className="cl-source">
                      <strong>Woher bekomme ich das?</strong> {item.source}{' '}
                      <Link to={`/projekt/${item.ref}`}>
                        {item.refLabel} ({item.ref})
                      </Link>
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
