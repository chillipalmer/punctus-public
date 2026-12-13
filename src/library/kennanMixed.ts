/**
 * The mixed-ratio florid stage (docs/rulebook-tonal-mixed.md §8): one line that changes its figure
 * from beat to beat (one to four notes, the uneven figures of Kennan p.77, ties) against the
 * metred cantus K1-K10, on the side each has in 1:1. Kennan assigns no florid exercises (p.75):
 * each cantus is offered with a kept answer of no error or warning, found by splicing beats of
 * the kept 2:1-4:1 answers (tools/tnf_reference.py search(); Q197) and checked by
 * src/library/kennanMixed.test.ts. There is no solver for these exercises: the kept answer is the
 * solution shown.
 */
import type { Score } from "../model/types";
import { mixedFixtureToScore } from "../model/rhythmLoader";
import type { CantusEntry } from "./cantus";
import { KENNAN_LIBRARY } from "./kennan";

type Position = "above" | "below";

/**
 * The kept answer of each exercise, in beat notation (rulebook-tonal-mixed.md §2), by
 * `${cantus}-${side}-mixed`. K1's is the model of fixtures/tonal-mixed.json.
 */
export const KENNAN_MIXED_ANSWERS: Readonly<Record<string, string>> = {
  "kennan-k1-below-mixed":
    "C4:3+B3 A3:2+C4+D4 A3+G3 -:2+B3+A3 | C4+B3+C4+B3 A3 E3:2+C3 F3+G3+A3 | C3",
  "kennan-k2-above-mixed":
    "C4+E4 A4 -:2+C5+B4 | D5+E5+F5+D5 B4+C5+D5:2 A4:2+F4+E4 | D4+C4 F4:3+G4 E4+F4+D4 | C4",
  "kennan-k3-above-mixed": "C4+D4+E4:2 | C4+D4 E4:2+C4+D4 | E4:2+C4 D4:3+E4 | C4 G4+A4+B4+F#4 | G4",
  "kennan-k4-below-mixed":
    "F3+G3+A3:2 F3+E3 G3:2+D3+E3 F3 | D3:3+E3 F3+G3+A3 E3+D3+F3+E3 D3+C3 | F3",
  "kennan-k5-above-mixed": "G4+A4 E4:3+D4 G4 -:2+E4+D4 | G4+A4+G4+A4 C4+D4+E4 C4+E4+D4:2 -+A4 | G4",
  "kennan-k6-below-mixed":
    "D3:2+A2 B2+G2+A2 B2 | D3+E3 -:2+A3+G3 B3:3+A3 | G3+F#3+A3:2 F#3:2+D3+E3 F#3+G3+A3+G3 | D4",
  "kennan-k7-below-mixed":
    "D4 Bb3+C4 G3:3+A3 | Bb3:2+G3+A3 F3+G3+A3 Bb3:2+C4 | C3+D3+C3:2 -+C4 Eb3+F3+G3+F3 | Bb3",
  "kennan-k8-below-mixed":
    "E3:3+F3 | G3+A3 E3 D3:2+F3+E3 D3 | G3+F3+E3:2 -+D3 E3+F3+D3 E3+F3 | -:2+E3+D3 G3 D3:2+G3 Bb3+C4+D4+G3 | F3",
  "kennan-k9-below-mixed":
    "G3+F3+Eb3 D3:2+F#3 G3 E3:2+A3 | E3+F3 D3+Eb3 F3+C3 E3+F#3 | -+A3 G3+F3 E3+A3 C4+D4 | G3",
  "kennan-k10-above-mixed":
    "E5+B4 -+A4 | G#4+F#4+A4+B4 C#5:2+A4+B4 | E4:3+D#4 F#4+E4+D#4:2 | C#4 E4:2+D#4 | E4",
};

/** The counterpoint's register: a bass under a soprano cantus, an upper voice over a bass. */
const RANGES: Record<Position, [string, string]> = {
  above: ["C4", "G5"],
  below: ["E2", "D4"],
};

const idOf = (e: { id: string }, side: Position) => `${e.id}-${side}-mixed`;

/** Is a metred cantus offered in the mixed stage on this side (it has a kept answer)? */
/**
 * Kept answers of stage VI with suspensions (kennanSuspensions.ts, Workbook p.34 D), with at
 * least three suspensions and no error or warning (fixture SU-P-K1-MODEL). Only K1 has one so
 * far: tying over the notes of the other kept answers makes few clean suspensions.
 */
export const KENNAN_MIXED_SUSP_ANSWERS: Readonly<Record<string, string>> = {
  "kennan-k1-below-mixed-susp": "r+C4 -+B3 -+G3+A3:2 -+G3 | -+F3 -+E3 -+D3 G3 | C3",
};

export const mixedOffered = (e: CantusEntry, side: Position): boolean =>
  idOf(e, side) in KENNAN_MIXED_ANSWERS;

const keyText = (e: CantusEntry) => (e.key ?? "").replace("b ", "♭ ").replace("# ", "♯ ");

/** A mixed-figure exercise: the cantus locked, one empty beat a beat to divide. */
export function mixedExercise(
  e: CantusEntry,
  side: Position,
  profile: { id: string; version: string },
): Score {
  if (!e.metre) throw new RangeError(`${e.id}: the florid stage needs a metred cantus`);
  const id = idOf(e, side);
  const score = mixedFixtureToScore({
    id,
    description: `Florid counterpoint ${side}, ${e.name}`,
    key: e.key ?? "C major",
    metre: e.metre,
    cfPosition: side === "above" ? "lower" : "upper",
    cf: e.cf,
    range: RANGES[side],
  });
  const text =
    `Write a florid line ${side} the cantus, in ${keyText(e)}, and one note against the last. ` +
    "Choose a figure for each beat: one note, two, three or four, or an uneven one (a dotted note and a short one, a longer note and two quick ones), and vary them. " +
    "You may tie the last note of a beat into the next, as a chord tone or a suspension. " +
    "Each beat implies one chord, as in stages II and III. Avoid short-long rhythms, and do not let the line stop for two beats in a row.";
  return {
    ...score,
    profile,
    context: {
      ...(score.context as NonNullable<Score["context"]>),
      instructions: { text },
      provenance: { origin: "curated", sourceCitation: e.source },
    },
  };
}

/** The kept answer of a mixed-figure exercise, as a score, if it has one. */
export function mixedAnswer(score: Score): Score | null {
  const full = score.context?.exerciseId ?? "";
  const id = full.replace(/-susp$/, "");
  const answer = KENNAN_MIXED_SUSP_ANSWERS[full] ?? KENNAN_MIXED_ANSWERS[id];
  const cantus = KENNAN_LIBRARY.find(
    (c) => id.startsWith(`${c.id}-`) && idOf(c, id.includes("-above-") ? "above" : "below") === id,
  );
  if (!answer || !cantus?.metre) return null;
  const built = mixedFixtureToScore({
    id,
    description: score.title,
    key: cantus.key ?? "C major",
    metre: cantus.metre,
    cfPosition: score.voices[0]?.role === "cantus" ? "upper" : "lower",
    cf: cantus.cf,
    cpt: answer,
  });
  const kept = built.voices.find((x) => x.role === "counterpoint");
  return {
    ...score,
    voices: score.voices.map((v) =>
      v.role === "cantus" || !kept ? v : { ...v, events: kept.events },
    ),
  };
}
