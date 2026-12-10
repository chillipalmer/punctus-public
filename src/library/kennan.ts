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
import { parsePitch } from "../music/pitch";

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
  "prout-minor-2": ["above", "below"],
  "prout-minor-3": ["above", "below"],
  "dubois-major-1": ["below"],
  "dubois-major-2": ["below"],
  "dubois-major-3": ["below"],
  "dubois-minor-1": ["above", "below"],
  "dubois-minor-2": ["above", "below"],
  "lehmann-major-1": ["below"],
  "lehmann-major-2": ["below"],
  "lehmann-major-3": ["below"],
  "lehmann-major-4": ["below"],
  "lehmann-major-5": ["below"],
  "lehmann-minor-1": ["above", "below"],
  "lehmann-minor-2": ["above", "below"],
  "schenker-major-1": ["below"],
  "kitson-major-1": ["below"],
  "kitson-major-2": ["below"],
  "kitson-major-4": ["below"],
  "kitson-major-5": ["below"],
  "kitson-major-6": ["below"],
  "kitson-minor-1": ["above", "below"],
  "kitson-minor-3": ["above", "below"],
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

/** A Kennan 1:1 exercise on a cantus of the tonal stage, on the given side. */
export function kennanExercise(e: CantusEntry, position: Position): Score {
  const profile = PROFILES[KENNAN_PROFILE];
  const ref = { id: KENNAN_PROFILE, version: profile?.version ?? "" };
  const text =
    `Write one note on each beat ${position} the cantus, in ${keyText(e)}. ` +
    "Every pair of notes implies a chord: aim for a good progression, open on the tonic and close with an authentic cadence (V in root position, then I).";
  let score: Score;
  if (e.metre) {
    const blanks = e.cf.replace(/[A-G][#b]?\d/g, "_");
    score = tonalFixtureToScore({
      id: `${e.id}-${position}`,
      description: `Counterpoint ${position}, ${e.name}`,
      key: e.key ?? "C major",
      metre: e.metre,
      cfPosition: position === "above" ? "lower" : "upper",
      cf: e.cf,
      cpt: blanks,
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
