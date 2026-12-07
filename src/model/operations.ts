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
  /** Several operations as one step, undone together (a correction that changes two notes). */
  | { type: "group"; ops: readonly Op[] };

type SingleOp = Exclude<Op, { type: "group" }>;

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
