/**
 * Progress (mvp-plan M8; Brief §20): completed exercises, the rules met most often, hints used,
 * and a history for each exercise of what went wrong. Derived from the stored work, attempts
 * and submissions, so it can always be recomputed.
 */
import type { AttemptRecord, SubmissionRecord, WorkRecord } from "./records";
import { touched } from "./records";

export interface ExerciseHistory {
  key: string;
  title: string;
  /** The species of the exercise (1 to 5), or null for a cantus or an unreadable score. */
  species: 1 | 2 | 3 | 4 | 5 | null;
  /** Attempts with anything in them: earlier ones kept in the history, plus the current one. */
  attempts: number;
  /** Attempts finished with no error. */
  completions: number;
  /** Whether the latest attempt is finished. */
  done: boolean;
  /** Errors made, by rule, over every attempt, most frequent first. */
  errors: { ruleId: string; count: number }[];
  hints: number;
  /** Traditional-mode submissions, and how many of them had no error. */
  submissions: number;
  correctSubmissions: number;
  lastActive: string;
}

export interface Progress {
  started: number;
  completed: { key: string; title: string; at: string; hints: number }[];
  /** Rules met while working, most often first. */
  rules: { ruleId: string; count: number }[];
  hints: number;
  /** Every exercise tried, most recently active first. */
  exercises: ExerciseHistory[];
}

/** The species a stored score is in, read without loading the whole score. */
function speciesOf(score: string | undefined): ExerciseHistory["species"] {
  try {
    const sp: unknown = (JSON.parse(score ?? "null") as { context?: { species?: unknown } } | null)
      ?.context?.species;
    return sp === 1 || sp === 2 || sp === 3 || sp === 4 || sp === 5 ? sp : null;
  } catch {
    return null;
  }
}

const ranked = (m: Map<string, number>) =>
  [...m]
    .map(([ruleId, count]) => ({ ruleId, count }))
    .sort((a, b) => b.count - a.count || a.ruleId.localeCompare(b.ruleId));

const add = (m: Map<string, number>, r: Record<string, number>) => {
  for (const [k, n] of Object.entries(r)) m.set(k, (m.get(k) ?? 0) + n);
};

export function progress(
  work: readonly WorkRecord[],
  attempts: readonly AttemptRecord[] = [],
  submissions: readonly SubmissionRecord[] = [],
): Progress {
  const counts = new Map<string, number>();
  for (const w of [...work, ...attempts]) add(counts, w.seen);

  const byKey = new Map<string, { current: WorkRecord | null; past: AttemptRecord[] }>();
  for (const w of work) byKey.set(w.key, { current: w, past: [] });
  for (const a of attempts) {
    const e = byKey.get(a.key) ?? { current: null, past: [] };
    e.past.push(a);
    byKey.set(a.key, e);
  }
  const exercises: ExerciseHistory[] = [];
  for (const [key, { current, past }] of byKey) {
    const all = [...past, ...(current && touched(current) ? [current] : [])];
    if (all.length === 0) continue;
    const errors = new Map<string, number>();
    for (const w of all) add(errors, w.errors ?? {});
    const subs = submissions.filter((s) => s.key === key);
    const latest = current ?? past[past.length - 1];
    exercises.push({
      key,
      title: latest?.title ?? key,
      species: latest?.kind === "cantus" ? null : speciesOf(latest?.score),
      attempts: all.length,
      completions: all.filter((w) => w.completedAt).length,
      done: Boolean(latest?.completedAt),
      errors: ranked(errors),
      hints: all.reduce((n, w) => n + w.hints, 0),
      submissions: subs.length,
      correctSubmissions: subs.filter((s) => s.correct).length,
      lastActive:
        all
          .map((w) => w.updatedAt)
          .sort()
          .at(-1) ?? "",
    });
  }
  exercises.sort((a, b) => b.lastActive.localeCompare(a.lastActive));

  const completed = [...work, ...attempts]
    .flatMap((w) =>
      w.completedAt ? [{ key: w.key, title: w.title, at: w.completedAt, hints: w.hints }] : [],
    )
    .sort((a, b) => b.at.localeCompare(a.at));
  return {
    started: exercises.length,
    completed,
    rules: ranked(counts),
    hints: [...work, ...attempts].reduce((n, w) => n + w.hints, 0),
    exercises,
  };
}
