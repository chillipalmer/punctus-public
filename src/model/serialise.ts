/**
 * JSON (de)serialisation with a schema version and migrations (data model D9, §8).
 * Loading checks the shape, migrates to the current version, then checks the invariants.
 */
import { isAlter, isStep } from "../music/pitch";
import { isReduced } from "../music/rational";
import { checkInvariants, type Violation } from "./invariants";
import { SCHEMA_VERSION, type Score } from "./types";

/** Upgrades a raw object from version `from` to `from + 1`. */
export type Migration = (raw: Record<string, unknown>) => Record<string, unknown>;

/** Keyed by the version they upgrade from. Empty until schema version 2 exists. */
export const MIGRATIONS: Readonly<Record<number, Migration>> = {};

export type LoadError =
  | { kind: "json"; message: string }
  | { kind: "version"; message: string }
  | { kind: "shape"; message: string; path: string }
  | { kind: "invariant"; violations: Violation[] };

export type Loaded = { ok: true; score: Score } | { ok: false; error: LoadError };

export const serialise = (score: Score): string => JSON.stringify(score);

const isObj = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);

export function migrate(
  raw: Record<string, unknown>,
  migrations: Readonly<Record<number, Migration>> = MIGRATIONS,
  target = SCHEMA_VERSION,
): Record<string, unknown> {
  let v = raw.schemaVersion;
  if (typeof v !== "number" || !Number.isInteger(v) || v < 1)
    throw new Error(`Bad schemaVersion: ${String(v)}`);
  if (v > target)
    throw new Error(`Score is from a newer Punctus (schema ${v}, this build reads ${target})`);
  let out = raw;
  while (v < target) {
    const m = migrations[v];
    if (!m) throw new Error(`No migration from schema ${v}`);
    out = { ...m(out), schemaVersion: v + 1 };
    v += 1;
  }
  return out;
}

/** Checks the parts of the shape that the engine relies on. Returns the first problem found. */
function shapeError(s: Record<string, unknown>): { path: string; message: string } | null {
  const rational = (x: unknown) =>
    isObj(x) && typeof x.n === "number" && typeof x.d === "number" && isReduced({ n: x.n, d: x.d });
  const pitch = (x: unknown) =>
    isObj(x) &&
    typeof x.step === "string" &&
    isStep(x.step) &&
    typeof x.alter === "number" &&
    isAlter(x.alter) &&
    Number.isInteger(x.octave);
  for (const k of ["id", "title", "createdAt", "modifiedAt"]) {
    if (typeof s[k] !== "string") return { path: k, message: "expected a string" };
  }
  if (!isObj(s.frame) || !["mode", "key", "none"].includes(String(s.frame.kind)))
    return { path: "frame", message: "bad tonal frame" };
  if (!isObj(s.metre) || !rational(s.metre.beatUnit))
    return { path: "metre", message: "bad metre" };
  if (!isObj(s.profile) || typeof s.profile.id !== "string")
    return { path: "profile", message: "bad profile reference" };
  if (!Array.isArray(s.tempi) || s.tempi.length === 0)
    return { path: "tempi", message: "needs at least one tempo" };
  if (!Array.isArray(s.voices)) return { path: "voices", message: "expected an array" };
  for (const [vi, v] of s.voices.entries()) {
    const at = `voices[${vi}]`;
    if (!isObj(v) || typeof v.id !== "string" || !Array.isArray(v.events))
      return { path: at, message: "bad voice" };
    if (!isObj(v.range) || !pitch(v.range.low) || !pitch(v.range.high))
      return { path: `${at}.range`, message: "bad range" };
    for (const [ei, e] of v.events.entries()) {
      const p = `${at}.events[${ei}]`;
      if (!isObj(e) || typeof e.id !== "string") return { path: p, message: "bad event" };
      if (!rational(e.onset) || !rational(e.duration))
        return { path: p, message: "bad onset or duration" };
      if (typeof e.locked !== "boolean")
        return { path: `${p}.locked`, message: "expected a boolean" };
      if (e.kind === "note") {
        if (!pitch(e.pitch)) return { path: `${p}.pitch`, message: "bad pitch" };
        if (typeof e.tieToNext !== "boolean")
          return { path: `${p}.tieToNext`, message: "expected a boolean" };
      } else if (e.kind !== "rest" && e.kind !== "slot")
        return { path: `${p}.kind`, message: "unknown event kind" };
    }
  }
  return null;
}

export function deserialise(
  json: string,
  migrations: Readonly<Record<number, Migration>> = MIGRATIONS,
): Loaded {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch (e) {
    return { ok: false, error: { kind: "json", message: (e as Error).message } };
  }
  if (!isObj(raw))
    return { ok: false, error: { kind: "shape", path: "", message: "expected an object" } };
  let migrated: Record<string, unknown>;
  try {
    migrated = migrate(raw, migrations);
  } catch (e) {
    return { ok: false, error: { kind: "version", message: (e as Error).message } };
  }
  const bad = shapeError(migrated);
  if (bad) return { ok: false, error: { kind: "shape", ...bad } };
  const score = migrated as unknown as Score;
  const violations = checkInvariants(score);
  if (violations.length > 0) return { ok: false, error: { kind: "invariant", violations } };
  return { ok: true, score };
}
