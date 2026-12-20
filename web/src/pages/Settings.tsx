import type { BackupServerData } from '@hub/shared';
import { useEffect, useId, useRef, useState, type Ref } from 'react';
import { fetchBackupServerData, useAppState, useResetProgress } from '../api';
import { clearAllDrafts, clearDrafts, countDrafts } from '../codeTask/storage';
import { Button } from '../design/components/Button';
import { Icon } from '../design/components/Icon';
import { SegmentedControl } from '../design/components/SegmentedControl';
import { projects } from '../projects';
import { backupFileName, buildBackup, downloadBackup } from '../settings/backup';
import { resetCounts, resetLines } from '../settings/reset';
import { REVIEW_LIMITS, readReviewLimit, writeReviewLimit, type ReviewLimit } from '../settings/reviewLimit';
import { Breadcrumb } from '../shell/Breadcrumb';
import { breadcrumbFor } from '../shell/breadcrumbs';
import { SETTINGS } from '../shell/nav';
import { browserStorage } from '../shell/rail';
import { MODE_EVENT, saveChoice, storedChoice, type ModeChoice } from '../theme';
import './settings.css';

/**
 * Einstellungen: Darstellung, Lernrunde, Daten sichern, Lernstand
 * zurücksetzen. Alles, was im Browser liegt, geht über try/catch; ist der
 * Speicher gesperrt, greifen die Vorgaben und die Wahl gilt bis zum Neuladen.
 */
export function Settings() {
  return (
    <div className="overview settings">
      <Breadcrumb crumbs={breadcrumbFor({ kind: 'page', label: SETTINGS.label })} />
      <h1>Einstellungen</h1>
      <Appearance />
      <ReviewRound />
      <Backup />
      <Reset />
    </div>
  );
}

const MODE_OPTIONS: { value: ModeChoice; label: string }[] = [
  { value: 'hell', label: 'Hell' },
  { value: 'dunkel', label: 'Dunkel' },
  { value: 'system', label: 'Wie das System' },
];

function Appearance() {
  const [choice, setChoice] = useState<ModeChoice>(() => storedChoice());
  // Der Schnellschalter in der Kopfzeile meldet seine Wahl ebenfalls.
  useEffect(() => {
    const sync = (e: Event) => setChoice((e as CustomEvent<ModeChoice>).detail);
    window.addEventListener(MODE_EVENT, sync);
    return () => window.removeEventListener(MODE_EVENT, sync);
  }, []);
  return (
    <section className="settings-section" aria-labelledby="h-darstellung">
      <h2 id="h-darstellung">Darstellung</h2>
      <p className="muted" id="d-darstellung">
        „Wie das System“ folgt der Einstellung deines Geräts. Der Schalter oben rechts wechselt schnell zwischen hell
        und dunkel.
      </p>
      <SegmentedControl
        label="Darstellung"
        labelledBy="h-darstellung"
        describedBy="d-darstellung"
        options={MODE_OPTIONS}
        value={choice}
        onChange={(c) => {
          setChoice(c);
          saveChoice(c);
        }}
      />
    </section>
  );
}

type LimitOption = Exclude<ReviewLimit, null> | 'alle';
const LIMIT_OPTIONS: { value: LimitOption; label: string }[] = [
  ...REVIEW_LIMITS.map((v) => ({ value: v, label: String(v) })),
  { value: 'alle', label: 'Alle' },
];

function ReviewRound() {
  const [limit, setLimit] = useState<ReviewLimit>(() => readReviewLimit(browserStorage));
  return (
    <section className="settings-section" aria-labelledby="h-lernrunde">
      <h2 id="h-lernrunde">Lernrunde</h2>
      <p id="l-lernrunde">Höchstens … Karten je Runde</p>
      <SegmentedControl
        label="Höchstens … Karten je Runde"
        labelledBy="l-lernrunde"
        describedBy="d-lernrunde"
        options={LIMIT_OPTIONS}
        value={limit ?? 'alle'}
        onChange={(v) => {
          const next = v === 'alle' ? null : v;
          setLimit(next);
          writeReviewLimit(browserStorage, next);
        }}
      />
      <p className="muted" id="d-lernrunde">
        Die Runde nimmt die ersten fälligen Karten in der gewohnten Reihenfolge. Danach kannst du direkt die nächste
        Runde starten. Glocke und Heute zählen weiter alle fälligen Karten.
      </p>
    </section>
  );
}

type Status = { tone: 'ok' | 'error'; text: string } | null;

function StatusLine({ status, ref }: { status: Status; ref?: Ref<HTMLParagraphElement> }) {
  return (
    <p
      ref={ref}
      className={`settings-status${status ? ` settings-status-${status.tone}` : ''}`}
      role="status"
      tabIndex={ref ? -1 : undefined}
    >
      {status ? (
        <>
          <Icon name={status.tone === 'ok' ? 'check' : 'cross'} /> {status.text}
        </>
      ) : null}
    </p>
  );
}

/** Lädt alles vom Server und bietet es als Datei an. */
async function saveBackup(): Promise<string> {
  const now = new Date();
  const server = await fetchBackupServerData();
  downloadBackup(buildBackup(server, browserStorage, now), now);
  return backupFileName(now);
}

function Backup() {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const run = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const name = await saveBackup();
      setStatus({ tone: 'ok', text: `Gesichert als ${name}.` });
    } catch (e) {
      setStatus({ tone: 'error', text: `Die Sicherung ist fehlgeschlagen (${(e as Error).message}).` });
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="settings-section" aria-labelledby="h-sichern">
      <h2 id="h-sichern">Daten sichern</h2>
      <p className="muted">
        Eine Datei mit allem, was du hier gelernt und geschrieben hast: Fortschritt, Notizen, Reflexionen,
        Quizversuche, eigene Karten, Kartenstand und die Code-Entwürfe aus diesem Browser.
      </p>
      <div>
        <Button variant="secondary" onClick={run} disabled={busy}>
          <Icon name="download" /> {busy ? 'Wird gesichert …' : 'Als Datei herunterladen'}
        </Button>
      </div>
      <StatusLine status={status} />
    </section>
  );
}

const ALL = 'alles';

function projectLabel(id: string): string {
  const p = projects.find((m) => m.meta.id === id);
  if (!p) return id;
  return `${id} · ${p.meta.title}${p.meta.kind === 'unit' ? ' (Mini-Einheit)' : ''}`;
}

function Reset() {
  const state = useAppState();
  const reset = useResetProgress();
  const [target, setTarget] = useState('');
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const selectId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  // Wohin der Fokus geht, sobald der Dialog weg ist; sonst landet er auf <body>.
  const focusAfterClose = useRef<'trigger' | 'status' | null>(null);
  useEffect(() => {
    if (open || !focusAfterClose.current) return;
    const where = focusAfterClose.current;
    focusAfterClose.current = null;
    (where === 'status' ? statusRef : triggerRef).current?.focus();
  }, [open]);
  const cancel = () => {
    focusAfterClose.current = 'trigger';
    setOpen(false);
  };

  // Nur Versuche mit Lernstand, in der Reihenfolge des Lernpfads; Unbekanntes hinten.
  const started = new Set((state.data?.progress ?? []).map((p) => p.projectId));
  const order = projects.map((p) => p.meta.id);
  const ids = [...started].sort((a, b) => {
    const ia = order.indexOf(a);
    const ib = order.indexOf(b);
    return (ia < 0 ? Infinity : ia) - (ib < 0 ? Infinity : ib) || a.localeCompare(b);
  });
  const value = target === ALL || started.has(target) ? target : '';

  const confirm = () => {
    const chosen = value;
    reset.mutate(chosen === ALL ? 'all' : { projectId: chosen }, {
      onSettled: (_d, error) => {
        // 404: Auf dem Server lag nichts mehr. Die Entwürfe im Browser gehen trotzdem.
        const ok = !error || ('status' in error && error.status === 404);
        if (ok) {
          if (chosen === ALL) clearAllDrafts(browserStorage);
          else clearDrafts(browserStorage, chosen);
          // Der auslösende Knopf ist danach gesperrt; die Meldung sagt, was passiert ist.
          focusAfterClose.current = 'status';
          setOpen(false);
          setTarget('');
          setStatus({
            tone: 'ok',
            text: chosen === ALL ? 'Der gesamte Lernstand ist zurückgesetzt.' : `${projectLabel(chosen)} ist zurückgesetzt.`,
          });
        }
      },
    });
  };

  return (
    <section className="settings-section" aria-labelledby="h-zuruecksetzen">
      <h2 id="h-zuruecksetzen">Lernstand zurücksetzen</h2>
      <p className="muted">
        Für einen Neuanfang mit einem Versuch oder mit allem. Mini-Einheiten sind eigene Einträge und bleiben stehen,
        wenn du ihr Projekt zurücksetzt. Öffnest du den Versuch wieder, sind seine Karten sofort fällig.
      </p>
      {state.isError ? (
        <p className="settings-error" role="alert">
          Der Lernstand konnte nicht geladen werden ({state.error.message}).
        </p>
      ) : (
        <div className="settings-reset">
          <div className="settings-field">
            <label htmlFor={selectId}>Was zurücksetzen?</label>
            <select id={selectId} className="settings-select" value={value} onChange={(e) => setTarget(e.target.value)}>
              <option value="">Bitte wählen</option>
              <option value={ALL}>Alles (alle Versuche)</option>
              {ids.map((id) => (
                <option key={id} value={id}>
                  {projectLabel(id)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Button
              ref={triggerRef}
              variant="secondary"
              disabled={value === ''}
              onClick={() => {
                reset.reset();
                setStatus(null);
                setOpen(true);
              }}
            >
              <Icon name="trash" /> Zurücksetzen …
            </Button>
          </div>
        </div>
      )}
      <StatusLine status={status} ref={statusRef} />
      {open && value !== '' ? (
        <ConfirmReset
          projectId={value === ALL ? undefined : value}
          label={value === ALL ? 'den gesamten Lernstand' : projectLabel(value)}
          pending={reset.isPending}
          error={reset.isError && !('status' in reset.error && reset.error.status === 404) ? reset.error.message : null}
          onConfirm={confirm}
          onCancel={cancel}
        />
      ) : null}
    </section>
  );
}

/**
 * Modaler Bestätigungsdialog (natives <dialog>): Esc und „Abbrechen“ schließen,
 * der Fokus steht zuerst auf „Abbrechen“, der Rest der Seite ist inert. Wohin er
 * danach geht, entscheidet Reset.
 */
function ConfirmReset({
  projectId,
  label,
  pending,
  error,
  onConfirm,
  onCancel,
}: {
  projectId: string | undefined;
  label: string;
  pending: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [server, setServer] = useState<BackupServerData | null>(null);
  const [backup, setBackup] = useState<Status>(null);
  const titleId = useId();
  const all = projectId === undefined;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    // Ältere Engines und jsdom kennen showModal nicht: dann offen ohne Modalität.
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    cancelRef.current?.focus();
    return () => {
      if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    };
  }, []);

  // Für die genauen Zahlen; schlägt es fehl, bleibt die allgemeine Liste.
  useEffect(() => {
    let live = true;
    fetchBackupServerData().then(
      (data) => live && setServer(data),
      () => {},
    );
    return () => {
      live = false;
    };
  }, []);

  const drafts = countDrafts(browserStorage, projectId);
  const lines = server ? resetLines(resetCounts(server, projectId), drafts) : null;

  const backupFirst = async () => {
    try {
      const name = await saveBackup();
      setBackup({ tone: 'ok', text: `Gesichert als ${name}.` });
    } catch (e) {
      setBackup({ tone: 'error', text: `Die Sicherung ist fehlgeschlagen (${(e as Error).message}).` });
    }
  };

  return (
    <dialog
      ref={ref}
      className="settings-dialog"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) onCancel();
      }}
    >
      <h2 id={titleId}>Zurücksetzen: {label}?</h2>
      <p>Das verschwindet, und es lässt sich nicht rückgängig machen:</p>
      {lines === null ? (
        <ul>
          <li>Fortschritt, Notizen und Post-Ideen</li>
          <li>Reflexionsantworten und Quizversuche</li>
          <li>Kartenstand und eigene Karten</li>
          <li>Code-Entwürfe in diesem Browser</li>
        </ul>
      ) : (
        <ul>
          <li>Fortschritt {all ? 'aller Versuche' : 'dieses Versuchs'}</li>
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      )}
      <p className="muted">
        {all
          ? 'Darstellung und Lernrunden-Einstellung bleiben.'
          : 'Mini-Einheiten und andere Versuche bleiben unberührt.'}
      </p>
      <p className="settings-dialog-hint">
        <Icon name="info" /> Sichere deine Daten am besten vorher als Datei.
      </p>
      <StatusLine status={backup} />
      {error !== null && (
        <p className="settings-error" role="alert">
          Das Zurücksetzen ist fehlgeschlagen ({error}).
        </p>
      )}
      <div className="settings-dialog-actions">
        <Button variant="quiet" onClick={backupFirst} disabled={pending}>
          <Icon name="download" /> Erst sichern
        </Button>
        <button ref={cancelRef} type="button" className="btn btn-secondary" onClick={onCancel} disabled={pending}>
          Abbrechen
        </button>
        <Button variant="primary" onClick={onConfirm} disabled={pending}>
          <Icon name="trash" /> {pending ? 'Wird zurückgesetzt …' : 'Endgültig zurücksetzen'}
        </Button>
      </div>
    </dialog>
  );
}
