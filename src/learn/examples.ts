/**
 * Turns lesson examples and drill questions into ordinary scores, so the Learn section uses the
 * same engraving and playback as the workspace. Every note is locked. A voice is one whole note
 * per bar, or, with bar lines ("r A4 | D5 C5 | D5"), one or two notes per bar as in second
 * species, where "r" is the opening half rest.
 */
import { fitRegister } from "../model/fixtureLoader";
import { SCHEMA_VERSION, type MusicEvent, type Score, type Voice } from "../model/types";
import { interval, melodic, type Interval } from "../music/intervals";
import { parsePitch, type Pitch } from "../music/pitch";
import { rat, ZERO } from "../music/rational";
import type { Example, ExampleVoice } from "./content";

const STAMP = "1970-01-01T00:00:00.000Z";

/** The bars of a voice: each one token (a whole note) or two (half notes, or the rest and a note). */
export const barsOf = (notes: string): string[][] =>
  notes.includes("|")
    ? notes.split("|").map((b) => b.trim().split(/\s+/))
    : notes
        .trim()
        .split(/\s+/)
        .map((t) => [t]);

/** Does this voice divide its bars (second species)? */
export const isDivided = (v: ExampleVoice): boolean => barsOf(v.notes).some((b) => b.length > 1);

function voiceFrom(v: ExampleVoice, i: number, count: number, cantusIndex: number): Voice {
  const events: MusicEvent[] = [];
  barsOf(v.notes).forEach((bar, b) => {
    if (bar.length > 2) throw new RangeError(`bar ${b + 1} holds more than two notes`);
    bar.forEach((tok, k) => {
      const base = {
        id: `v${i}-${events.length}`,
        onset: bar.length === 1 ? rat(b) : rat(2 * b + k, 2),
        duration: bar.length === 1 ? rat(1) : rat(1, 2),
        locked: true,
      };
      events.push(
        tok === "r"
          ? { ...base, kind: "rest" }
          : { ...base, kind: "note", pitch: parsePitch(tok), tieToNext: false },
      );
    });
  });
  const pitches = events.flatMap((e) => (e.kind === "note" ? [e.pitch] : []));
  const fit = fitRegister(pitches);
  return {
    id: `v${i}`,
    name: v.name ?? (count === 1 ? "Voice" : i === 0 ? "Upper voice" : "Lower voice"),
    // two voices read as counterpoint against cantus, so the score can label the intervals
    role: count === 2 ? (i === cantusIndex ? "cantus" : "counterpoint") : "free",
    ...fit,
    clef: v.clef ?? fit.clef,
    editable: false,
    events,
  };
}

/** A read-only score for an example: top voice first, one whole note per bar. */
export function exampleScore(id: string, voices: ExampleVoice[], title = ""): Score {
  // the divided voice is the counterpoint; otherwise the lower voice is the cantus
  const divided = voices.findIndex(isDivided);
  const cantusIndex = divided < 0 ? 1 : 1 - divided;
  const vs = voices.map((v, i) => voiceFrom(v, i, voices.length, cantusIndex));
  const bars = barsOf(voices[0]?.notes ?? "").length;
  if (voices.some((v) => barsOf(v.notes).length !== bars))
    throw new RangeError(`${id}: voices differ in length`);
  return {
    schemaVersion: SCHEMA_VERSION,
    id: `learn-${id}`,
    title,
    voices: vs,
    frame: { kind: "mode", final: "C", transposition: 0 },
    metre: { beats: 2, beatUnit: rat(1, 2) },
    tempi: [{ onset: ZERO, beatsPerMinute: 120, beatUnit: rat(1, 2) }],
    profile: { id: "strict-fux-2v", version: "1.0.0" },
    createdAt: STAMP,
    modifiedAt: STAMP,
  };
}

export const scoreOfExample = (ex: Example): Score => exampleScore(ex.id, ex.voices, ex.caption);

const notesOf = (v: ExampleVoice): Pitch[] => v.notes.trim().split(/\s+/).map(parsePitch);

/** The intervals an example shows: per bar for two voices, per move for one (whole notes only). */
export function exampleIntervals(ex: Example): Interval[] {
  if (ex.voices.some(isDivided)) throw new RangeError(`${ex.id}: intervals need whole notes`);
  const [first, second] = ex.voices.map(notesOf);
  if (!first) return [];
  if (!second) return first.slice(1).map((p, k) => melodic(first[k] as Pitch, p));
  return first.flatMap((p, k) => {
    const lo = second[k];
    return lo ? [interval(p, lo)] : [];
  });
}
