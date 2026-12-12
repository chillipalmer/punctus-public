/**
 * The editor (architecture.md §6): a small command set that every input device shares. Pointer,
 * keyboard and (later) MIDI input become these commands; each edit becomes one model operation,
 * so undo, redo and autosave see the same thing whatever the device. Pure: no DOM here.
 */
import { syncTiming } from "../model/syncTiming";
import {
  apply,
  commit,
  emptyHistory,
  redo,
  undo,
  type History,
  type Op,
  type Rejection,
} from "../model/operations";
import type { MusicEvent, NoteRef, ProfileRef, Score, Voice } from "../model/types";
import { id5 } from "../model/fixtureLoader";
import { add, mul, rat } from "../music/rational";
import { pulseGrid } from "../model/dividedLoader";
import { isAlter, midi, pitch, stepBy, type Pitch, type Step } from "../music/pitch";
import { keySignature } from "../music/scales";
import { isThird } from "../model/ternary";

export interface EditorState {
  score: Score;
  history: History;
  selection: NoteRef | null;
  /** Feedback for the last command that could not be done (shown and announced). */
  notice: string | null;
}

export type Command =
  | { type: "load"; score: Score }
  /** The rules the score is checked with (Settings). Not an edit, so not undone. */
  | { type: "set-profile"; profile: ProfileRef }
  | { type: "select"; ref: NoteRef | null }
  | { type: "move-selection"; delta: number }
  | { type: "set-pitch"; ref: NoteRef; pitch: Pitch }
  /** Several notes at once, undone as one step (applying a correction). */
  | { type: "set-pitches"; changes: readonly { ref: NoteRef; pitch: Pitch }[] }
  | { type: "letter"; step: Step }
  | { type: "step"; delta: number }
  | { type: "chromatic"; delta: 1 | -1 }
  /** The ♯ and ♭ buttons: apply the accidental, or return to natural if it is already there. */
  | { type: "accidental"; alter: 1 | -1 }
  | { type: "clear" }
  /** Second species: the opening half rest, or back to a note, on the first half of bar 1. */
  | { type: "toggle-rest" }
  /** Fourth and fifth species: tie the note over the bar line, or strike it again. */
  | { type: "toggle-tie" }
  /** Fifth species: the selected note's value, in eighths of a bar (8, 6, 4, 2 or 1). */
  | { type: "set-duration"; eighths: number }
  /** Divided activity: the selected note's value, in pulses of the exercise's grid. */
  | { type: "set-pulses"; pulses: number }
  /**
   * Mixed figures (rulebook-tonal-mixed.md): divide the selected note's beat by these weights,
   * which add up to 1, 2, 3 or 4 ([2, 1, 1] is an eighth and two sixteenths in a quarter beat).
   */
  | { type: "set-figure"; weights: readonly number[] }
  /** Divided activity: select the other voice's note sounding at the same moment. */
  | { type: "switch-voice" }
  /** A tonal exercise: pin a chord on a beat (the cantus note's ref), or unpin it with null. */
  | { type: "pin"; ref: NoteRef; label: string | null }
  | { type: "undo" }
  | { type: "redo" };

export const initialState = (score: Score): EditorState => ({
  score,
  history: emptyHistory,
  selection: firstEditable(score),
  notice: null,
});

const editableVoices = (s: Score): Voice[] => s.voices.filter((v) => v.editable);

function firstEditable(score: Score): NoteRef | null {
  for (const v of editableVoices(score)) {
    const e =
      v.events.find((x) => !x.locked && x.kind === "slot") ?? v.events.find((x) => !x.locked);
    if (e) return { voiceId: v.id, eventId: e.id };
  }
  return null;
}

export function locate(
  score: Score,
  ref: NoteRef,
): { voice: Voice; index: number; event: MusicEvent } | null {
  const voice = score.voices.find((v) => v.id === ref.voiceId);
  const index = voice ? voice.events.findIndex((e) => e.id === ref.eventId) : -1;
  const event = voice?.events[index];
  return voice && event ? { voice, index, event } : null;
}

/** The pitch an entry is measured from: the note itself, else the nearest note in the voice, else mid-range. */
function referencePitch(voice: Voice, index: number): Pitch {
  for (let d = 0; d < voice.events.length; d++) {
    for (const k of [index - d, index + d]) {
      const e = voice.events[k];
      if (e?.kind === "note") return e.pitch;
    }
  }
  const mid = Math.round((midi(voice.range.low) + midi(voice.range.high)) / 2);
  let p = voice.range.low;
  while (midi(stepBy(p, 1)) <= mid) p = stepBy(p, 1);
  return p;
}

/** The pitch with this letter nearest to `ref`, spelled as the signature spells it, kept inside the voice's range when possible. */
export function nearestWithLetter(step: Step, ref: Pitch, voice: Voice, score: Score): Pitch {
  const alter = keySignature(score.frame)[step];
  const options = [-1, 0, 1].map((o) => pitch(step, alter, ref.octave + o));
  const inRange = options.filter(
    (p) => midi(p) >= midi(voice.range.low) && midi(p) <= midi(voice.range.high),
  );
  const pool = inRange.length ? inRange : options;
  return pool.reduce((a, b) =>
    Math.abs(midi(b) - midi(ref)) < Math.abs(midi(a) - midi(ref)) ? b : a,
  );
}

const REASONS: Record<Rejection["reason"], string> = {
  "not-found": "That note no longer exists.",
  locked: "The cantus is given and cannot be changed.",
  "not-a-note": "There is no note here yet. Type a letter or use the arrow keys to enter one.",
  "no-spelling": "That spelling is not available.",
  invariant: "That change would break the score's structure.",
};

function run(state: EditorState, op: Op): EditorState {
  const c = commit(state.score, state.history, op);
  if ("reason" in c) return { ...state, notice: REASONS[c.reason] };
  return { ...state, score: c.score, history: c.history, notice: null };
}

const fourth = (score: Score) => score.context?.species === 4;
const fifth = (score: Score) => score.context?.species === 5;
/** Divided activity (rulebook-tonal-divided.md): both voices on a pulse grid. */
const divided = (score: Score) => score.context?.basis !== undefined;
/** Three voices, one moving in species 2-5 (rulebook-three-voice-species.md): its voice. */
const movingId = (score: Score) => score.context?.movingVoiceId;
/** Species whose pitch edits keep ties right (see edit4); in three voices the second and third
 * species may tie into the cadence (Fux Figs.121-123). */
const tied = (score: Score) =>
  fourth(score) || fifth(score) || divided(score) || movingId(score) !== undefined;
const refOf = (voice: Voice, e: MusicEvent): NoteRef => ({ voiceId: voice.id, eventId: e.id });

/**
 * Fourth species: one operation that writes these pitches (null clears) and keeps the ties
 * right. A tied second half carries its tie: the note it is tied to follows it. Changing a
 * tied-over note strikes it afresh, so its tie is broken. A second half entered before an empty
 * downbeat is tied over into it, since that is what the species writes.
 */
function edit4(score: Score, changes: readonly { ref: NoteRef; pitch: Pitch | null }[]): Op {
  // fifth species ties only where the student asks for one; with several moving voices (the
  // species combined) only the ligatures carry their ties
  const mvId = movingId(score);
  const combined = !!score.context?.quartersVoiceId;
  const { onBeat, tieTarget } = syncTiming(score);
  const pre: Op[] = [];
  const mid: Op[] = [];
  const post: Op[] = [];
  const touched = new Set(changes.map((c) => c.ref.eventId));
  for (const c of changes) {
    const at = locate(score, c.ref);
    if (!at) continue;
    const { voice, index, event } = at;
    const autoCarry = fourth(score) && (!combined || voice.id === mvId);
    const prev = voice.events[index - 1];
    const next = voice.events[index + 1];
    if (prev?.kind === "note" && prev.tieToNext && !touched.has(prev.id))
      pre.push({ type: "toggleTie", ref: refOf(voice, prev) });
    if (c.pitch === null) {
      if (event.kind === "note" && event.tieToNext) pre.push({ type: "toggleTie", ref: c.ref });
      mid.push({ type: "clear", ref: c.ref });
      continue;
    }
    mid.push({ type: "setPitch", ref: c.ref, pitch: c.pitch });
    const carry =
      next &&
      !touched.has(next.id) &&
      ((event.kind === "note" && event.tieToNext) ||
        (autoCarry && !onBeat(event) && next.kind === "slot" && tieTarget(next) && !next.locked));
    if (event.kind === "note" && event.tieToNext) pre.push({ type: "toggleTie", ref: c.ref });
    if (carry && next) {
      mid.push({ type: "setPitch", ref: refOf(voice, next), pitch: c.pitch });
      post.push({ type: "toggleTie", ref: c.ref });
    } else if (
      autoCarry &&
      next?.kind === "note" &&
      !touched.has(next.id) &&
      !onBeat(event) &&
      tieTarget(next) &&
      !next.locked &&
      midi(next.pitch) === midi(c.pitch) &&
      next.pitch.step === c.pitch.step
    )
      // a second half entered with the pitch of the downbeat already written after it is tied
      // over into it, as when the downbeat is empty: the species does not strike a note again
      post.push({ type: "toggleTie", ref: c.ref });
  }
  return { type: "group", ops: [...pre, ...mid, ...post] };
}

/** Writes pitches as one undoable step; in fourth and fifth species the ties follow (see edit4). */
function write(state: EditorState, changes: readonly { ref: NoteRef; pitch: Pitch | null }[]) {
  if (tied(state.score)) return run(state, edit4(state.score, changes));
  const ops: Op[] = changes.map((c) =>
    c.pitch === null
      ? { type: "clear", ref: c.ref }
      : { type: "setPitch", ref: c.ref, pitch: c.pitch },
  );
  return run(state, ops.length === 1 && ops[0] ? ops[0] : { type: "group", ops });
}

function canEdit(state: EditorState, ref: NoteRef): string | null {
  const at = locate(state.score, ref);
  if (!at) return REASONS["not-found"];
  if (at.voice.editable && at.event.locked && at.voice.role === "counterpoint")
    return "This note of the frame is given and cannot be changed.";
  if (!at.voice.editable || at.event.locked) return REASONS.locked;
  return null;
}

export function reduce(state: EditorState, cmd: Command): EditorState {
  switch (cmd.type) {
    case "load":
      return initialState(cmd.score);
    case "set-profile":
      return { ...state, score: { ...state.score, profile: cmd.profile } };
    case "pin":
      return run(state, { type: "pin", ref: cmd.ref, label: cmd.label });
    case "select": {
      if (cmd.ref === null) return { ...state, selection: null, notice: null };
      const why = canEdit(state, cmd.ref);
      return why ? { ...state, notice: why } : { ...state, selection: cmd.ref, notice: null };
    }
    case "switch-voice": {
      const sel = state.selection && locate(state.score, state.selection);
      // the next voice being written, round in order (three voices: upper, middle, lower)
      const ed = editableVoices(state.score);
      const at = ed.findIndex((v) => v.id === sel?.voice.id);
      const other = ed.length > 1 ? ed[(at + 1) % ed.length] : undefined;
      if (!sel || !other) return { ...state, notice: "There is no other voice to edit." };
      const t = sel.event.onset.n / sel.event.onset.d;
      const e =
        [...other.events].reverse().find((x) => x.onset.n / x.onset.d <= t + 1e-9) ??
        other.events[0];
      return e
        ? { ...state, selection: { voiceId: other.id, eventId: e.id }, notice: null }
        : state;
    }
    case "move-selection": {
      if (!state.selection) return { ...state, selection: firstEditable(state.score) };
      const at = locate(state.score, state.selection);
      if (!at) return state;
      const next =
        at.voice.events[Math.max(0, Math.min(at.voice.events.length - 1, at.index + cmd.delta))];
      return next
        ? { ...state, selection: { voiceId: at.voice.id, eventId: next.id }, notice: null }
        : state;
    }
    case "set-pitch": {
      const at = locate(state.score, cmd.ref);
      if (
        at?.event.kind === "note" &&
        midi(at.event.pitch) === midi(cmd.pitch) &&
        at.event.pitch.step === cmd.pitch.step
      ) {
        return { ...state, selection: cmd.ref, notice: null };
      }
      return { ...write(state, [{ ref: cmd.ref, pitch: cmd.pitch }]), selection: cmd.ref };
    }
    case "set-pitches": {
      const first = cmd.changes[0];
      if (!first) return state;
      return {
        ...(tied(state.score)
          ? write(state, cmd.changes)
          : run(state, {
              type: "group",
              ops: cmd.changes.map((c) => ({ type: "setPitch", ref: c.ref, pitch: c.pitch })),
            })),
        selection: first.ref,
      };
    }
    case "undo":
    case "redo": {
      const r = (cmd.type === "undo" ? undo : redo)(state.score, state.history);
      if (!r)
        return { ...state, notice: cmd.type === "undo" ? "Nothing to undo." : "Nothing to redo." };
      return { ...state, score: r.score, history: r.history, notice: null };
    }
    default:
      break;
  }

  // the rest act on the selected note
  const ref = state.selection;
  if (!ref) return { ...state, notice: "Select a bar of the counterpoint first." };
  const why = canEdit(state, ref);
  if (why) return { ...state, notice: why };
  const at = locate(state.score, ref);
  if (!at) return state;
  const { voice, index, event } = at;

  // three voices with one moving: values, ties and rests belong to the moving voice
  const mvId = movingId(state.score);
  // four voices, ligatures and florid: a whole note may be divided into two halves (Fux
  // pp.129-130, p.136; rulebook-four-voice.md §8.2)
  if (mvId && voice.id !== mvId && cmd.type === "set-duration" && divisible(state.score, voice))
    return divideWhole(state, voice, index, cmd.eighths);
  // four voices, the species combined (Fig.204): the half notes and the quarters keep their
  // values, but may rest at the start or tie like the ligatures
  const ex = state.score.context;
  if (ex?.quartersVoiceId && (voice.id === ex.halvesVoiceId || voice.id === ex.quartersVoiceId)) {
    if (cmd.type === "set-duration")
      return {
        ...state,
        notice: `This voice is in ${voice.id === ex.halvesVoiceId ? "half notes" : "quarters"}: its values are given.`,
      };
  } else if (
    mvId &&
    voice.id !== mvId &&
    (cmd.type === "toggle-tie" || cmd.type === "toggle-rest" || cmd.type === "set-duration")
  )
    return { ...state, notice: "This voice is in whole notes: one note in each bar." };

  switch (cmd.type) {
    case "letter":
      return write(state, [
        {
          ref,
          pitch: nearestWithLetter(cmd.step, referencePitch(voice, index), voice, state.score),
        },
      ]);
    case "step":
      if (event.kind !== "note")
        return write(state, [{ ref, pitch: referencePitch(voice, index) }]);
      if (tied(state.score)) return write(state, [{ ref, pitch: stepBy(event.pitch, cmd.delta) }]);
      return run(state, { type: "stepBy", ref, steps: cmd.delta });
    case "chromatic": {
      if (event.kind !== "note") return { ...state, notice: REASONS["not-a-note"] };
      const alter = event.pitch.alter + cmd.delta;
      if (!isAlter(alter) || Math.abs(alter) > 1) {
        return {
          ...state,
          notice: "Punctus writes at most one sharp or flat in a strict exercise.",
        };
      }
      if (tied(state.score)) return write(state, [{ ref, pitch: { ...event.pitch, alter } }]);
      return run(state, { type: "setAlter", ref, alter });
    }
    case "accidental": {
      if (event.kind !== "note") return { ...state, notice: REASONS["not-a-note"] };
      const alter = event.pitch.alter === cmd.alter ? 0 : cmd.alter;
      if (tied(state.score)) return write(state, [{ ref, pitch: { ...event.pitch, alter } }]);
      return run(state, { type: "setAlter", ref, alter });
    }
    case "clear":
      if (event.kind !== "note") return { ...state, notice: null };
      if (tied(state.score)) return write(state, [{ ref, pitch: null }]);
      return run(state, { type: "clear", ref });
    case "toggle-tie": {
      if (!tied(state.score))
        return { ...state, notice: "Ties belong to fourth and fifth species exercises." };
      if (mvId && (state.score.context?.species === 2 || state.score.context?.species === 3)) {
        // the ligature at the cadence (T3S.LIGATURE.PLACE judges where it goes)
        if (!syncTiming(state.score).onBeat(event) || index === 0)
          return { ...state, notice: "Tie into a downbeat: select the first note of a bar." };
      }
      const prev = voice.events[index - 1];
      const next = voice.events[index + 1];
      // on a downbeat: the tie into this note; on a second half: the tie out of it
      const { onBeat } = syncTiming(state.score);
      const [from, to] = onBeat(event) ? [prev, event] : [event, next];
      if (divided(state.score) && to && !onBeat(to))
        return {
          ...state,
          notice: "Inside a beat, make the note longer instead: choose its value.",
        };
      if (!from || !to || from.locked || to.locked || from.kind !== "note")
        return {
          ...state,
          notice: onBeat(event)
            ? "There is no note before this one to tie over."
            : "Enter this note first, then tie it over the bar line.",
        };
      if (from.tieToNext) return run(state, { type: "toggleTie", ref: refOf(voice, from) });
      return run(state, {
        type: "group",
        ops: [
          { type: "setPitch", ref: refOf(voice, to), pitch: from.pitch },
          { type: "toggleTie", ref: refOf(voice, from) },
        ],
      });
    }
    case "set-duration":
      return setDuration(state, voice, index, cmd.eighths);
    case "set-pulses":
      // in a mixed-figure exercise, a digit divides the beat into that many equal notes
      return state.score.context?.figures
        ? setFigure(
            state,
            voice,
            index,
            Array.from({ length: cmd.pulses }, () => 1),
          )
        : setPulses(state, voice, index, cmd.pulses);
    case "set-figure":
      return setFigure(state, voice, index, cmd.weights);
    case "toggle-rest": {
      if (divided(state.score)) {
        const { onBeat } = syncTiming(state.score);
        const firstBeat = voice.events.findIndex((e, k) => k > 0 && onBeat(e));
        const opening =
          index < (firstBeat < 0 ? voice.events.length : firstBeat) &&
          voice.events.slice(0, index).every((e) => e.kind === "rest") &&
          (event.kind !== "rest" || voice.events[index + 1]?.kind !== "rest");
        if (!opening)
          return {
            ...state,
            notice:
              "Only the opening of the first beat can be a rest, starting from the first note.",
          };
        const { id, onset, duration, locked } = event;
        return run(state, {
          type: "group",
          ops: [
            ...(event.kind === "note" && event.tieToNext
              ? [{ type: "toggleTie", ref } as const]
              : []),
            {
              type: "restore",
              ref,
              event:
                event.kind === "rest"
                  ? { id, onset, duration, locked, kind: "slot" }
                  : { id, onset, duration, locked, kind: "rest" },
            },
          ],
        });
      }
      if (fifth(state.score)) {
        const before = voice.events.slice(0, index);
        const after = voice.events[index + 1];
        const short =
          event.duration.n * 2 === event.duration.d || event.duration.n * 4 === event.duration.d;
        const opening =
          short &&
          event.onset.n < event.onset.d &&
          before.every((e) => e.kind === "rest") &&
          (event.kind !== "rest" || after?.kind !== "rest");
        if (!opening)
          return {
            ...state,
            notice: "Only a half or quarter at the start of the first bar can be a rest.",
          };
        const { id, onset, duration, locked } = event;
        const prev = voice.events[index - 1];
        return run(state, {
          type: "group",
          ops: [
            ...(event.kind === "note" && event.tieToNext
              ? [{ type: "toggleTie", ref } as const]
              : []),
            ...(prev?.kind === "note" && prev.tieToNext
              ? [{ type: "toggleTie", ref: refOf(voice, prev) } as const]
              : []),
            {
              type: "restore",
              ref,
              event:
                event.kind === "rest"
                  ? { id, onset, duration, locked, kind: "slot" }
                  : { id, onset, duration, locked, kind: "rest" },
            },
          ],
        });
      }
      // a half note: in 3:1 it lasts a third of the bar (model/ternary.ts)
      const half = event.duration.n * 2 === event.duration.d || isThird(event.duration);
      const quarter = event.duration.n * 4 === event.duration.d;
      const before = voice.events.slice(0, index);
      const after = voice.events[index + 1];
      // second species: the first half; third species: the opening quarters, growing from the
      // start (rests stay together at the beginning of bar 1; the profile judges their length)
      const opening =
        (half && index === 0 && event.onset.n === 0) ||
        (quarter &&
          index < 3 &&
          before.every((e) => e.kind === "rest") &&
          (event.kind !== "rest" || after?.kind !== "rest"));
      if (!opening)
        return {
          ...state,
          notice: quarter
            ? "Only the opening quarters of the first bar can be rests, starting from the first."
            : "Only the first half of the first bar can be a rest.",
        };
      const { id, onset, duration, locked } = event;
      return run(state, {
        type: "restore",
        ref,
        event:
          event.kind === "rest"
            ? { id, onset, duration, locked, kind: "slot" }
            : { id, onset, duration, locked, kind: "rest" },
      });
    }
  }
}

/** Four voices in the fourth or fifth species: an added whole-note voice may be divided. */
function divisible(score: Score, voice: Voice): boolean {
  const sp = score.context?.species;
  return (
    score.voices.length === 4 &&
    !score.context?.quartersVoiceId &&
    (sp === 4 || sp === 5) &&
    voice.editable &&
    voice.id !== score.context?.cantusVoiceId
  );
}

/**
 * Four voices: divides a whole note of an added whole-note voice into two halves (2), or joins
 * the two halves of a bar again (1). The first half keeps the pitch; the second is empty. One
 * undoable step. Not in the last bar, whose whole note closes the setting.
 */
function divideWhole(state: EditorState, voice: Voice, index: number, len: number): EditorState {
  const event = voice.events[index] as MusicEvent;
  const bar = Math.floor(event.onset.n / event.onset.d);
  const bars = Math.max(...voice.events.map((e) => Math.floor(e.onset.n / e.onset.d))) + 1;
  if (len !== 4 && len !== 8)
    return { ...state, notice: "In this voice a bar holds one whole note or two half notes." };
  if (bar >= bars - 1) return { ...state, notice: "The final keeps its whole note." };
  const inBar = voice.events
    .map((e, k) => ({ e, k }))
    .filter(({ e }) => Math.floor(e.onset.n / e.onset.d) === bar);
  const first = inBar[0];
  if (!first) return state;
  if (inBar.some(({ e }) => e.locked)) return { ...state, notice: REASONS.locked };
  if (len === 4) {
    if (inBar.length > 1 || eighthsOf(event.duration) !== 8) return { ...state, notice: null };
    const firstHalf = {
      ...event,
      duration: rat(1, 2),
      ...(event.kind === "note" ? { tieToNext: false } : {}),
    } as MusicEvent;
    const second: MusicEvent = {
      id: `${event.id}b`,
      onset: rat(2 * bar + 1, 2),
      duration: rat(1, 2),
      locked: false,
      kind: "slot",
    };
    const r = run(state, {
      type: "splice",
      voiceId: voice.id,
      start: index,
      deleteCount: 1,
      events: [firstHalf, second],
    });
    return r.notice ? r : { ...r, notice: null };
  }
  if (inBar.length === 1) return { ...state, notice: null };
  const whole = {
    ...first.e,
    duration: rat(1),
    ...(first.e.kind === "note" ? { tieToNext: false } : {}),
  } as MusicEvent;
  const r = run(state, {
    type: "splice",
    voiceId: voice.id,
    start: first.k,
    deleteCount: inBar.length,
    events: [whole],
  });
  return r.notice ? r : { ...r, notice: null, selection: { voiceId: voice.id, eventId: whole.id } };
}

const VALUE_NAME: Record<number, string> = {
  8: "whole note",
  6: "dotted half",
  4: "half note",
  2: "quarter",
  1: "eighth",
};
const eighthsOf = (r: { n: number; d: number }) => (r.n * 8) / r.d;

/**
 * Fifth species: gives the selected event a new value. Events before it in the bar stay; events
 * it now covers are dropped; a gap it leaves is filled with empty slots on the beat (halves on
 * the half, quarters on the quarter, then eighths). A tie out of the note stays only while the
 * same note still follows it. One undoable step.
 */
function setDuration(state: EditorState, voice: Voice, index: number, len: number): EditorState {
  if (!fifth(state.score))
    return { ...state, notice: "Note values change only in fifth species exercises." };
  const event = voice.events[index] as MusicEvent;
  const bar = Math.floor(event.onset.n / event.onset.d);
  const pos = eighthsOf(event.onset) - 8 * bar;
  const name = VALUE_NAME[len];
  if (!name || !Number.isInteger(pos)) return { ...state, notice: "That value is not available." };
  if (eighthsOf(event.duration) === len) return { ...state, notice: null };
  if (pos + len > 8)
    return {
      ...state,
      notice: `A ${name} does not fit here: it would cross the bar line. Shorten the notes before it first.`,
    };
  // the events of this bar from the selected one on
  let end = index;
  while (
    end < voice.events.length &&
    Math.floor(eighthsOf((voice.events[end] as MusicEvent).onset) / 8) === bar
  )
    end++;
  const rest = voice.events.slice(index + 1, end);
  if (rest.some((e) => e.locked)) return { ...state, notice: REASONS.locked };
  const kept = rest.filter((e) => eighthsOf(e.onset) - 8 * bar >= pos + len);
  const firstKept = kept[0] ? eighthsOf(kept[0].onset) - 8 * bar : 8;
  const fill: MusicEvent[] = [];
  for (let q = pos + len; q < firstKept;) {
    const room = firstKept - q;
    const d = q % 4 === 0 && room >= 4 ? 4 : q % 2 === 0 && room >= 2 ? 2 : 1;
    fill.push({
      id: id5(bar, q),
      onset: rat(8 * bar + q, 8),
      duration: rat(d, 8),
      locked: false,
      kind: "slot",
    });
    q += d;
  }
  const after = [...fill, ...kept];
  const oldNext = voice.events[index + 1];
  const keepsTie = (after[0] ?? voice.events[end])?.id === oldNext?.id;
  const resized: MusicEvent = {
    ...event,
    duration: rat(len, 8),
    ...(event.kind === "note" ? { tieToNext: event.tieToNext && keepsTie } : {}),
  } as MusicEvent;
  const r = run(state, {
    type: "splice",
    voiceId: voice.id,
    start: index,
    deleteCount: end - index,
    events: [resized, ...after],
  });
  return r.notice ? r : { ...r, notice: null };
}

/**
 * Divided activity: gives the selected event a value of `len` pulses inside its beat. Events it
 * now covers are dropped; a gap it leaves is filled with empty one-pulse slots. A tie out of the
 * note stays only while the note still reaches the beat's end. One undoable step.
 */
function setPulses(state: EditorState, voice: Voice, index: number, len: number): EditorState {
  if (!divided(state.score))
    return { ...state, notice: "These note values belong to the divided-activity exercises." };
  const score = state.score;
  const { start, unit, pulse } = pulseGrid(score);
  const n = score.context?.basis?.upper.length ?? 0;
  const u = unit.n / unit.d;
  const at = (r: { n: number; d: number }) => Math.round((r.n / r.d - start.n / start.d) / u);
  const event = voice.events[index] as MusicEvent;
  const t = at(event.onset);
  const beat = Math.floor(t / pulse);
  if (beat >= n - 1) return { ...state, notice: "The final keeps its value." };
  const pos = t - beat * pulse;
  if (len < 1 || pos + len > pulse)
    return {
      ...state,
      notice: `That value does not fit here: it would cross the beat. Tie into the next beat instead.`,
    };
  if (Math.round(event.duration.n / event.duration.d / u) === len)
    return { ...state, notice: null };
  let end = index + 1;
  while (
    end < voice.events.length &&
    Math.floor(at((voice.events[end] as MusicEvent).onset) / pulse) === beat
  )
    end++;
  const rest = voice.events.slice(index + 1, end);
  if (rest.some((e) => e.locked)) return { ...state, notice: REASONS.locked };
  const kept = rest.filter((e) => at(e.onset) - beat * pulse >= pos + len);
  const firstKept = kept[0] ? at(kept[0].onset) - beat * pulse : pulse;
  const fill: MusicEvent[] = [];
  for (let q = pos + len; q < firstKept; q++)
    fill.push({
      id: `${voice.id}${beat + 1}.${q}`,
      onset: add(start, mul(unit, rat(beat * pulse + q))),
      duration: unit,
      locked: false,
      kind: "slot",
    });
  const after = [...fill, ...kept];
  const reachesEnd = pos + len === pulse;
  const resized: MusicEvent = {
    ...event,
    duration: mul(unit, rat(len)),
    ...(event.kind === "note"
      ? { tieToNext: event.tieToNext && reachesEnd && after.length === 0 }
      : {}),
  } as MusicEvent;
  const r = run(state, {
    type: "splice",
    voiceId: voice.id,
    start: index,
    deleteCount: end - index,
    events: [resized, ...after],
  });
  return r.notice ? r : { ...r, notice: null };
}

/**
 * Mixed figures: the beat of the selected note rewritten as notes of the given weights, keeping
 * its pitches in order (rulebook-tonal-mixed.md §2). A note tied into the beat stays tied if the
 * first new note keeps its pitch; a tie out of the beat stays on its last note likewise.
 */
function setFigure(
  state: EditorState,
  voice: Voice,
  index: number,
  weights: readonly number[],
): EditorState {
  const score = state.score;
  if (!score.context?.figures)
    return { ...state, notice: "Figures belong to the florid (mixed) exercises." };
  const total = weights.reduce((a, b) => a + b, 0);
  if (![1, 2, 3, 4].includes(total) || weights.some((w) => !(w >= 1)))
    return { ...state, notice: "A beat divides in halves, thirds or quarters." };
  const { start, unit, pulse } = pulseGrid(score);
  const n = score.context.basis?.upper.length ?? 0;
  const u = unit.n / unit.d;
  const at = (r: { n: number; d: number }) => Math.round((r.n / r.d - start.n / start.d) / u);
  const event = voice.events[index] as MusicEvent;
  const beat = Math.floor(at(event.onset) / pulse);
  if (beat >= n - 1) return { ...state, notice: "The final keeps its value." };
  let lo = index;
  while (lo > 0 && Math.floor(at((voice.events[lo - 1] as MusicEvent).onset) / pulse) === beat)
    lo--;
  let hi = index + 1;
  while (
    hi < voice.events.length &&
    Math.floor(at((voice.events[hi] as MusicEvent).onset) / pulse) === beat
  )
    hi++;
  const old = voice.events.slice(lo, hi);
  if (old.some((e) => e.locked)) return { ...state, notice: REASONS.locked };
  const pitches = old.flatMap((e) => (e.kind === "note" ? [e.pitch] : []));
  const opening = beat === 0 && old[0]?.kind === "rest";
  const lastOld = old[old.length - 1];
  const step = pulse / total;
  let pos = 0;
  const events: MusicEvent[] = weights.map((w, k) => {
    const onset = add(start, mul(unit, rat(beat * pulse + pos)));
    const duration = mul(unit, rat(w * step));
    const id = `${voice.id}${beat + 1}.${pos}`;
    pos += w * step;
    if (k === 0 && opening) return { id, onset, duration, locked: false, kind: "rest" };
    const p = pitches[opening ? k - 1 : k];
    if (!p) return { id, onset, duration, locked: false, kind: "slot" };
    const last = k === weights.length - 1;
    const tie =
      last && lastOld?.kind === "note" && lastOld.tieToNext && midi(lastOld.pitch) === midi(p);
    return { id, onset, duration, locked: false, kind: "note", pitch: p, tieToNext: tie };
  });
  const r = run(state, {
    type: "splice",
    voiceId: voice.id,
    start: lo,
    deleteCount: hi - lo,
    events,
  });
  if (r.notice) return r;
  const v2 = r.score.voices.find((v) => v.id === voice.id);
  const sel = v2?.events[lo];
  return {
    ...r,
    notice: null,
    ...(v2 && sel ? { selection: { voiceId: v2.id, eventId: sel.id } } : {}),
  };
}

/** Applies an operation without touching history (used for drag previews). */
export function previewScore(score: Score, ref: NoteRef, p: Pitch): Score {
  const r = apply(score, { type: "setPitch", ref, pitch: p });
  return r.ok ? r.score : score;
}
