import { Link } from 'react-router';
import { BM25, HELP_ARTICLES, RAG_QUERIES, chunksOf, evaluate } from '../../ai/retrieval';
import { DEFAULT_SETTINGS as D, idfWeight } from './insights';
import './rag.css';

const BM25_WIKI = 'https://de.wikipedia.org/wiki/Okapi_BM25';

const fmt = (n: number, digits = 2) => n.toFixed(digits).replace('.', ',');
const chunks = chunksOf(2);
const common = idfWeight('Artikel');
const rare = idfWeight('Weichspüler');

const syn = (size: 1 | 2 | 3) => evaluate({ ...D, synonyms: true, size });
const s1 = syn(1);
const s2 = syn(2);
const s3 = syn(3);

export default function UnderTheHood() {
  return (
    <div className="rg-hood">
      <h3>Erst suchen, dann antworten</h3>
      <p>
        RAG steht für Retrieval-Augmented Generation: Erzeugen mit vorher gesuchten Stellen. Ein Sprachmodell kennt die Regeln eines bestimmten Shops nicht, und
        was es aus dem Training noch weiß, kann veraltet sein. Darum sucht ein Programm zuerst die passenden Stellen aus eigenen Texten, hier aus{' '}
        {HELP_ARTICLES.length} Hilfeartikeln, und legt sie zusammen mit der Frage in den Prompt. Das Modell soll dann nur daraus antworten. Wie ein Prompt mit
        festem Format aussieht, zeigt <Link to="/projekt/AI-001">Prompt → Structured JSON (AI-001)</Link>.
      </p>

      <h3>Abschnitte und Grundformen</h3>
      <p>
        Vor der Suche werden die Artikel in Abschnitte geteilt. In der Demo sind das 1, 2 oder 3 Sätze; bei 2 Sätzen gibt es {chunks.length} Abschnitte. Dann
        macht die Suche aus jedem Text eine Liste von Wörtern: alles klein, Satzzeichen weg, Füllwörter wie „und“, „die“ oder „ich“ weg, und von jedem Wort eine
        grobe Grundform. Die Demo schneidet nur die Endungen -en, -e, -n und -s ab, so wird aus „Laufschuhe“ „laufschuh“. Echte Suchen nutzen dafür Wörterbücher
        oder Regeln für die ganze Sprache.
      </p>

      <h3>Wie BM25 zählt</h3>
      <p>Für jeden Abschnitt rechnet die Suche über alle Suchwörter w der Frage:</p>
      <pre className="rg-formula">
        {'Punkte = Summe über w von  idf(w) · f · (k1 + 1) / (f + k1 · (1 − b + b · L / Lø))\nidf(w) = ln(1 + (N − n + 0,5) / (n + 0,5))'}
      </pre>
      <dl>
        <div>
          <dt>f</dt>
          <dd>wie oft das Wort im Abschnitt vorkommt. Mehr zählt mehr, aber jedes weitere Mal weniger als das vorige.</dd>
        </div>
        <div>
          <dt>L und Lø</dt>
          <dd>die Länge des Abschnitts in Wörtern und die mittlere Länge aller Abschnitte. Ein langer Abschnitt mit einem Treffwort zählt weniger als ein kurzer.</dd>
        </div>
        <div>
          <dt>N und n</dt>
          <dd>
            die Zahl aller Abschnitte und die Zahl der Abschnitte mit dem Wort. Seltene Wörter wiegen schwer: Bei 2 Sätzen steht „Artikel“ in {common.n} von{' '}
            {chunks.length} Abschnitten und bekommt das Gewicht {fmt(common.idf)}, „Weichspüler“ steht in {rare.n} und bekommt {fmt(rare.idf)}.
          </dd>
        </div>
        <div>
          <dt>k1 und b</dt>
          <dd>
            zwei Stellschrauben, in der Demo die üblichen Werte k1 = {fmt(BM25.k1, 1)} und b = {fmt(BM25.b)}. k1 bestimmt, wie schnell weitere Treffer desselben Worts an
            Wert verlieren, b, wie stark die Länge zählt.
          </dd>
        </div>
      </dl>
      <p>
        Die k Abschnitte mit den meisten Punkten kommen in den Prompt. Wörter, die nicht vorkommen, bringen nichts: Wer „Geld zurück“ fragt, findet den Artikel zur
        Erstattung nur, wenn eine Synonymliste „Erstattung“ ergänzt. Die Demo hat dafür eine kleine Liste fester Regeln.
      </p>

      <h3>Klein, aber nicht zu klein</h3>
      <p>
        Die Größe der Abschnitte ist ein Abwägen. Mit Synonymen und k = {D.k} findet die Suche die nötige Stelle bei 1 Satz je Abschnitt in {s1.found} von{' '}
        {s1.answerable} Fragen, bei 2 Sätzen in {s2.found}, bei 3 Sätzen in {s3.found}. Größere Abschnitte bringen also mehr Zusammenhang mit, aber auch mehr
        Text: Die Quellen im Prompt haben dann im Mittel {s1.avgWords}, {s2.avgWords} und {s3.avgWords} Wörter. Bei {HELP_ARTICLES.length} kurzen Artikeln ist das egal,
        bei Tausenden Seiten kostet jedes Wort Zeit und Geld, und was die Antwort braucht, geht zwischen dem Rest leichter unter.
      </p>

      <h3>Was Embeddings anders machen</h3>
      <p>
        Viele RAG-Systeme suchen nicht nach Wörtern, sondern nach Bedeutung. Ein eigenes Modell macht aus jedem Abschnitt und aus der Frage eine lange Liste von
        Zahlen, ein Embedding. Texte mit ähnlicher Bedeutung bekommen ähnliche Zahlen, auch wenn sie keine Wörter teilen. So fände „Geld zurück“ die Erstattung ohne
        Synonymliste. Dafür lässt sich schwerer nachvollziehen, warum ein Abschnitt gewonnen hat. Oft werden beide Suchen kombiniert. Die Demo nutzt nur die
        Wortsuche, weil man bei ihr jeden Punkt nachrechnen kann.
      </p>

      <h3>Warum Quellen Antworten prüfbar machen</h3>
      <p>
        Mit Quellenpflicht soll das Modell zu jeder Aussage die Nummer der Quelle nennen und sagen, wenn nichts passt. Dann kann man jede Aussage gegen den Abschnitt
        halten. Ohne diese Pflicht klingt eine Antwort genauso sicher, wenn die Suche nichts gefunden hat: Bei der Frage nach dem Abholen im Laden gibt es gar keinen
        Artikel, und trotzdem kommt eine freundliche, erfundene Zusage. Eine Quellenpflicht macht ein Modell nicht fehlerfrei, aber ein Fehler fällt auf.
      </p>

      <h3>Was die Demo vereinfacht</h3>
      <ul>
        <li>Shop, Artikel und die {RAG_QUERIES.length} Fragen sind erfunden; die Suche rechnet wirklich.</li>
        <li>Das Modell ist nachgebaut: Es antwortet aus festen Sätzen, je nachdem, ob die nötige Stelle unter den Treffern ist.</li>
        <li>Grundformen und Synonyme sind grob und gelten nur für diese Artikel.</li>
        <li>Echte Systeme sortieren Treffer oft noch ein zweites Mal und teilen Texte nach Länge statt nach Sätzen.</li>
      </ul>
      <p>
        Mehr zur Formel:{' '}
        <a href={BM25_WIKI} target="_blank" rel="noreferrer">
          Okapi BM25 in der Wikipedia
        </a>
        .
      </p>
    </div>
  );
}
