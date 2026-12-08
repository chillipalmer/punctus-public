import { useEffect, useState, type ChangeEvent } from "react";
import { exportBackup, importBackup } from "../persistence/backup";
import { EXPLANATIONS } from "../feedback/explanations";
import { progress, type Progress } from "../persistence/progress";
import type { Store } from "../persistence/store";

const when = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

const ruleName = (id: string) => EXPLANATIONS[id]?.title ?? id;

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** Where the restore leaves its summary, to be shown after the reload (read in boot.ts). */
const NOTE_KEY = "punctus-import-note";

/** Backup and restore: moving progress between your own devices (the maintainer, 2026-12-06). */
function Backup({ store, flush }: { store: Store; flush: () => Promise<void> }) {
  const [message, setMessage] = useState<string | null>(null);
  const download = async () => {
    await flush();
    const backup = await exportBackup(store);
    const blob = new Blob([JSON.stringify(backup, null, 1)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `punctus-progress-${backup.exportedAt.slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("Backup saved. Open it on your other device with “Restore from a backup”.");
  };
  const restore = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await flush();
    const r = await importBackup(store, await file.text());
    if (!r.ok) {
      setMessage(r.reason);
      return;
    }
    const note = `Restored: ${plural(r.exercises, "exercise")} brought up to date, ${plural(r.attempts, "earlier attempt")} and ${plural(r.submissions, "submission")} added. Nothing on this device was lost.`;
    try {
      sessionStorage.setItem(NOTE_KEY, note);
    } catch {
      // the note is a courtesy; the restore itself is done
    }
    location.reload();
  };
  return (
    <div className="backup" data-testid="backup">
      <h3>Move your progress to another device</h3>
      <p className="hint">
        Your progress stays on this device. To carry it to another, save a backup here and restore
        it there. Restoring adds to what is already on a device; it never deletes anything.
      </p>
      <button type="button" onClick={() => void download()} data-testid="backup-save">
        Save a backup
      </button>{" "}
      <label className="file-button">
        Restore from a backup
        <input
          type="file"
          accept="application/json,.json"
          onChange={(e) => void restore(e)}
          data-testid="backup-restore"
        />
      </label>
      {message && (
        <p role="status" data-testid="backup-message">
          {message}
        </p>
      )}
    </div>
  );
}

/**
 * Progress (mvp-plan M8): what is done, which rules come up most, hints used, and for each
 * exercise every attempt and what went wrong in it.
 */
export function ProgressPanel({ store, flush }: { store: Store; flush: () => Promise<void> }) {
  const [p, setP] = useState<Progress | null>(null);
  // read when the panel opens, after the work in hand is saved
  useEffect(() => {
    let live = true;
    void (async () => {
      await flush();
      const [work, attempts, submissions] = await Promise.all([
        store.listWork(),
        store.listAttempts(),
        store.listSubmissions(),
      ]);
      if (live) setP(progress(work, attempts, submissions));
    })();
    return () => {
      live = false;
    };
  }, [store, flush]);
  const finished = p ? p.exercises.filter((e) => e.completions > 0).length : 0;
  return (
    <section className="progress" data-testid="progress" aria-labelledby="progress-title">
      <h2 id="progress-title">Your progress</h2>
      {!p ? (
        <p className="hint">Loading…</p>
      ) : (
        <>
          <ol className="milestones" aria-label="Species" data-testid="milestones">
            {([1, 2, 3, 4, 5] as const).map((sp) => {
              const done = p.exercises.filter((e) => e.species === sp && e.completions > 0).length;
              return (
                <li key={sp} className={done > 0 ? "reached" : undefined}>
                  <span className="milestone-n" aria-hidden="true">
                    {["", "I", "II", "III", "IV", "V"][sp]}
                  </span>
                  <span className="milestone-what">
                    <span className="visually-hidden">
                      {["", "First", "Second", "Third", "Fourth", "Fifth"][sp]} species:{" "}
                    </span>
                    {done === 0 ? "not yet" : `${done} finished`}
                  </span>
                </li>
              );
            })}
          </ol>
          <p data-testid="progress-summary">
            {finished} of {plural(p.started, "exercise")} completed. {plural(p.hints, "hint")} used.
            Hints are there to be used; they never count against you.
          </p>
          {p.exercises.length > 0 && (
            <>
              <h3>Exercise by exercise</h3>
              <ul className="history" data-testid="progress-history">
                {p.exercises.map((e) => (
                  <li key={e.key} data-key={e.key}>
                    <p className="history-head">
                      <strong>{e.title}</strong>{" "}
                      <span className={e.done ? "badge done" : "badge"}>
                        {e.done ? "done" : "in progress"}
                      </span>
                    </p>
                    <p className="history-line">
                      {plural(e.attempts, "attempt")}
                      {e.completions > 0 && `, ${e.completions} finished`}
                      {e.hints > 0 && `, ${plural(e.hints, "hint")}`}
                      {e.submissions > 0 &&
                        `, submitted ${plural(e.submissions, "time")} (${e.correctSubmissions} with no error)`}
                      . Last worked on {when(e.lastActive)}.
                    </p>
                    <p className="history-line" data-testid="history-errors">
                      {e.errors.length === 0
                        ? "No errors."
                        : `Errors: ${e.errors.map((r) => `${ruleName(r.ruleId)} ×${r.count}`).join(", ")}.`}
                    </p>
                  </li>
                ))}
              </ul>
            </>
          )}
          <Backup store={store} flush={flush} />
          {p.rules.length > 0 && (
            <>
              <h3>Rules you have met most</h3>
              <ul data-testid="progress-rules">
                {p.rules.slice(0, 6).map((r) => (
                  <li key={r.ruleId}>
                    {ruleName(r.ruleId)}: {r.count}
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  );
}
