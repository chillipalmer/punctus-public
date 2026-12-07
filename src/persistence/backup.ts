/**
 * Backup and restore (the maintainer, 2026-12-06): a self-learner moves their progress between their own
 * devices with a file. No accounts and no server; the file holds everything the store holds.
 *
 * Importing merges rather than replaces, so nothing on either device is lost: for an exercise
 * on both, the more recently worked copy stays current and the other joins its history.
 */
import {
  readAttempt,
  readSettings,
  readWork,
  touched,
  migrateRecord,
  DEFAULT_SETTINGS,
  type AttemptRecord,
  type Settings,
  type SubmissionRecord,
  type WorkRecord,
} from "./records";
import type { Store } from "./store";

export const BACKUP_FORMAT = "punctus-backup";
export const BACKUP_VERSION = 1;

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  settings: Settings;
  current: string | null;
  work: WorkRecord[];
  attempts: AttemptRecord[];
  submissions: SubmissionRecord[];
}

export async function exportBackup(store: Store, now = new Date().toISOString()): Promise<Backup> {
  const [settings, current, work, attempts, submissions] = await Promise.all([
    store.getSettings(),
    store.getCurrent(),
    store.listWork(),
    store.listAttempts(),
    store.listSubmissions(),
  ]);
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now,
    settings,
    current,
    work,
    attempts: attempts.map((a) => {
      const c = { ...a };
      delete c.id;
      return c;
    }),
    submissions: submissions.map((s) => {
      const c = { ...s };
      delete c.id;
      return c;
    }),
  };
}

export type ImportResult =
  | { ok: true; exercises: number; attempts: number; submissions: number }
  | { ok: false; reason: string };

const attemptId = (a: WorkRecord) => `${a.key}|${a.startedAt}|${a.updatedAt}`;

/** Reads a backup file's text and merges it into the store. */
export async function importBackup(
  store: Store,
  text: string,
  now = new Date().toISOString(),
): Promise<ImportResult> {
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return { ok: false, reason: "This file is not a Punctus backup." };
  }
  if (raw.format !== BACKUP_FORMAT)
    return { ok: false, reason: "This file is not a Punctus backup." };
  if (typeof raw.version !== "number" || raw.version > BACKUP_VERSION)
    return { ok: false, reason: "This backup is from a newer Punctus. Update Punctus first." };
  const list = (x: unknown) => (Array.isArray(x) ? x : []);
  const work = list(raw.work).flatMap((w) => readWork(w) ?? []);
  const attempts = list(raw.attempts).flatMap((a) => readAttempt(a) ?? []);
  const submissions = list(raw.submissions).flatMap((s) => {
    const r = migrateRecord(s);
    return r && typeof r.key === "string" && typeof r.at === "string"
      ? [r as unknown as SubmissionRecord]
      : [];
  });

  const known = new Set((await store.listAttempts()).map(attemptId));
  const keep = async (w: WorkRecord) => {
    if (!touched(w) || known.has(attemptId(w))) return 0;
    known.add(attemptId(w));
    await store.archive({ ...w, archivedAt: now });
    return 1;
  };

  let exercises = 0;
  let kept = 0;
  for (const incoming of work) {
    const here = await store.getWork(incoming.key);
    if (here && attemptId(here) === attemptId(incoming)) continue; // the same work
    if (!here || incoming.updatedAt > here.updatedAt) {
      if (here) kept += await keep(here);
      await store.putWork(incoming);
      exercises++;
    } else {
      kept += await keep(incoming);
    }
  }
  for (const a of attempts) {
    if (known.has(attemptId(a))) continue;
    known.add(attemptId(a));
    const c = { ...a };
    delete c.id;
    await store.archive(c);
    kept++;
  }
  const seen = new Set((await store.listSubmissions()).map((s) => `${s.key}|${s.at}`));
  let subs = 0;
  for (const s of submissions) {
    if (seen.has(`${s.key}|${s.at}`)) continue;
    const c = { ...s };
    delete c.id;
    await store.addSubmission(c);
    subs++;
  }
  // settings and the open exercise come along only to a device that has none of its own yet
  const settings = await store.getSettings();
  if (JSON.stringify(settings) === JSON.stringify(DEFAULT_SETTINGS))
    await store.putSettings(readSettings(raw.settings));
  if ((await store.getCurrent()) === null && typeof raw.current === "string")
    await store.setCurrent(raw.current);
  return { ok: true, exercises, attempts: kept, submissions: subs };
}
