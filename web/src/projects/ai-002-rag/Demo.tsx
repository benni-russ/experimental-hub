import { useId, useMemo, useState, type FormEvent } from 'react';
import {
  HELP_ARTICLES,
  RAG_QUERIES,
  SHOP_NAME,
  STOPWORDS,
  answer,
  buildPrompt,
  evaluate,
  evidenceIndex,
  expandQuery,
  normalizeWords,
  retrieve,
  tokenize,
  type ChunkSize,
  type RagQuery,
  type RagSettings,
} from '../../ai/retrieval';
import { Icon } from '../../design/components/Icon';
import { InsightBox } from '../../design/components/InsightBox';
import { SegmentedControl } from '../../design/components/SegmentedControl';
import { Slider } from '../../design/components/Slider';
import { Switch } from '../../design/components/Switch';
import {
  DEFAULT_SETTINGS,
  SIZE_LABEL,
  SIZES,
  TONE_ICON,
  announcement,
  compareRows,
  highlight,
  insightFor,
  queryNumber,
  toneOf,
  verdictLabel,
  type Tone,
} from './insights';
import './rag.css';

/** Längste eigene Frage; mehr braucht keine Frage an ein Hilfe-Center. */
export const MAX_OWN = 300;

const SIZE_OPTIONS = SIZES.map((s) => ({ value: String(s), label: SIZE_LABEL[s] }));
const STOP = new Set(STOPWORDS);
const TITLE = new Map(HELP_ARTICLES.map((a) => [a.id, a.title]));

type Selection = { kind: 'query'; id: string } | { kind: 'own'; text: string };

function VerdictTag({ tone, label }: { tone: Tone; label: string }) {
  return (
    <span className={`tag rg-verdict rg-${tone}`}>
      <Icon name={TONE_ICON[tone]} size={14} />
      {label}
    </span>
  );
}

// Zwölf Hilfeartikel eines erfundenen Shops, eine nachgebaute Suche (BM25) und ein nachgebautes
// Modell. Alles läuft lokal und deterministisch; nichts geht ins Internet, nichts wird gespeichert.
export default function Demo() {
  const sizeLabelId = useId();
  const ownId = useId();
  const [settings, setSettings] = useState<RagSettings>(DEFAULT_SETTINGS);
  const [selection, setSelection] = useState<Selection>({ kind: 'query', id: 'F04' });
  const [draft, setDraft] = useState('');
  // Live-Region bleibt im Baum und wird nur gefüllt; der Fokus bleibt, wo er ist.
  const [message, setMessage] = useState('');

  const evaluation = useMemo(() => evaluate(settings), [settings]);
  const query: RagQuery | null = selection.kind === 'query' ? RAG_QUERIES.find((q) => q.id === selection.id)! : null;
  const text = query ? query.text : selection.kind === 'own' ? selection.text : '';

  const words = normalizeWords(text);
  const dropped = [...new Set(words.filter((w) => STOP.has(w)))];
  const tokens = tokenize(text);
  const terms = expandQuery(tokens, settings.synonyms);
  const extra = terms.filter((t) => !tokens.includes(t));
  const hits = retrieve(text, settings);
  const chunks = hits.map((h) => h.chunk);
  const result = answer(query ?? text, chunks, settings.requireSources);
  const prompt = buildPrompt(text, chunks, settings.requireSources);
  const maxScore = hits[0]?.score ?? 1;
  const needed = (i: number) => query?.evidence.some((e) => evidenceIndex([chunks[i]!], e.article, e.sentence) === 0) ?? false;
  const missing = query?.evidence.filter((e) => evidenceIndex(chunks, e.article, e.sentence) < 0) ?? [];

  const change = (next: RagSettings) => {
    setSettings(next);
    setMessage(announcement(next));
  };

  const pick = (q: RagQuery) => {
    setSelection({ kind: 'query', id: q.id });
    setMessage(`Frage ${queryNumber(q)}: ${verdictLabel(q, evaluation.perQuery[queryNumber(q) - 1]!)}.`);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const own = draft.slice(0, MAX_OWN);
    setSelection({ kind: 'own', text: own });
    const found = retrieve(own, settings).length;
    setMessage(
      tokenize(own).length === 0
        ? 'Eigene Frage: keine Suchwörter, also auch keine Treffer.'
        : `Eigene Frage: ${found === 1 ? '1 Treffer' : `${found} Treffer`}.`,
    );
  };

  return (
    <div className="rg-demo">
      <section className="rg-section" aria-labelledby="rg-h-query">
        <h3 id="rg-h-query">Die Frage</h3>
        <p className="rg-hint">
          Das Hilfe-Center von {SHOP_NAME} hat {HELP_ARTICLES.length} kurze Artikel. Shop, Artikel und Antworten sind erfunden, die Suche dahinter rechnet
          wirklich. Hinter jeder Frage steht, wie die Antwort mit den Einstellungen unten ausfällt.
        </p>
        <ul className="rg-queries">
          {RAG_QUERIES.map((q, i) => {
            const verdict = evaluation.perQuery[i]!;
            const active = query?.id === q.id;
            return (
              <li key={q.id}>
                <button type="button" className="rg-query" aria-pressed={active} onClick={() => pick(q)}>
                  <span className="rg-query-num">Frage {queryNumber(q)}</span>
                  <span className="rg-query-text">{q.text}</span>
                  <VerdictTag tone={toneOf(q, verdict)} label={verdictLabel(q, verdict)} />
                </button>
              </li>
            );
          })}
        </ul>
        <form className="rg-own" onSubmit={submit}>
          <label htmlFor={ownId}>Oder eine eigene Frage</label>
          <div className="rg-own-row">
            <input
              id={ownId}
              className="input"
              type="text"
              value={draft}
              maxLength={MAX_OWN}
              autoComplete="off"
              placeholder="z. B. Wie lange dauert die Lieferung?"
              onChange={(e) => setDraft(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary">
              <Icon name="search" />
              Suchen
            </button>
          </div>
          <p className="rg-hint">Eigene Fragen bewertet die Demo nicht, sie zeigt nur, was die Suche findet.</p>
        </form>
      </section>

      <section className="rg-section" aria-labelledby="rg-h-settings">
        <h3 id="rg-h-settings">Die Suche einstellen</h3>
        <Slider
          label="Treffer an das Modell (k)"
          value={settings.k}
          min={1}
          max={5}
          step={1}
          format={(k) => (k === 1 ? '1 Abschnitt' : `${k} Abschnitte`)}
          onChange={(k) => change({ ...settings, k })}
        />
        <div className="rg-control">
          <span id={sizeLabelId} className="rg-control-label">
            Größe eines Abschnitts
          </span>
          <SegmentedControl
            label="Größe eines Abschnitts"
            labelledBy={sizeLabelId}
            options={SIZE_OPTIONS}
            value={String(settings.size)}
            onChange={(v) => {
              const size = Number(v) as ChunkSize;
              if (size !== settings.size) change({ ...settings, size });
            }}
          />
        </div>
        <div className="rg-switches">
          <Switch label="Synonyme" checked={settings.synonyms} onChange={(synonyms) => change({ ...settings, synonyms })} />
          <Switch
            label="Modell ohne Quellenpflicht"
            checked={!settings.requireSources}
            onChange={(off) => change({ ...settings, requireSources: !off })}
          />
        </div>
        <p className="visually-hidden rg-live" aria-live="polite">
          {message}
        </p>
      </section>

      <section className="rg-section" aria-labelledby="rg-h-path">
        <h3 id="rg-h-path">{query ? `Frage ${queryNumber(query)} auf ihrem Weg` : 'Deine Frage auf ihrem Weg'}</h3>
        <ol className="rg-steps">
          <li className="rg-step">
            <h4>1. Anfrage</h4>
            <p className="rg-asked">{text.trim() === '' ? '(leer)' : text}</p>
          </li>

          <li className="rg-step">
            <h4>2. Wörter</h4>
            {tokens.length === 0 ? (
              <p className="rg-empty">
                <Icon name="info" />
                Keine Suchwörter: Die Frage enthält nur Füllwörter oder Zeichen. Ohne Suchwort findet die Suche nichts.
              </p>
            ) : (
              <ul className="rg-terms" aria-label="Suchwörter in Grundform">
                {terms.map((t) => (
                  <li key={t} className={extra.includes(t) ? 'rg-term rg-term-extra' : 'rg-term'}>
                    {t}
                    {extra.includes(t) && <span className="rg-term-note"> (Synonym)</span>}
                  </li>
                ))}
              </ul>
            )}
            {dropped.length > 0 && <p className="rg-hint">Weggelassen als Füllwort: {dropped.slice(0, 12).join(', ')}{dropped.length > 12 ? ' …' : ''}</p>}
          </li>

          <li className="rg-step">
            <h4>3. Treffer</h4>
            {hits.length === 0 ? (
              <p className="rg-empty">
                <Icon name="info" />
                Kein Abschnitt enthält eines der Suchwörter.
              </p>
            ) : (
              <ol className="rg-hits">
                {hits.map((h, i) => (
                  <li key={h.chunk.id} className="rg-hit">
                    <div className="rg-hit-head">
                      <span className="rg-num">[{i + 1}]</span>
                      <span className="rg-hit-id">{h.chunk.id}</span>
                      <span className="rg-hit-title">{TITLE.get(h.chunk.articleId)}</span>
                      {needed(i) && (
                        <span className="tag rg-verdict rg-ok">
                          <Icon name="check" size={14} />
                          gesuchte Stelle
                        </span>
                      )}
                    </div>
                    <div className="rg-score">
                      <span className="rg-bar-track" aria-hidden="true">
                        <span className="rg-bar" style={{ width: `${Math.max(4, Math.round((h.score / maxScore) * 100))}%` }} />
                      </span>
                      <span className="rg-num">Punkte {h.score.toFixed(2).replace('.', ',')}</span>
                    </div>
                    <p className="rg-hit-text">
                      {highlight(h.chunk.text, h.matched).map((s, j) => (s.hit ? <mark key={j}>{s.text}</mark> : s.text))}
                    </p>
                    <p className="rg-hint">Getroffen: {h.matched.join(', ')}</p>
                  </li>
                ))}
              </ol>
            )}
            {missing.length > 0 && (
              <p className="rg-missing">
                <Icon name="cross" />
                Nicht unter den ersten {settings.k}: {missing.map((e) => `${TITLE.get(e.article)}, Satz ${e.sentence + 1}`).join('; ')}
              </p>
            )}
          </li>

          <li className="rg-step">
            <h4>4. Prompt</h4>
            <p className="rg-hint">Das bekäme das Modell. Nur was hier steht, kann es als Quelle nennen.</p>
            <pre className="rg-prompt">{prompt}</pre>
          </li>

          <li className="rg-step">
            <h4>5. Antwort</h4>
            <blockquote className="rg-answer">{result.text}</blockquote>
            <p className="rg-sources">Quellen: {result.sources.length === 0 ? 'keine' : result.sources.join(', ')}</p>
            <p className="rg-result">
              Bewertung: <VerdictTag tone={toneOf(query, result.verdict)} label={verdictLabel(query, result.verdict)} />
            </p>
          </li>
        </ol>
      </section>

      <section className="rg-section" aria-labelledby="rg-h-compare">
        <h3 id="rg-h-compare">Im Vergleich</h3>
        <p className="rg-hint">Alle sechs Kombinationen aus Abschnittsgröße und Synonymen, mit k und Quellenpflicht von oben, gezählt über dieselben 10 Fragen.</p>
        <div className="table-scroll">
          <table className="rg-table">
            <thead>
              <tr>
                <th scope="col">Abschnitt</th>
                <th scope="col">Synonyme</th>
                <th scope="col">Stelle gefunden</th>
                <th scope="col">Antwort richtig</th>
                <th scope="col">Wörter Quellen im Mittel</th>
              </tr>
            </thead>
            <tbody>
              {compareRows(settings).map((r) => (
                <tr key={`${r.size}-${r.synonyms}`} className={r.current ? 'rg-current' : undefined}>
                  <th scope="row">
                    {SIZE_LABEL[r.size]}
                    {r.current && <span className="rg-chosen"> (gewählt)</span>}
                  </th>
                  <td>{r.synonyms ? 'an' : 'aus'}</td>
                  <td className="rg-num">
                    {r.e.found} von {r.e.answerable}
                  </td>
                  <td className="rg-num">
                    {r.e.correct} von {r.e.total}
                  </td>
                  <td className="rg-num">{r.e.avgWords}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <InsightBox title="Was die Zahlen zeigen">
          <p>{insightFor(settings)}</p>
        </InsightBox>
      </section>
    </div>
  );
}
