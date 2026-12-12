/**
 * What Punctus keeps on the device (data model §8; architecture §7). Every record carries a
 * schema version; older records are migrated when they are read, and a record from a newer
 * Punctus is left alone rather than misread.
 */
import type { Finding } from "../counterpoint/types";
import { DEFAULT_PROFILE, PROFILES } from "../counterpoint/profiles";
import { DEFAULT_SOUND, readSound, type Sound } from "../audio/sound";
import { cleanChanges, type Value } from "../counterpoint/settings";

export const RECORD_VERSION = 2;

export type Mode = "guided" | "traditional";
export type Theme = "system" | "light" | "dark";
export type Motion = "system" | "reduce" | "full";
export type TextSize = "normal" | "large" | "larger";
export type Kind = "above" | "below" | "spot" | "cantus" | "elaborate" | "reduce";

/** Settings a teacher's class link sets (mvp-plan M8). */
export interface ClassSettings {
  /** A name for the class, shown to the student. */
  title: string;
  profileId: string;
  mode: Mode;
  /** Library cantus ids for the class; empty means any exercise. */
  exercises: string[];
}

export interface Settings {
  schemaVersion: number;
  profileId: string;
  mode: Mode;
  overlays: { intervals: boolean; motion: boolean };
  theme: Theme;
  motion: Motion;
  textSize: TextSize;
  /** The sound all music plays with. */
  sound: Sound;
  class: ClassSettings | null;
  /**
   * The student's own rule changes (the rule selector), kept per profile they start from, so
   * switching profiles and back keeps them. Only settings where the books disagree; only values
   * that differ from that profile's.
   */
  ruleChanges: Record<string, Record<string, Value>>;
}

export const DEFAULT_SETTINGS: Settings = {
  schemaVersion: RECORD_VERSION,
  profileId: DEFAULT_PROFILE.id,
  mode: "guided",
  overlays: { intervals: false, motion: false },
  theme: "system",
  motion: "system",
  textSize: "normal",
  sound: DEFAULT_SOUND,
  class: null,
  ruleChanges: {},
};

/** One exercise in progress or done, keyed by the exercise's score id. */
export interface WorkRecord {
  schemaVersion: number;
  key: string;
  /** How the picker was set when the exercise was opened, so reopening restores it. */
  kind: Kind;
  source: string;
  title: string;
  /** The score as JSON (model/serialise.ts), which carries its own schema version. */
  score: string;
  /** Spot the error: the finding to be found, and whether it has been. */
  answer: Finding | null;
  spotted: boolean;
  note: string | null;
  /** Hint levels opened. Recorded, never penalised (Brief §15). */
  hints: number;
  /** Rules met while working, counted once per distinct finding. */
  seen: Record<string, number>;
  /** The finding ids already counted in `seen`. */
  seenIds: string[];
  /** The errors among them, by rule: what the student got wrong (schema 2). */
  errors: Record<string, number>;
  startedAt: string;
  updatedAt: string;
  /** When the exercise was first complete with no error. */
  completedAt: string | null;
}

/** A traditional-mode submission: the findings at that moment (data model §8). */
export interface SubmissionRecord {
  schemaVersion: number;
  id?: number;
  key: string;
  at: string;
  correct: boolean;
  findings: Record<string, number>;
  hints: number;
}

type Raw = Record<string, unknown>;
export type RecordMigration = (raw: Raw) => Raw;

/** Upgrades for every record type, keyed by the version each upgrades from. */
export const RECORD_MIGRATIONS: Readonly<Record<number, RecordMigration>> = {
  // 1 → 2: work records count errors separately (the rules met did not say which were errors)
  1: (r) => ("seen" in r && !("errors" in r) ? { ...r, errors: {} } : r),
};

/** One finished or abandoned attempt, kept when the student starts the exercise again. */
export interface AttemptRecord extends WorkRecord {
  id?: number;
  archivedAt: string;
}

/**
 * Brings a stored record up to the current version, or returns null if it cannot be read
 * (from a newer Punctus, or damaged). Keyed by the version each migration upgrades from.
 */
export function migrateRecord(
  raw: unknown,
  migrations: Readonly<Record<number, RecordMigration>> = RECORD_MIGRATIONS,
  target = RECORD_VERSION,
): Raw | null {
  if (typeof raw !== "object" || raw === null) return null;
  let out = raw as Raw;
  let v = out.schemaVersion;
  if (typeof v !== "number" || !Number.isInteger(v) || v < 1 || v > target) return null;
  while (v < target) {
    const m = migrations[v];
    if (!m) return null;
    out = { ...m(out), schemaVersion: v + 1 };
    v += 1;
  }
  return out;
}

const pick = <T extends string>(x: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(x as T) ? (x as T) : fallback;

/** Settings from storage, with anything missing or unknown replaced by the default. */
export function readSettings(raw: unknown): Settings {
  const r = migrateRecord(raw);
  if (!r) return DEFAULT_SETTINGS;
  const d = DEFAULT_SETTINGS;
  const ov = (r.overlays ?? {}) as Raw;
  return {
    schemaVersion: RECORD_VERSION,
    profileId: typeof r.profileId === "string" && PROFILES[r.profileId] ? r.profileId : d.profileId,
    mode: pick(r.mode, ["guided", "traditional"], d.mode),
    overlays: { intervals: ov.intervals === true, motion: ov.motion === true },
    theme: pick(r.theme, ["system", "light", "dark"], d.theme),
    motion: pick(r.motion, ["system", "reduce", "full"], d.motion),
    textSize: pick(r.textSize, ["normal", "large", "larger"], d.textSize),
    sound: readSound(r.sound),
    class: readClass(r.class),
    ruleChanges: readRuleChanges(r.ruleChanges),
  };
}

/** Rule changes from storage: unknown profiles, settings and values are dropped. */
export function readRuleChanges(raw: unknown): Record<string, Record<string, Value>> {
  const out: Record<string, Record<string, Value>> = {};
  if (typeof raw !== "object" || raw === null) return out;
  for (const [id, changes] of Object.entries(raw)) {
    if (!PROFILES[id]) continue;
    const c = cleanChanges(id, changes);
    if (Object.keys(c).length) out[id] = c;
  }
  return out;
}

export function readClass(raw: unknown): ClassSettings | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Raw;
  if (typeof r.profileId !== "string" || !PROFILES[r.profileId]) return null;
  return {
    title: typeof r.title === "string" ? r.title.slice(0, 80) : "",
    profileId: r.profileId,
    mode: pick(r.mode, ["guided", "traditional"], "guided"),
    exercises: Array.isArray(r.exercises)
      ? r.exercises.filter((x): x is string => typeof x === "string").slice(0, 100)
      : [],
  };
}

export function readWork(raw: unknown): WorkRecord | null {
  const r = migrateRecord(raw);
  if (!r || typeof r.key !== "string" || typeof r.score !== "string") return null;
  return r as unknown as WorkRecord;
}

export function readAttempt(raw: unknown): AttemptRecord | null {
  const w = readWork(raw);
  return w && typeof (w as Partial<AttemptRecord>).archivedAt === "string"
    ? (w as AttemptRecord)
    : null;
}

/** Whether the student did anything in this attempt (a note, a hint, a finding). */
export function touched(w: WorkRecord): boolean {
  if (w.completedAt || w.hints > 0 || w.seenIds.length > 0 || Object.keys(w.seen).length > 0)
    return true;
  try {
    const s = JSON.parse(w.score) as {
      voices?: { editable?: boolean; events?: { kind?: string; locked?: boolean }[] }[];
    };
    return (s.voices ?? []).some(
      (v) => v.editable && (v.events ?? []).some((e) => e.kind === "note" && !e.locked),
    );
  } catch {
    return false;
  }
}

/**
 * Counts the rules behind findings not met before in this exercise. Only errors, warnings and
 * suggestions count; a finding that stays on screen across edits is counted once.
 */
export function noteSeen(
  w: WorkRecord,
  findings: readonly Pick<Finding, "id" | "ruleId" | "severity">[],
): WorkRecord {
  const ids = new Set(w.seenIds);
  let seen = w.seen;
  let errors = w.errors;
  for (const f of findings) {
    if (f.severity === "info" || ids.has(f.id)) continue;
    ids.add(f.id);
    seen = { ...seen, [f.ruleId]: (seen[f.ruleId] ?? 0) + 1 };
    if (f.severity === "error") errors = { ...errors, [f.ruleId]: (errors[f.ruleId] ?? 0) + 1 };
  }
  return seen === w.seen ? w : { ...w, seen, errors, seenIds: [...ids].slice(-500) };
}
