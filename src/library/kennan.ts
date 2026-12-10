/**
 * Exercises for the tonal stage (docs/rulebook-tonal.md §5): Punctus's own short metred cantus in
 * the form of Kennan's Workbook (pp.3-8: 2-4 bars and a final note, one note per beat, in a major
 * or minor key, in either voice), and the whole-note tonal cantus of the library where a Kennan
 * solution exists. Kennan's own exercises are under copyright and are never shipped.
 */
import { tonalFixtureToScore } from "../model/tonalLoader";
import { parseKey } from "../counterpoint/tonal/key";
import { PROFILES } from "../counterpoint/profiles";
import type { Score } from "../model/types";
import type { CantusEntry } from "./cantus";
import { counterpointExercise, type Position } from "./exercises";
import { parsePitch, type Pitch } from "../music/pitch";

export const KENNAN_PROFILE = "kennan-tonal-1to1";

/** Is this the tonal stage's profile (it judges key frames by Kennan's rules)? */
export const isTonalProfile = (id: string | undefined): boolean =>
  id !== undefined && PROFILES[id]?.rules["TN.VERT.DISSONANT"] !== undefined;

const original = (
  id: string,
  key: string,
  metre: string,
  cf: string,
  side: Position,
): CantusEntry => ({
  id,
  name: `Punctus ${id.replace("kennan-", "").toUpperCase()}, ${key}, ${metre}`,
  final: key[0] as CantusEntry["final"],
  style: "tonal",
  key,
  metre,
  cf,
  kennan: [side],
  source: "Original (Punctus), in the form of Kennan's Workbook pp.3-8",
  origin: "original",
  teacherReviewed: false,
  clean: {
    above: { count: side === "above" ? 1 : 0, exact: false },
    below: { count: side === "below" ? 1 : 0, exact: false },
  },
});

/**
 * The metred cantus. K1-K5 are the cantus of fixtures/tonal-first.json (each with a model
 * solution there); the rest were checked with the solver (src/library/kennan.test.ts). `kennan`
 * names the side the student writes on: a cantus that ends 2-1 or 7-1 is a soprano, with the
 * bass to write below; one that ends 5-1 is a bass, with the upper voice to write above.
 */
export const KENNAN_LIBRARY: readonly CantusEntry[] = [
  original("kennan-k1", "C major", "4/4", "E5 D5 C5 G4 | A4 F4 G4 B4 | C5", "below"),
  original("kennan-k2", "A minor", "3/4", "A2 C3 E3 | D3 C3 B2 | C3 D3 E3 | A2", "above"),
  original("kennan-k3", "G major", "2/2", "D3 | G2 B2 | C3 E3 | A2 D3 | G2", "above"),
  original("kennan-k4", "F major", "4/2", "A4 C5 Bb4 A4 | G4 F4 D4 E4 | F4", "below"),
  original("kennan-k5", "G major", "4/4", "G2 C3 B2 E3 | C3 A2 D3 D3 | G2", "above"),
  original("kennan-k6", "D major", "3/4", "F#4 A4 G4 | B4 A4 G4 | F#4 G4 E4 | D4", "below"),
  original("kennan-k7", "Bb major", "3/4", "D5 C5 Bb4 | Eb5 D5 C5 | F4 G4 A4 | Bb4", "below"),
  original(
    "kennan-k8",
    "F major",
    "4/4",
    "C5 | A4 G4 F4 Bb4 | A4 D5 C5 Bb4 | A4 Bb4 G4 E4 | F4",
    "below",
  ),
  original(
    "kennan-k9",
    "G minor",
    "4/2",
    "D5 C5 Bb4 A4 | G4 Bb4 Eb5 D5 | C5 Bb4 A4 F#4 | G4",
    "below",
  ),
  original("kennan-k10", "E major", "2/2", "E3 G#3 | A3 F#3 | G#3 C#3 | A2 B2 | E3", "above"),
];

/**
 * The whole-note tonal cantus with a Kennan 1:1 solution free of errors and warnings, by side
 * (found by the solver; src/library/kennan.test.ts checks each).
 */
export const KENNAN_SIDES: Readonly<Record<string, readonly Position[]>> = {
  "cherubini-s1": ["below"],
  "cherubini-s2": ["below"],
  "cherubini-s3": ["below"],
  "cherubini-s4": ["below"],
  "prout-major-1": ["below"],
  "prout-major-2": ["below"],
  "prout-minor-2": ["below"],
  "prout-minor-3": ["below"],
  "dubois-major-1": ["below"],
  "dubois-major-2": ["below"],
  "dubois-major-3": ["below"],
  "dubois-minor-1": ["below"],
  "dubois-minor-2": ["below"],
  "lehmann-major-1": ["below"],
  "lehmann-major-2": ["below"],
  "lehmann-major-3": ["below"],
  "lehmann-major-4": ["below"],
  "lehmann-major-5": ["below"],
  "lehmann-minor-1": ["below"],
  "schenker-major-1": ["below"],
  "kitson-major-1": ["below"],
  "kitson-major-2": ["below"],
  "kitson-major-4": ["below"],
  "kitson-major-5": ["below"],
  "kitson-major-6": ["below"],
  "kitson-minor-1": ["below"],
  "kitson-minor-3": ["below"],
};

/** The counterpoint's register: a bass under a soprano cantus, an upper voice over a bass. */
const RANGES: Record<
  Position,
  { low: string; high: string; clef: "treble" | "bass"; register: "soprano" | "bass" }
> = {
  above: { low: "C4", high: "G5", clef: "treble", register: "soprano" },
  below: { low: "E2", high: "D4", clef: "bass", register: "bass" },
};

const keyText = (e: CantusEntry) => (e.key ?? "").replace("b ", "♭ ").replace("# ", "♯ ");

const FLORID_TEXT: Record<FloridRatio, string> = {
  2: "two notes on each beat",
  3: "three notes on each beat",
  4: "four notes on each beat",
};

/** The counterpoint's notes per beat in the florid stages: 2:1 and 3:1 (II), 4:1 (III). */
export type FloridRatio = 2 | 3 | 4;
/** A stage of the tonal course: 1:1, florid, or syncopation (stage IV, Kennan's fourth species). */
export type KennanStage = 1 | FloridRatio | "sync";

/**
 * A Kennan exercise on a cantus of the tonal stage, on the given side: 1:1 (stage I), or florid
 * with `ratio` notes against each beat and one against the last (rulebook-tonal-florid.md),
 * offered on the metred cantus only.
 */
export function kennanExercise(e: CantusEntry, position: Position, ratio: KennanStage = 1): Score {
  const profile = PROFILES[KENNAN_PROFILE];
  const ref = { id: KENNAN_PROFILE, version: profile?.version ?? "" };
  const text =
    ratio === "sync"
      ? `Write a syncopated line ${position} the cantus, in ${keyText(e)}: each note enters half-way through a beat and is tied over into the next, and the last falls on the last beat. ` +
        "A tied note must be a chord tone of the new beat, or a suspension that steps down to a chord tone (or, rarely, an anticipation). Enter the notes off the beat; each is tied over for you."
      : ratio === 1
        ? `Write one note on each beat ${position} the cantus, in ${keyText(e)}. ` +
          "Every pair of notes implies a chord: aim for a good progression, open on the tonic and close with an authentic cadence (V in root position, then I)."
        : `Write ${FLORID_TEXT[ratio]} ${position} the cantus, and one note against the last, in ${keyText(e)}. ` +
          "Each beat implies one chord: start the beat on a chord tone or an accented non-harmonic tone, use passing and neighbour tones between, and close with an authentic cadence.";
  let score: Score;
  if (e.metre) {
    const beats = e.cf.split(/[\s|]+/).filter(Boolean);
    const blanks =
      ratio === "sync"
        ? beats.map(() => "_").join(" ")
        : ratio === 1
          ? e.cf.replace(/[A-G][#b]?\d/g, "_")
          : Array.from({ length: (beats.length - 1) * ratio + 1 }, () => "_").join(" ");
    const suffix = ratio === "sync" ? "-sync" : ratio > 1 ? `-${ratio}to1` : "";
    score = tonalFixtureToScore({
      id: `${e.id}-${position}${suffix}`,
      description: `Counterpoint ${position}, ${e.name}`,
      key: e.key ?? "C major",
      metre: e.metre,
      cfPosition: position === "above" ? "lower" : "upper",
      cf: e.cf,
      cpt: blanks,
      ...(ratio === "sync" ? { sync: true } : ratio > 1 ? { ratio } : {}),
    });
    const r = RANGES[position];
    score = {
      ...score,
      voices: score.voices.map((v) =>
        v.role === "counterpoint"
          ? {
              ...v,
              register: r.register,
              clef: r.clef,
              range: { low: parsePitch(r.low), high: parsePitch(r.high) },
            }
          : v,
      ),
    };
  } else {
    if (ratio !== 1) throw new RangeError(`${e.id}: these stages need a metred cantus`);
    // a whole-note cantus: one beat per bar, every beat strong (rulebook-tonal.md T.METRE)
    const base = counterpointExercise(e, position);
    score = {
      ...base,
      id: `${base.id}-tonal`,
      frame: parseKey(e.key ?? "C major"),
    };
  }
  return {
    ...score,
    profile: ref,
    context: {
      ...(score.context as NonNullable<Score["context"]>),
      instructions: { text },
      provenance: { origin: "curated", sourceCitation: e.source },
    },
  };
}

/**
 * A clean answer for each florid exercise offered (by cantus, side and ratio), found by the
 * solver and checked by src/library/kennan.test.ts: shown among the solutions, since the search
 * may not reach one in the time it has, above all in 4:1.
 */
export const KENNAN_FLORID_ANSWERS: Readonly<Record<string, string>> = {
  "kennan-k1-below-2to1": "C4 B3 D4 B3 A3 G3 B3 A3 G3 F3 G3 A3 B3 C4 A3 G3 C4",
  "kennan-k1-below-3to1":
    "C4 B3 C4 B3 C4 B3 A3 G3 F3 E3 D3 E3 D3 C3 B2 C3 B2 D3 E3 D3 C3 F3 G3 A3 C3",
  "kennan-k1-below-4to1":
    "C4 D4 C4 B3 A3 B3 C4 D4 B3 C4 B3 A3 C4 D4 B3 A3 C4 B3 C4 B3 A3 C4 D4 A3 B3 C4 B3 C4 A3 G3 F3 D3 C3",
  "kennan-k2-above-2to1": "A4 C5 B4 A4 C5 B4 C5 D5 B4 A4 G4 F#4 A4 B4 C5 D5 C5 B4 A4",
  "kennan-k2-above-3to1":
    "A4 G4 F4 E4 G4 E4 D4 E4 F4 E4 G4 F4 E4 F4 E4 F4 E4 D4 F4 G4 E4 F4 G4 F4 E4 F4 D4 C4",
  "kennan-k2-above-4to1":
    "C4 E4 F4 E4 A4 C5 B4 C5 D5 B4 C5 B4 D5 E5 F5 D5 B4 C5 D5 E5 A4 G4 F4 E4 D4 C4 D4 E4 F4 E4 F4 G4 E4 D4 E4 F4 C4",
  "kennan-k3-above-2to1": "A4 F#4 G4 A4 G4 F#4 A4 B4 C5 B4 A4 G4 B4 A4 G4",
  "kennan-k3-above-3to1": "C4 D4 E4 C4 D4 C4 D4 C4 D4 E4 D4 C4 D4 E4 D4 C4 D4 C4 D4 C4 A4 G4",
  "kennan-k3-above-4to1":
    "C4 D4 E4 D4 C4 D4 C4 D4 E4 D4 C4 D4 E4 D4 C4 E4 D4 C4 D4 E4 C4 D4 C4 E4 G4 A4 B4 F#4 G4",
  "kennan-k4-below-2to1": "F3 D3 C3 E3 F3 D3 E3 D3 E3 F3 G3 A3 Bb3 A3 C4 G3 F3",
  "kennan-k4-below-3to1":
    "F3 G3 F3 E3 D3 E3 F3 E3 G3 F3 E3 D3 E3 F3 E3 F3 G3 A3 F3 G3 A3 Bb3 C4 D4 F3",
  "kennan-k4-below-4to1":
    "F3 G3 A3 G3 F3 E3 F3 E3 G3 E3 D3 E3 F3 E3 F3 E3 D3 C3 D3 E3 F3 E3 D3 C3 E3 D3 F3 E3 D3 C3 D3 C3 F3",
  "kennan-k5-above-2to1": "G4 A4 B4 C5 A4 G4 F#4 G4 A4 B4 A4 B4 C5 D5 B4 A4 G4",
  "kennan-k5-above-3to1":
    "D4 E4 D4 E4 D4 E4 D4 C4 D4 C4 E4 D4 E4 D4 E4 C4 D4 E4 D4 E4 C4 D4 E4 C4 D4",
  "kennan-k5-above-4to1":
    "G4 A4 G4 F#4 E4 D4 E4 D4 G4 A4 G4 A4 E4 D4 E4 D4 G4 A4 G4 A4 D4 E4 D4 E4 C4 E4 D4 E4 C4 D4 E4 C4 D4",
  "kennan-k6-below-2to1": "D4 C#4 B3 A3 B3 A3 G3 A3 B3 C#4 B3 A3 G3 F#3 E3 D3 A3 G3 D4",
  "kennan-k6-below-3to1":
    "D3 B2 A2 B2 G2 A2 B2 A2 B2 C#3 D3 B2 D3 E3 D3 E3 D3 E3 D3 E3 D3 E3 D3 E3 D3 A3 B3 D3",
  "kennan-k6-below-4to1":
    "D3 C#3 D3 E3 F#3 E3 D3 E3 B2 A2 G2 B2 D3 E3 D3 E3 F#3 G3 A3 G3 B3 A3 B3 A3 G3 F#3 A3 G3 F#3 E3 D3 E3 F#3 G3 A3 G3 D4",
  "kennan-k7-below-2to1": "D4 C4 Bb3 A3 C4 Bb3 A3 C4 D4 C4 Bb3 A3 G3 A3 Bb3 C4 G3 F3 Bb3",
  "kennan-k7-below-3to1":
    "D4 C4 D4 A3 G3 F3 A3 G3 F3 G3 F3 G3 F3 G3 A3 Bb3 G3 C4 D4 C4 D4 C4 D4 G3 F3 G3 F3 Bb3",
  "kennan-k7-below-4to1":
    "D4 C4 D4 C4 Bb3 C4 A3 F3 G3 F3 G3 A3 Bb3 A3 G3 A3 F3 D3 F3 G3 A3 Bb3 G3 Eb3 C3 D3 C3 D3 Eb3 D3 C3 D3 Eb3 F3 G3 F3 Bb3",
  "kennan-k8-below-2to1":
    "G3 E3 F3 D3 E3 F3 G3 A3 G3 F3 E3 D3 E3 D3 E3 D3 E3 F3 G3 A3 G3 F3 G3 F3 C4 D4 F3",
  "kennan-k8-below-3to1":
    "G3 A3 E3 F3 G3 F3 E3 G3 F3 G3 E3 F3 E3 F3 E3 F3 G3 F3 E3 F3 G3 E3 F3 D3 E3 F3 E3 F3 E3 F3 D3 F3 E3 D3 F3 G3 F3 C4 D4 F3",
  "kennan-k8-below-4to1":
    "E3 F3 E3 F3 G3 A3 G3 F3 E3 D3 E3 F3 D3 E3 F3 E3 D3 E3 F3 E3 G3 F3 E3 F3 D3 E3 F3 E3 D3 C3 A2 G2 C3 D3 C3 D3 E3 D3 E3 D3 C3 D3 E3 F3 G3 F3 G3 A3 Bb3 C4 D4 G3 F3",
  "kennan-k9-below-2to1":
    "G3 F3 E3 F3 D3 C3 D3 C3 E3 F3 D3 Eb3 F3 C3 E3 F#3 G3 A3 G3 F3 E3 A3 C4 D4 G3",
  "kennan-k9-below-3to1":
    "G3 F3 Eb3 D3 E3 F#3 G3 F3 D3 E3 G3 A3 Bb3 G3 F3 Eb3 D3 C3 A3 D3 C3 D3 C3 D3 E3 F3 E3 G3 F3 D3 C3 D3 E3 F3 D3 C3 G3",
  "kennan-k10-above-2to1": "B4 A4 B4 A4 G#4 F#4 E4 A4 B4 A4 C#5 E5 G#4 A4 G#4 F#4 E4",
  "kennan-k10-above-3to1":
    "E4 F#4 E4 D#4 E4 D#4 F#4 E4 F#4 E4 D#4 E4 F#4 G#4 A4 E4 F#4 E4 D#4 E4 D#4 E4 C#4 D#4 E4",
  "kennan-k10-above-4to1":
    "E5 B4 A4 B4 E4 A4 B4 A4 G#4 F#4 A4 B4 C#5 B4 A4 B4 E4 F#4 E4 D#4 F#4 E4 D#4 E4 C#4 E4 D#4 E4 C#4 E4 D#4 C#4 G#4",
};

/**
 * A clean syncopated line for each fourth-species exercise offered, as the notes enter (one per
 * cantus note), found by the solver and checked by src/library/kennan.test.ts.
 */
export const KENNAN_SYNC_ANSWERS: Readonly<Record<string, string>> = {
  "kennan-k1-below-sync": "C4 B3 A3 G3 F3 E3 D3 G3 C3",
  "kennan-k2-above-sync": "E4 A4 B4 C5 B4 G#4 A4 G#4 A4 A4",
  "kennan-k3-above-sync": "D5 D4 E4 G4 A4 E4 D4 D4",
  "kennan-k4-below-sync": "F3 D3 C3 D3 Bb2 A2 D3 C3 F3",
  "kennan-k5-above-sync": "D4 C4 D4 C4 E4 G4 B4 A4 G4",
  "kennan-k6-below-sync": "D4 C#4 B3 A3 D4 B3 G3 A3 D4 D4",
  "kennan-k8-below-sync": "C4 F3 E3 D3 C3 F3 E3 G3 E3 A3 G3 D3 C3 F3",
  "kennan-k9-below-sync": "G3 Eb3 D3 C3 D3 G3 F#3 G3 Eb3 C3 A2 D3 G2",
  "kennan-k10-above-sync": "E5 B4 A4 B4 A4 E4 F#4 E4 E4",
};

/**
 * The kept answer of a tonal florid or syncopated exercise, if it has one, one pitch per position
 * of the line (a syncopated note counts twice: where it enters and where it is tied over).
 */
export function floridAnswer(score: Score): Pitch[] | null {
  const id = score.context?.exerciseId;
  if (!id) return null;
  const sync = KENNAN_SYNC_ANSWERS[id];
  if (sync) {
    const notes = sync.split(" ").map(parsePitch);
    const n = notes.length;
    return notes.flatMap((p, i) => (i === 0 || i === n - 1 ? [p] : [notes[i - 1] as Pitch, p]));
  }
  const line = KENNAN_FLORID_ANSWERS[id];
  return line ? line.split(" ").map(parsePitch) : null;
}

/** Is a metred cantus offered in stage IV on this side (it has a kept answer)? */
export const syncOffered = (e: CantusEntry, side: Position): boolean =>
  `${e.id}-${side}-sync` in KENNAN_SYNC_ANSWERS;

/** The ratios a metred cantus is offered in (those with a kept answer). */
export const floridRatios = (e: CantusEntry, side: Position): FloridRatio[] =>
  ([2, 3, 4] as const).filter((r) => `${e.id}-${side}-${r}to1` in KENNAN_FLORID_ANSWERS);
