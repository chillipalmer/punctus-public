/**
 * Freer rhythm (docs/rulebook-tonal-rhythm.md §7-8): Kennan's ratios against a cantus in mixed
 * values, the ratio kept per beat (Workbook p.27), 3:1 also in compound metre (Workbook p.20).
 * The cantus KR1-KR6 are Punctus's own; each ratio is offered only where Punctus keeps an answer
 * with no error or warning (Q189), found by tools/tnr_reference.py --search and checked by
 * src/library/kennanRhythm.test.ts. There is no solver for these exercises: the kept answer is
 * the solution shown.
 */
import type { Score } from "../model/types";
import { rhythmFixtureToScore } from "../model/rhythmLoader";
import type { CantusEntry } from "./cantus";

type Position = "above" | "below";
export type RhythmRatio = 2 | 3 | 4;

interface RhythmCantus {
  id: string;
  key: string;
  metre: string;
  /** The cantus: pitches with their value in beats after ":" (default one beat), bars "|". */
  cf: string;
  /** The side the student writes on. */
  side: Position;
  /** The counterpoint's range. */
  range: [string, string];
  /** What the cantus practises. */
  about: string;
}

const RHYTHM_CANTUS: readonly RhythmCantus[] = [
  {
    id: "kennan-kr1",
    key: "C major",
    metre: "4/4",
    cf: "E4:2 D4 C4 | F4 E4 D4:2 | C4:3/2 D4:1/2 E4 D4 | C4:4",
    side: "below",
    range: ["A2", "B3"],
    about: "half notes, a dotted quarter and eighth",
  },
  {
    id: "kennan-kr2",
    key: "G major",
    metre: "6/8",
    cf: "G3 B3 | C4 A3 | D4:2 | E4 C4 | D4 D3 | G3:2",
    side: "above",
    range: ["B3", "D5"],
    about: "compound metre, a note held over the bar's two beats",
  },
  {
    id: "kennan-kr3",
    key: "D minor",
    metre: "2/2",
    cf: "D3 F3 | G3:1/2 A3:1/2 Bb3 | G3 C#3 | D3 F3:1/2 G3:1/2 | A3 A2 | D3:2",
    side: "above",
    range: ["D4", "D5"],
    about: "half-note beats, the cantus moving in quarters within the beat",
  },
  {
    id: "kennan-kr4",
    key: "A minor",
    metre: "12/8",
    cf: "E5 C5 D5 B4 | C5 A4:2/3 B4:1/3 C5 B4 | A4:4",
    side: "below",
    range: ["G3", "A4"],
    about: "compound metre, a quarter and eighth within the beat",
  },
  {
    id: "kennan-kr5",
    key: "F major",
    metre: "3/4",
    cf: "F3:3 | A3 Bb3:2 | G3 C4 A3 | Bb3:2 C4 | F3:3",
    side: "above",
    range: ["C4", "C5"],
    about: "a held bass, the harmony changing above it",
  },
  {
    id: "kennan-kr6",
    key: "Bb major",
    metre: "2/4",
    cf: "D5 C5 | Bb4:3/2 C5:1/2 | D5 Eb5 | F5:2 | G5 F5:1/2 Eb5:1/2 | D5 C5 | Bb4:2",
    side: "below",
    range: ["Bb2", "C4"],
    about: "a dotted quarter and eighth across the beat, eighths within it",
  },
];

/**
 * The kept answer of each exercise offered, one token a pulse ("-" holds a note), by
 * `${cantus}-${side}-${ratio}to1`. The 2:1 answers of KR1, KR3, KR5, KR6 and the 3:1 of KR2 are
 * the models of fixtures/tonal-rhythm.json; KR5 at 3:1 was found by the search. KR4's answers so
 * far lean on a tonic 6/4 on weak beats and 4:1 has none yet, so neither is offered.
 */
export const KENNAN_RHYTHM_ANSWERS: Readonly<Record<string, string>> = {
  "kennan-kr1-below-2to1":
    "C3 E3 D3 C3 B2 E3 F3 G3 | D3 B2 E3 F3 G3 D3 E3 F3 | G3 A3 E3 F3 C3 E3 F3 G3 | C3",
  "kennan-kr2-above-3to1":
    "D5 B4 G4 E4 D4 C4 | E4 D4 C4 E4 A4 C5 | G4 F#4 B4 A4 G4 F#4 | A4 E4 G4 F#4 A4 B4 | C5 D5 B4 F#4 E4 A4 | G4",
  "kennan-kr3-above-2to1":
    "F4 G4 E4 F4 | D4 G4 A4 Bb4 | F4 E4 G4 A4 | F4 E4 D4 G4 | E4 F4 D4 E4 | D4",
  "kennan-kr5-above-2to1":
    "C4 F4 A4 G4 F4 E4 | D4 C4 E4 D4 G4 F4 | Bb4 A4 G4 F4 A4 C5 | G4 A4 Bb4 C5 G4 E4 | F4",
  "kennan-kr5-above-3to1":
    "C4 F4 A4 G4 F4 E4 A4 Bb4 C5 | A4 E4 D4 G4 A4 Bb4 F4 G4 D4 | F4 Bb4 A4 G4 F4 E4 G4 Bb4 A4 | G4 Bb4 A4 G4 Bb4 C5 G4 F4 E4 | F4",
  "kennan-kr6-below-2to1":
    "Bb3 A3 C4 Bb3 | A3 G3 Bb3 F3 | Eb3 D3 F3 G3 | A3 F3 G3 A3 | Bb3 C4 A3 F3 | Bb3 A3 G3 F3 | Bb3",
};

/** A value in beats: "3/2", "2", or nothing for one. */
function beatsOf(s: string): { n: number; d: number } {
  if (!s) return { n: 1, d: 1 };
  const [n, d] = s.split("/").map(Number) as [number, number?];
  return { n, d: d ?? 1 };
}

/** The cantus on a grid of `pulse` tokens a beat; the final is one token. */
export function rhythmTokens(cf: string, pulse: number): string {
  const bars = cf.split("|").map((b) => b.trim().split(/\s+/).filter(Boolean));
  return bars
    .map((bar, bi) => {
      const out: string[] = [];
      for (const [k, item] of bar.entries()) {
        const [pitch, value = ""] = item.split(":") as [string, string?];
        if (bi === bars.length - 1 && k === bar.length - 1) {
          out.push(pitch);
          break;
        }
        const v = beatsOf(value);
        const count = (v.n * pulse) / v.d;
        if (!Number.isInteger(count)) throw new RangeError(`${item} does not fit ${pulse} a beat`);
        out.push(pitch, ...Array.from({ length: count - 1 }, () => "-"));
      }
      return out.join(" ");
    })
    .join(" | ");
}

/** An exercise's id, as the kept answers are keyed. */
const idOf = (e: { id: string }, side: Position, r: RhythmRatio) => `${e.id}-${side}-${r}to1`;

/** The freer-rhythm cantus as library entries (only the tonal stage's florid stages offer them). */
export const KENNAN_RHYTHM_LIBRARY: readonly CantusEntry[] = RHYTHM_CANTUS.map((c) => ({
  id: c.id,
  name: `Punctus ${c.id.replace("kennan-", "").toUpperCase()}, ${c.key}, ${c.metre}`,
  final: c.key[0] as CantusEntry["final"],
  style: "tonal",
  key: c.key,
  metre: c.metre,
  cf: c.cf,
  kennan: [c.side],
  rhythm: true,
  source: `Original (Punctus), in the form of Kennan's Workbook p.27: ${c.about}`,
  origin: "original",
  teacherReviewed: false,
  clean: {
    above: { count: 0, exact: false },
    below: { count: 0, exact: false },
  },
}));

/** The ratios offered on a freer-rhythm cantus (it has a kept answer). */
export const rhythmRatios = (e: CantusEntry, side: Position): RhythmRatio[] =>
  ([2, 3, 4] as const).filter((r) => idOf(e, side, r) in KENNAN_RHYTHM_ANSWERS);

const RATIO_TEXT: Record<RhythmRatio, string> = {
  2: "two notes on each beat",
  3: "three notes on each beat",
  4: "four notes on each beat",
};

/** A freer-rhythm exercise: the cantus locked in its own values, the counterpoint empty. */
export function rhythmExercise(
  e: CantusEntry,
  side: Position,
  ratio: RhythmRatio,
  profile: { id: string; version: string },
): Score {
  const c = RHYTHM_CANTUS.find((x) => x.id === e.id);
  if (!c) throw new RangeError(`${e.id}: not a freer-rhythm cantus`);
  const id = idOf(e, side, ratio);
  const score = rhythmFixtureToScore({
    id,
    description: `Freer rhythm, ${e.name}`,
    key: c.key,
    metre: c.metre,
    ratio,
    cfPosition: side === "above" ? "lower" : "upper",
    cf: rhythmTokens(c.cf, ratio),
    range: c.range,
  });
  const text =
    `Write ${RATIO_TEXT[ratio]} ${side} the cantus, and one note against the last, in ${c.key}. ` +
    "The cantus moves in its own values: keep your notes going against it, beat by beat, even where it holds a note or moves within the beat. " +
    "Each beat implies one chord, read from the note the cantus sounds at the beat; a later cantus note in the beat may be a passing or neighbour tone. " +
    "You may hold a note (Tie, or a longer value) or open with a rest, but keep the motion going.";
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

/** The kept answer of a freer-rhythm exercise, as a score, if it has one. */
export function rhythmAnswer(score: Score): Score | null {
  const id = score.context?.exerciseId ?? "";
  const answer = KENNAN_RHYTHM_ANSWERS[id];
  const c = RHYTHM_CANTUS.find((x) => id.startsWith(`${x.id}-`));
  const ratio = score.context?.ratio?.[0];
  if (!answer || !c || !ratio) return null;
  const built = rhythmFixtureToScore({
    id,
    description: score.title,
    key: c.key,
    metre: c.metre,
    ratio,
    cfPosition: score.voices[0]?.role === "cantus" ? "upper" : "lower",
    cf: rhythmTokens(c.cf, ratio),
    cpt: answer,
  });
  const voices = score.voices.map((v) => {
    if (v.role === "cantus") return v;
    const kept = built.voices.find((x) => x.role === "counterpoint");
    return kept ? { ...v, events: kept.events } : v;
  });
  return { ...score, voices };
}
