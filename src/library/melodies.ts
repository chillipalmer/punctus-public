/**
 * Kennan's single melodic line (docs/rulebook-tonal-melody.md §9): the exercises.
 *
 * Write a melody: a key, a metre and a length, after Kennan ch.2. Kennan's own melodies are under
 * copyright, so each exercise has one of the eight original models of fixtures/tonal-melody.json
 * (ML-TM1 to ML-TM8) as the answer Punctus keeps: each breaks no rule and draws no suggestion.
 *
 * Find the error (after Kennan's Workbook p.1, single-line error detection): a model with one
 * note changed, kept only where the change draws exactly one error or warning, at that note, and
 * nothing else above a note (checked by src/library/melodies.test.ts).
 */
import { analyse } from "../counterpoint/analysis";
import type { Finding } from "../counterpoint/types";
import { melodyScore, melodyTokens, type MelodySpec } from "../model/melodyLoader";
import type { Score } from "../model/types";
import { midi, parsePitch, pitchName } from "../music/pitch";

export interface MelodyModel {
  id: string;
  key: string;
  metre: string;
  /** Bars, the final's included, not counting the anacrusis. */
  bars: number;
  /** Beats in the anacrusis. */
  pickup?: number;
  /** The model answer, in the fixture format (fixtures/tonal-melody.json). */
  model: string;
}

/** The eight models, ML-TM1 to ML-TM8 of fixtures/tonal-melody.json. */
export const MELODY_MODELS: readonly MelodyModel[] = [
  {
    id: "tm1",
    key: "C major",
    metre: "4/4",
    bars: 6,
    model:
      "C4 - E4 - G4 - F4 E4 | D4 - G4 - E4 F4 G4 A4 | G4 F4 E4 F4 G4 A4 B4 C5 | D5 - - - C5 B4 A4 G4 | A4 G4 F4 E4 D4 - B3 - | C4 - - - - - - -",
  },
  {
    id: "tm2",
    key: "A minor",
    metre: "3/4",
    bars: 7,
    model:
      "E4 - C4 - B3 A3 | G#3 - A3 - B3 C4 | D4 - E4 - F4 - | E4 - A4 - G#4 A4 | B4 - D5 - C5 B4 | C5 - B4 - G#4 - | A4 - - - - -",
  },
  {
    id: "tm3",
    key: "G major",
    metre: "6/8",
    bars: 5,
    model: "D5 - B4 C5 - A4 | B4 - G4 A4 - F#4 | G4 - E4 C4 - B3 | A3 - C4 B3 - A3 | G3 - - - - -",
  },
  {
    id: "tm4",
    key: "F major",
    metre: "2/4",
    bars: 6,
    model: "F4 G4 A4 F4 | C5 - A4 - | D5 C5 Bb4 A4 | G4 - C5 - | D5 C5 D5 E5 | F5 - - -",
  },
  {
    id: "tm5",
    key: "D minor",
    metre: "4/4",
    bars: 5,
    model:
      "A4 - F4 - D4 - E4 F4 | G4 - E4 - C#4 - D4 E4 | F4 G4 A4 Bb4 A4 - G4 F4 | E4 - G4 - F4 E4 D4 C#4 | D4 - - - - - - -",
  },
  {
    id: "tm6",
    key: "D major",
    metre: "4/4",
    bars: 5,
    pickup: 1,
    model:
      "A3 - | D4 - F#4 - A4 - G4 F#4 | E4 - G4 - B4 - A4 G4 | F#4 G4 A4 B4 C#5 - D5 - | A4 - F#4 - E4 - C#4 - | D4 - - - - -",
  },
  {
    id: "tm7",
    key: "E minor",
    metre: "2/2",
    bars: 6,
    model: "E4 - B4 - | C5 B4 A4 G4 | F#4 - B4 E4 | G4 B4 D5 C5 | B4 - D#4 - | E4 - - -",
  },
  {
    id: "tm8",
    key: "Bb major",
    metre: "3/4",
    bars: 8,
    pickup: 1,
    model:
      "F4 - | Bb4 - D5 - F5 - | G5 - F5 Eb5 D5 C5 | D5 - Bb4 - C5 - | D5 C5 Bb4 A4 G4 F4 | G4 - Eb5 - D5 C5 | Bb4 - C5 - A4 Bb4 | C5 Bb4 A4 G4 F4 A4 | Bb4 - - -",
  },
];

/** The find-the-error melodies: [model, struck note (1-based), its new pitch]. */
export const MELODY_DRILLS: readonly (readonly [string, number, string])[] = [
  ["tm1", 2, "B3"],
  ["tm1", 7, "C5"],
  ["tm1", 31, "B3"],
  ["tm1", 6, "B3"],
  ["tm1", 1, "D4"],
  ["tm2", 10, "G#4"],
  ["tm2", 3, "G3"],
  ["tm2", 6, "D4"],
  ["tm2", 23, "F4"],
  ["tm2", 9, "E4"],
  ["tm3", 4, "F#4"],
  ["tm3", 17, "A3"],
  ["tm3", 13, "G3"],
  ["tm3", 1, "A4"],
  ["tm3", 2, "Bb4"],
  ["tm4", 2, "E4"],
  ["tm4", 7, "G5"],
  ["tm4", 17, "E5"],
  ["tm4", 3, "Bb4"],
  ["tm4", 1, "D4"],
  ["tm5", 3, "B3"],
  ["tm5", 8, "Bb3"],
  ["tm5", 2, "C4"],
  ["tm5", 9, "G4"],
  ["tm5", 24, "B3"],
  ["tm6", 19, "C#4"],
  ["tm6", 2, "C#4"],
  ["tm6", 18, "E4"],
  ["tm6", 22, "C#4"],
  ["tm6", 7, "D4"],
  ["tm7", 3, "F#5"],
  ["tm7", 10, "C#5"],
  ["tm7", 8, "C5"],
  ["tm7", 16, "D#4"],
  ["tm7", 5, "E4"],
  ["tm8", 5, "C6"],
  ["tm8", 4, "A5"],
  ["tm8", 2, "Eb5"],
  ["tm8", 8, "A4"],
];

const ACC: Record<string, string> = { "#": "♯", b: "♭" };
const keyText = (k: string) => k.replace(/^([A-G])([#b])/, (_, s: string, a: string) => s + ACC[a]);
const NUMBER = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

/** "C major, 4/4, six bars", "D major, 4/4, five bars and an anacrusis". */
export const melodyLabel = (m: MelodyModel): string =>
  `${keyText(m.key)}, ${m.metre}, ${NUMBER[m.bars] ?? m.bars} bars${m.pickup ? " and an anacrusis" : ""}`;

const specOf = (m: MelodyModel, melody?: string): MelodySpec => {
  const ps = melodyTokens(m.model)
    .flat()
    .filter((t) => t !== "-")
    .map(parsePitch);
  const lo = ps.reduce((a, b) => (midi(b) < midi(a) ? b : a));
  const hi = ps.reduce((a, b) => (midi(b) > midi(a) ? b : a));
  return {
    id: m.id,
    title: `Write a melody: ${melodyLabel(m)}`,
    key: m.key,
    metre: m.metre,
    bars: m.bars,
    ...(m.pickup ? { pickup: m.pickup } : {}),
    range: [
      pitchName(lo).replace("♯", "#").replace("♭", "b"),
      pitchName(hi).replace("♯", "#").replace("♭", "b"),
    ],
    ...(melody ? { melody } : {}),
    instructions:
      `Write a melody in ${keyText(m.key)}, ${m.metre}, ${NUMBER[m.bars] ?? m.bars} bars` +
      `${m.pickup ? ` after an anacrusis of ${NUMBER[m.pickup]} beat${m.pickup > 1 ? "s" : ""}` : ""}. ` +
      "Make the key clear at the start and end on the tonic, on the downbeat of the last bar. " +
      "Give the line a shape and a high point, move mostly by step, follow leaps with a turn, " +
      "resolve the leading tone, and let a figure or rhythm come back.",
  };
};

export const findMelody = (id: string): MelodyModel | undefined =>
  MELODY_MODELS.find((m) => m.id === id);

/** A blank write-a-melody exercise. */
export function melodyExercise(m: MelodyModel, profile?: { id: string; version: string }): Score {
  const s = melodyScore(specOf(m));
  return profile ? { ...s, profile } : s;
}

/** The answer Punctus keeps for a write-a-melody exercise: its model, or null. */
export function melodyAnswer(score: Score): Score | null {
  const id = (score.context?.exerciseId ?? "").split("-spot-")[0] ?? "";
  const m = findMelody(id);
  if (!m || !score.context?.melody) return null;
  const s = melodyScore(specOf(m, m.model));
  return { ...s, id: score.id, title: score.title, profile: score.profile, context: score.context };
}

/** The model with one struck note changed. */
function changed(m: MelodyModel, note: number, pitch: string): string {
  let k = 0;
  return m.model
    .split("|")
    .map((b) =>
      b
        .trim()
        .split(/\s+/)
        .map((t) => (t === "-" ? t : ++k === note ? pitch : t))
        .join(" "),
    )
    .join(" | ");
}

export interface MelodyDrill {
  score: Score;
  answer: Finding;
}

/** A find-the-error melody: the n-th of MELODY_DRILLS (wrapping), or null. */
export function melodyDrill(
  n: number,
  profile?: { id: string; version: string },
): MelodyDrill | null {
  const d =
    MELODY_DRILLS[((n % MELODY_DRILLS.length) + MELODY_DRILLS.length) % MELODY_DRILLS.length];
  const m = d && findMelody(d[0]);
  if (!d || !m) return null;
  const base = melodyScore({
    ...specOf(m, changed(m, d[1], d[2])),
    id: `${m.id}-spot-${d[1]}`,
    title: `Find the error: a melody in ${keyText(m.key)}, ${m.metre}`,
    instructions:
      "One note of this melody breaks one of Kennan's rules for a single line. Find it, then fix it.",
  });
  const score = profile ? { ...base, profile } : base;
  const answer = analyse(score).findings.find(
    (f) => f.severity === "error" || f.severity === "warning",
  );
  return answer ? { score, answer } : null;
}
