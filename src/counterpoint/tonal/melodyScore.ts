/**
 * Kennan's single melodic line on the score model (rulebook-tonal-melody.md): a key frame, one
 * voice, species "mixed" with `context.melody`, the pulses a beat in `context.ratio`. Only the
 * melody checker runs (melody.ts); the implied harmony is shown a beat at a time.
 *
 * Findings point at struck notes: `bars` holds the note's number (1-based), and the span covers
 * the note with every event tied to it. While the line is being written, the notes up to the
 * first empty pulse are judged as a beginning: the rules about the whole line (its end, its
 * contour, its corroboration, its note values) wait, and so do the rules that look past the last
 * note written.
 */
import { add, mul, rat, sub, type Rational } from "../../music/rational";
import { midi } from "../../music/pitch";
import { pulseGrid } from "../../model/dividedLoader";
import type { MusicEvent, Score, Voice } from "../../model/types";
import type { ResolvedProfile } from "../profiles";
import type { Finding } from "../types";
import { keyOf } from "./key";
import { analyseMelody, type MelodyInput, type MelodyNote } from "./melody";
import { severityOf, TONAL_RULE_VERSION } from "./score";

/** Is this a melody exercise? */
export const isMelody = (score: Score): boolean =>
  score.voices.length === 1 &&
  score.frame.kind === "key" &&
  score.context?.species === "mixed" &&
  score.context.melody !== undefined;

const toNum = (r: Rational) => r.n / r.d;

export interface MelodyParts {
  voice: Voice;
  /** Beats on the grid, the final's beat included. */
  n: number;
  grid: number;
  /** The struck notes up to the first empty pulse, each with its events (ties joined). */
  notes: { note: MelodyNote; events: MusicEvent[] }[];
  /** Is every pulse written? */
  complete: boolean;
  beatOnset: (i: number) => Rational;
}

export function melodyParts(score: Score): MelodyParts | null {
  const voice = score.voices[0];
  const n = score.context?.basis?.upper.length ?? 0;
  if (!voice || n === 0) return null;
  const g = pulseGrid(score);
  const pulseAt = (o: Rational) => Math.round(toNum(sub(o, g.start)) / toNum(g.unit));
  const notes: MelodyParts["notes"] = [];
  let complete = true;
  let prevTied = false;
  for (const e of voice.events) {
    if (e.kind !== "note") {
      complete = false;
      break;
    }
    const start = pulseAt(e.onset);
    const end = start >= (n - 1) * g.pulse ? start + 1 : pulseAt(add(e.onset, e.duration));
    const last = notes[notes.length - 1];
    if (prevTied && last && midi(last.note.pitch) === midi(e.pitch)) {
      last.note = { ...last.note, dur: end - last.note.onset };
      last.events.push(e);
    } else
      notes.push({
        note: { pitch: e.pitch, onset: start, dur: end - start, index: notes.length },
        events: [e],
      });
    prevTied = e.tieToNext;
  }
  const beatUnit = mul(g.unit, rat(g.pulse));
  return {
    voice,
    n,
    grid: g.pulse,
    notes,
    complete,
    beatOnset: (i) => add(g.start, mul(beatUnit, rat(i))),
  };
}

/** The checker's input: the final held to the end of its bar (or the bar the anacrusis completes). */
export function melodyInput(score: Score, parts: MelodyParts): MelodyInput | null {
  if (score.frame.kind !== "key") return null;
  const beats = score.metre.beats;
  const grid = parts.grid;
  const perBar = beats * grid;
  const pick = score.metre.pickup;
  const firstBar = pick ? Math.round(toNum(pick) * beats) * grid : perBar;
  const notes = parts.notes.map((x) => x.note);
  const last = notes[notes.length - 1];
  if (parts.complete && last) {
    // the last bar is full, or completes the anacrusis (tools/tml_reference.py parse_melody)
    const end = (parts.n - 1) * grid + (firstBar < perBar ? perBar - firstBar : perBar);
    notes[notes.length - 1] = { ...last, dur: end - last.onset };
  }
  const end = notes.length ? (notes[notes.length - 1] as MelodyNote) : null;
  return {
    key: keyOf(score.frame),
    beats,
    grid,
    firstBar,
    total: end ? end.onset + end.dur : 0,
    notes,
    params: { subject: score.context?.melody?.subject ?? false },
  };
}

/** The rules about the whole line: they wait until the melody is written to its final. */
const WHOLE = new Set([
  "TML.END.TONIC",
  "TML.END.STRONG",
  "TML.CONTOUR",
  "TML.CORROBORATION",
  "TML.RHYTHM.VALUES",
  "TML.CLIMAX.REPEATED",
  "TML.RANGE",
]);
/** Rules that look past a note: on the last notes written they wait for the next. */
const AHEAD = new Set([
  "TML.NHT.UNRESOLVED",
  "TN2.MEL.LEAPS",
  "TML.RHYTHM.WEAK_LONG",
  "TML.RHYTHM.HALT",
  "TN.MINOR.SIX_SEVEN",
]);

export interface MelodyAnalysis {
  findings: Finding[];
  deferred: { ruleId: string; needs: string }[];
  /** The implied harmony, a numeral a beat of the grid (the final's beat last). */
  harmony: (string | null)[];
  unsupported?: string;
}

/** Kennan's melody rules on a score. */
export function analyseMelodyScore(score: Score, profile: ResolvedProfile): MelodyAnalysis {
  const none = { findings: [], deferred: [], harmony: [] };
  if (!profile.rules["TML.END.TONIC"])
    return {
      ...none,
      unsupported: "this melody is in a key: choose the Tonal (Kennan) rules to check it",
    };
  const parts = melodyParts(score);
  const inp = parts && melodyInput(score, parts);
  if (!parts || !inp) return { ...none, unsupported: "not a melody exercise" };
  if (inp.notes.length === 0)
    return { ...none, harmony: Array.from({ length: parts.n }, () => null) };
  const r = analyseMelody(inp, severityOf(profile));
  const written = inp.notes.length;
  const kept = r.findings.filter(
    (f) => parts.complete || (!WHOLE.has(f.rule) && !(AHEAD.has(f.rule) && f.note >= written - 1)),
  );
  const findings: Finding[] = kept.map((f) => {
    const x = parts.notes[f.note - 1] as MelodyParts["notes"][number];
    const first = x.events[0] as MusicEvent;
    const lastEv = x.events[x.events.length - 1] as MusicEvent;
    return {
      id: "",
      ruleId: f.rule,
      ruleVersion: TONAL_RULE_VERSION,
      severity: f.severity,
      origin: "style",
      status: "confirmed",
      bars: [f.note, f.note],
      span: {
        start: first.onset,
        end: add(lastEv.onset, lastEv.duration),
        notes: x.events.map((e) => ({ voiceId: parts.voice.id, eventId: e.id })),
        voices: [parts.voice.id],
      },
      ...(f.case === undefined ? {} : { case: f.case }),
      message: { key: f.rule, args: { detail: f.detail, start: f.note, end: f.note } },
    };
  });
  // a numeral for each beat of the grid; while the line is unfinished, only the beats written
  const done = parts.complete
    ? parts.n
    : Math.floor(((inp.notes[written - 1] as MelodyNote).onset + 1) / parts.grid);
  const harmony = Array.from({ length: parts.n }, (_, i) =>
    i < done ? (r.harmony[i] ?? null) : null,
  );
  return { findings, deferred: [], harmony };
}

/** The struck note (1-based) of each event of the melody, for the spot-the-error buttons. */
export function melodyNoteNumbers(score: Score): Map<string, number> {
  const parts = melodyParts(score);
  const out = new Map<string, number>();
  parts?.notes.forEach((x, i) => x.events.forEach((e) => out.set(e.id, i + 1)));
  return out;
}

/** The events of the melody in beat i (0-based), in order. */
export function eventsInBeatMelody(score: Score, i: number): MusicEvent[] {
  const parts = melodyParts(score);
  const voice = score.voices[0];
  if (!parts || !voice) return [];
  const lo = parts.beatOnset(i);
  const hi = parts.beatOnset(i + 1);
  return voice.events.filter(
    (e) => toNum(e.onset) >= toNum(lo) && (i === parts.n - 1 || toNum(e.onset) < toNum(hi)),
  );
}
