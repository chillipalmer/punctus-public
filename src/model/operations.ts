/**
 * Score operations (data model §7). Each is pure, returns a new score plus its inverse, or
 * an explicit rejection. Operations are data so they can be logged, replayed and undone.
 */
import { isAlter, respell as respellPitch, stepBy, type Alter, type Pitch } from "../music/pitch";
import { checkInvariants, type Violation } from "./invariants";
import type { MusicEvent, NoteRef, Score } from "./types";

export type Op =
  | { type: "setPitch"; ref: NoteRef; pitch: Pitch }
  | { type: "setAlter"; ref: NoteRef; alter: Alter }
  | { type: "respell"; ref: NoteRef }
  | { type: "stepBy"; ref: NoteRef; steps: number }
  | { type: "clear"; ref: NoteRef }
  | { type: "toggleTie"; ref: NoteRef }
  /** Puts an event back exactly as it was. The inverse of every single-event operation. */
  | { type: "restore"; ref: NoteRef; event: MusicEvent }
  /**
   * The student's own chord on a beat (rulebook-tonal.md T.PIN): a "label" annotation from the
   * user on the cantus note, or none. Allowed on the locked cantus: it changes no note.
   */
  | { type: "pin"; ref: NoteRef; label: string | null }
  /** Several operations as one step, undone together (a correction that changes two notes). */
  | { type: "group"; ops: readonly Op[] }
  /**
   * Replaces `deleteCount` events of a voice from index `start` with `events` (a change of
   * rhythm in fifth species). The voice must stay contiguous and as long as before.
   */
  | {
      type: "splice";
      voiceId: string;
      start: number;
      deleteCount: number;
      events: readonly MusicEvent[];
    };

type SingleOp = Exclude<Op, { type: "group" } | { type: "splice" } | { type: "pin" }>;

export type Rejection =
  | { reason: "not-found"; ref: NoteRef }
  | { reason: "locked"; ref: NoteRef }
  | { reason: "not-a-note"; ref: NoteRef }
  | { reason: "no-spelling"; ref: NoteRef }
  | { reason: "invariant"; violations: Violation[] };

export type Result = { ok: true; score: Score; inverse: Op } | { ok: false; rejection: Rejection };

export interface ApplyOptions {
  /** Exercise setup and import may write locked material (invariant 3). */
  setup?: boolean;
}

const reject = (rejection: Rejection): Result => ({ ok: false, rejection });

function locate(score: Score, ref: NoteRef): { vi: number; ei: number } | null {
  const vi = score.voices.findIndex((v) => v.id === ref.voiceId);
  const ei = vi < 0 ? -1 : (score.voices[vi]?.events.findIndex((e) => e.id === ref.eventId) ?? -1);
  return ei < 0 ? null : { vi, ei };
}

/** Computes the replacement event, or a rejection. Never sees locked events. */
function replacement(score: Score, op: SingleOp, old: MusicEvent): MusicEvent | Rejection {
  const { ref } = op;
  const base = { id: old.id, onset: old.onset, duration: old.duration, locked: old.locked };
  const ann = old.annotations ? { annotations: old.annotations } : {};
  switch (op.type) {
    case "restore":
      return op.event;
    case "setPitch":
      return {
        ...base,
        ...ann,
        kind: "note",
        pitch: op.pitch,
        tieToNext: old.kind === "note" && old.tieToNext,
      };
    case "clear":
      return score.context ? { ...base, ...ann, kind: "slot" } : { ...base, ...ann, kind: "rest" };
    default: {
      if (old.kind !== "note") return { reason: "not-a-note", ref };
      switch (op.type) {
        case "setAlter":
          return { ...old, pitch: { ...old.pitch, alter: op.alter } };
        case "respell": {
          const p = respellPitch(old.pitch);
          return p ? { ...old, pitch: p } : { reason: "no-spelling", ref };
        }
        case "stepBy":
          return { ...old, pitch: stepBy(old.pitch, op.steps) };
        case "toggleTie":
          return { ...old, tieToNext: !old.tieToNext };
      }
    }
  }
}

export function apply(score: Score, op: Op, options: ApplyOptions = {}): Result {
  if (op.type === "group") {
    let current = score;
    const inverses: Op[] = [];
    for (const o of op.ops) {
      const r = apply(current, o, options);
      if (!r.ok) return r;
      current = r.score;
      inverses.unshift(r.inverse);
    }
    return { ok: true, score: current, inverse: { type: "group", ops: inverses } };
  }
  if (op.type === "splice") return applySplice(score, op, options);
  if (op.type === "pin") return applyPin(score, op);
  const at = locate(score, op.ref);
  if (!at) return reject({ reason: "not-found", ref: op.ref });
  const voice = score.voices[at.vi];
  const old = voice?.events[at.ei];
  if (!voice || !old) return reject({ reason: "not-found", ref: op.ref });
  if (!options.setup && (old.locked || !voice.editable)) {
    return reject({ reason: "locked", ref: op.ref });
  }
  if (op.type === "setAlter" && !isAlter(op.alter))
    return reject({ reason: "no-spelling", ref: op.ref });

  const next = replacement(score, op, old);
  if ("reason" in next) return reject(next);
  if (next.id !== old.id) return reject({ reason: "not-found", ref: op.ref });

  const events = voice.events.slice();
  events[at.ei] = next;
  const voices = score.voices.slice();
  voices[at.vi] = { ...voice, events };
  const out: Score = { ...score, voices };

  const violations = checkInvariants(out);
  if (violations.length > 0) return reject({ reason: "invariant", violations });
  return { ok: true, score: out, inverse: { type: "restore", ref: op.ref, event: old } };
}

const isPin = (a: { kind: string; source: string }) => a.kind === "label" && a.source === "user";

/** The pinned numeral on an event, if any. */
export function pinOf(e: MusicEvent): string | null {
  return e.annotations?.find(isPin)?.value ?? null;
}

function applyPin(score: Score, op: Extract<Op, { type: "pin" }>): Result {
  const at = locate(score, op.ref);
  const voice = at ? score.voices[at.vi] : undefined;
  const old = voice && at ? voice.events[at.ei] : undefined;
  if (!at || !voice || !old) return reject({ reason: "not-found", ref: op.ref });
  const rest = (old.annotations ?? []).filter((a) => !isPin(a));
  const annotations = op.label
    ? [...rest, { kind: "label" as const, value: op.label, source: "user" as const }]
    : rest;
  const { annotations: _drop, ...bare } = old;
  void _drop;
  const next: MusicEvent = annotations.length ? { ...bare, annotations } : bare;
  const events = voice.events.slice();
  events[at.ei] = next;
  const voices = score.voices.slice();
  voices[at.vi] = { ...voice, events };
  return {
    ok: true,
    score: { ...score, voices },
    inverse: { type: "pin", ref: op.ref, label: pinOf(old) },
  };
}

function applySplice(
  score: Score,
  op: Extract<Op, { type: "splice" }>,
  options: ApplyOptions,
): Result {
  const vi = score.voices.findIndex((v) => v.id === op.voiceId);
  const voice = score.voices[vi];
  const ref = { voiceId: op.voiceId, eventId: op.events[0]?.id ?? "" };
  if (!voice || op.start < 0 || op.start + op.deleteCount > voice.events.length)
    return reject({ reason: "not-found", ref });
  const removed = voice.events.slice(op.start, op.start + op.deleteCount);
  if (!options.setup && (!voice.editable || removed.some((e) => e.locked)))
    return reject({ reason: "locked", ref });
  const events = voice.events.slice();
  events.splice(op.start, op.deleteCount, ...op.events);
  const voices = score.voices.slice();
  voices[vi] = { ...voice, events };
  const out: Score = { ...score, voices };
  const violations = checkInvariants(out);
  if (violations.length > 0) return reject({ reason: "invariant", violations });
  return {
    ok: true,
    score: out,
    inverse: {
      type: "splice",
      voiceId: op.voiceId,
      start: op.start,
      deleteCount: op.events.length,
      events: removed,
    },
  };
}

/** Undo and redo as two stacks of inverses (data model §7). */
export interface History {
  readonly undo: readonly Op[];
  readonly redo: readonly Op[];
}
export const emptyHistory: History = { undo: [], redo: [] };

export function commit(
  score: Score,
  history: History,
  op: Op,
): { score: Score; history: History } | Rejection {
  const r = apply(score, op);
  if (!r.ok) return r.rejection;
  return { score: r.score, history: { undo: [...history.undo, r.inverse], redo: [] } };
}

function travel(score: Score, from: readonly Op[], to: readonly Op[]) {
  const op = from[from.length - 1];
  if (!op) return null;
  const r = apply(score, op, { setup: true });
  if (!r.ok) throw new Error(`History is out of step with the score: ${r.rejection.reason}`);
  return { score: r.score, from: from.slice(0, -1), to: [...to, r.inverse] };
}

export function undo(score: Score, h: History): { score: Score; history: History } | null {
  const t = travel(score, h.undo, h.redo);
  return t && { score: t.score, history: { undo: t.from, redo: t.to } };
}

export function redo(score: Score, h: History): { score: Score; history: History } | null {
  const t = travel(score, h.redo, h.undo);
  return t && { score: t.score, history: { undo: t.to, redo: t.from } };
}
