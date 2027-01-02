/**
 * Exercises for the tonal stage (docs/rulebook-tonal.md §5): Punctus's own short metred cantus in
 * the form of Kennan's Workbook (pp.3-8: 2-4 bars and a final note, one note per beat, in a major
 * or minor key, in either voice), and the whole-note tonal cantus of the library where a Kennan
 * solution exists. Kennan's own exercises are under copyright and are never shipped.
 */
import { tonalFixtureToScore } from "../model/tonalLoader";
import { dividedFixtureToScore, pulseEvents, pulseGrid } from "../model/dividedLoader";
import { rhythmExercise, rhythmRatios } from "./kennanRhythm";
import { mixedExercise } from "./kennanMixed";
import { add, mul, rat } from "../music/rational";
import { parseKey } from "../counterpoint/tonal/key";
import { PROFILES } from "../counterpoint/profiles";
import type { Score } from "../model/types";
import type { CantusEntry } from "./cantus";
import { counterpointExercise, type Position } from "./exercises";
import { midi, parsePitch, pitchName, type Pitch } from "../music/pitch";

export const KENNAN_PROFILE = "kennan-tonal-1to1";

/** The kept answers of "answer the sequence" (library/sequences.ts; kept here to avoid a cycle). */
const SEQUENCE_ANSWERS: Readonly<Record<string, string>> = {
  "seq-cantus-1-below-2to1": "C4 B3 A3 G3 B3 C4 D4 A3 E4 D4 C4 B3 D4 E4 F4 G4 C4",
};

/**
 * Is this a tonal stage's profile (it judges key frames by Kennan's rules)? Kennan's own, or a
 * profile based on it (Bach practice).
 */
export function isTonalProfile(id: string | undefined): boolean {
  for (let p = id === undefined ? undefined : PROFILES[id], hops = 0; p && hops < 8; hops++) {
    if (p.rules["TN.VERT.DISSONANT"] !== undefined) return true;
    p = p.basedOn ? PROFILES[p.basedOn.id] : undefined;
  }
  return false;
}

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

/** A chromatic cantus (Kennan ch.5): applied chords and the Neapolitan in one key. */
const chromaticOriginal = (
  id: string,
  key: string,
  metre: string,
  cf: string,
  side: Position,
): CantusEntry => ({
  ...original(id, key, metre, cf, side),
  name: `Punctus ${id.replace("kennan-", "").toUpperCase()} (chromatic), ${key}, ${metre}`,
  source: "Original (Punctus), after Kennan's chromatic exercises (Counterpoint ch.5)",
  chromatic: true,
});

/**
 * A cantus in two phrases (rulebook-tonal-harmonic-rhythm.md §8): the first phrase ends inside
 * it, on the note `phrase`, where the counterpoint makes an interior cadence, authentic,
 * deceptive or half (Kennan pp.28-29, Ex.16-17).
 */
const phrasedOriginal = (
  id: string,
  key: string,
  metre: string,
  cf: string,
  side: Position,
  phrase: number,
  cptHigh?: string,
): CantusEntry => ({
  ...original(id, key, metre, cf, side),
  ...(cptHigh ? { cptHigh } : {}),
  name: `Punctus ${id.replace("kennan-", "").toUpperCase()} (two phrases), ${key}, ${metre}`,
  source: "Original (Punctus), after Kennan's interior cadences (Counterpoint pp.28-29)",
  phrases: [phrase],
});

/**
 * A diatonic cantus with a beat marked * (Workbook p.15; rulebook-tonal-task-variety.md §4): the
 * student implies an altered harmony there, usually a secondary dominant of the next chord. The
 * cantus is one of K1-K10; the mark is placed where Punctus keeps a clean answer.
 */
const markedOriginal = (
  id: string,
  key: string,
  metre: string,
  cf: string,
  side: Position,
  marks: readonly number[],
): CantusEntry => ({
  ...original(id, key, metre, cf, side),
  name: `Punctus ${id.replace("kennan-", "").replace(/m$/, "").toUpperCase()} (marked *), ${key}, ${metre}`,
  source:
    "Original (Punctus), in the form of Kennan's Workbook p.15 (imply an altered harmony at the points marked *)",
  chromatic: true,
  marks,
});

/**
 * A modulating cantus (rulebook-tonal-modulation.md §8): it begins in the plan's first key and
 * turns through a pivot chord to each next one, closely related (Kennan pp.53-54).
 */
const modulatingOriginal = (
  id: string,
  keys: string,
  metre: string,
  cf: string,
  side: Position,
): CantusEntry => {
  const plan = keys.split(">");
  return {
    ...original(id, plan[0] as string, metre, cf, side),
    name: `Punctus ${id.replace("kennan-", "").toUpperCase()} (modulating), ${plan.join(" to ")}, ${metre}`,
    source: "Original (Punctus), after Kennan's common-chord modulation (Counterpoint pp.53-54)",
    chromatic: true,
    keys: plan,
  };
};

/** A modulating cantus whose key plan only Bach practice offers (rulebook-bach-practice.md §3b). */
const bachPlan = (...args: Parameters<typeof modulatingOriginal>): CantusEntry => ({
  ...modulatingOriginal(...args),
  source: "Original (Punctus), on a key plan common in Bach (rulebook-bach-practice.md §3b)",
  profiles: ["bach-practice"],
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
  // two phrases (rulebook-tonal-harmonic-rhythm.md §8): the cantus of
  // fixtures/tonal-harmonic-rhythm.json, a breath mark where the first phrase ends
  phrasedOriginal(
    "kennan-kp1",
    "C major",
    "4/4",
    "E5 F5 D5 B4 | C5 E5 G5 F5 | E5 C5 A4 B4 | C5",
    "below",
    5,
  ),
  phrasedOriginal(
    "kennan-kp2",
    "A minor",
    "3/4",
    "A2 B2 C3 | D3 B2 C3 | E3 D3 C3 | F3 D3 E3 | A2",
    "above",
    7,
  ),
  phrasedOriginal(
    "kennan-kp3",
    "G major",
    "4/4",
    "B4 C5 A4 F#4 | G4 B4 E5 D5 | C5 E5 B4 A4 | G4",
    "below",
    5,
    // the cantus climbs to E5: a bass up to D4 lies too far below it
    "E4",
  ),
  // chromatic (rulebook-tonal-chromatic.md §8): the cantus of fixtures/tonal-chromatic.json and
  // tonal-chromatic-florid.json, each with its model there as the kept answer
  chromaticOriginal("kennan-kc1", "C major", "4/4", "G4 A4 Bb4 A4 | B4 C#5 D5 B4 | C5", "below"),
  chromaticOriginal(
    "kennan-kc2",
    "A minor",
    "3/4",
    "A3 B3 C4 | D4 D#4 E4 | C4 D4 E4 | A3",
    "above",
  ),
  chromaticOriginal(
    "kennan-kc3",
    "G major",
    "4/4",
    "B4 C5 D5 E5 | F5 E5 D5 C#5 | D5 C5 B4 A4 | G4",
    "below",
  ),
  chromaticOriginal(
    "kennan-kc4",
    "D minor",
    "3/4",
    "D3 C#3 D3 | F3 G3 G#3 | A3 G3 A3 | D3",
    "above",
  ),
  chromaticOriginal(
    "kennan-kc5",
    "F major",
    "3/4",
    "A4 Bb4 C5 | B4 C5 A4 | Bb4 G4 E4 | F4",
    "below",
  ),
  chromaticOriginal(
    "kennan-kc6",
    "D major",
    "4/4",
    "D3 F#3 G3 G#3 | A3 B3 A#3 B3 | E3 G3 A3 A2 | D3",
    "above",
  ),
  chromaticOriginal(
    "kennan-kc7",
    "E minor",
    "3/4",
    "B4 C5 B4 | A#4 B4 G4 | F#4 E4 D#4 | E4",
    "below",
  ),
  chromaticOriginal(
    "kennan-kc8",
    "Bb major",
    "4/4",
    "Bb2 D3 Eb3 E3 | F3 G3 F#3 G3 | C3 Eb3 F3 F2 | Bb2",
    "above",
  ),
  chromaticOriginal(
    "kennan-kc9",
    "G minor",
    "4/4",
    "D5 C5 Bb4 B4 | C5 D5 Eb5 C#5 | D5 Bb4 A4 F#4 | G4",
    "below",
  ),
  chromaticOriginal(
    "kennan-kc10",
    "A major",
    "3/4",
    "C#5 D5 D#5 | E5 F#5 E5 | A#4 B4 G#4 | A4",
    "below",
  ),
  // modulating (rulebook-tonal-modulation.md §8): KM1-KM8 are the cantus of
  // fixtures/tonal-modulation.json, each with its model there as the kept answer
  modulatingOriginal(
    "kennan-km1",
    "C major>G major",
    "4/4",
    "E4 D4 C4 E4 | F#4 G4 A4 B4 | C5 B4 A4 F#4 | G4",
    "below",
  ),
  modulatingOriginal(
    "kennan-km2",
    "A minor>C major",
    "3/4",
    "A3 D3 E3 | A3 F3 G3 | C3 F3 D3 | E3 F3 G3 | C3",
    "above",
  ),
  modulatingOriginal(
    "kennan-km3",
    "C major>G major>C major",
    "4/4",
    "E4 G4 F4 E4 | A4 B4 A4 F#4 | G4 B4 A4 G4 | F4 E4 F4 D4 | C4",
    "below",
  ),
  modulatingOriginal(
    "kennan-km4",
    "D major>A major",
    "3/4",
    "D4 B3 A3 | G#3 A3 B3 | C#4 A3 G#3 | F#3 G#3 E3 | A3",
    "above",
  ),
  modulatingOriginal(
    "kennan-km5",
    "G major>E minor",
    "4/4",
    "G4 B4 A4 D5 | C5 B4 A4 C5 | B4 A4 G4 B4 | A4 G4 F#4 D#4 | E4",
    "below",
  ),
  modulatingOriginal(
    "kennan-km6",
    "D minor>A minor",
    "3/4",
    "D3 F3 E3 | D3 Bb2 A2 | D3 C3 B2 | C3 D3 E3 | A2",
    "above",
  ),
  modulatingOriginal(
    "kennan-km7",
    "F major>C major",
    "3/4",
    "A4 G4 F4 | Bb4 A4 G4 | A4 B4 C5 | G4 E4 D4 | C4",
    "below",
  ),
  modulatingOriginal(
    "kennan-km8",
    "E minor>G major>E minor",
    "4/4",
    "E3 B2 C3 A2 | B2 D3 G2 E3 | C3 A2 B2 G2 | A2 C3 F#2 B2 | E2",
    "above",
  ),
  // the key plans Bach uses beyond Kennan's, offered under Bach practice alone
  // (rulebook-bach-practice.md §3b); the models are fixtures/bach-harmony.json BH-PLAN-*
  bachPlan(
    "kennan-km9",
    "C major>D minor",
    "4/4",
    "E4 F4 D4 E4 | F4 A4 G4 F4 | E4 F4 E4 C#4 | D4",
    "below",
  ),
  bachPlan(
    "kennan-km10",
    "A minor>D minor",
    "4/4",
    "A4 B4 C5 A4 | D5 C5 Bb4 A4 | G4 A4 F4 E4 | D4",
    "below",
  ),
  // marked * (rulebook-tonal-task-variety.md §4): K cantus with one beat where an altered harmony
  // is implied; the kept answer is fixtures/tonal-task-variety.json TV-MARK-*
  markedOriginal("kennan-k1m", "C major", "4/4", "E5 D5 C5 G4 | A4 F4 G4 B4 | C5", "below", [5]),
  markedOriginal("kennan-k3m", "G major", "2/2", "D3 | G2 B2 | C3 E3 | A2 D3 | G2", "above", [3]),
  markedOriginal("kennan-k4m", "F major", "4/2", "A4 C5 Bb4 A4 | G4 F4 D4 E4 | F4", "below", [7]),
  markedOriginal("kennan-k5m", "G major", "4/4", "G2 C3 B2 E3 | C3 A2 D3 D3 | G2", "above", [4]),
  markedOriginal(
    "kennan-k6m",
    "D major",
    "3/4",
    "F#4 A4 G4 | B4 A4 G4 | F#4 G4 E4 | D4",
    "below",
    [7],
  ),
  markedOriginal(
    "kennan-k7m",
    "Bb major",
    "3/4",
    "D5 C5 Bb4 | Eb5 D5 C5 | F4 G4 A4 | Bb4",
    "below",
    [8],
  ),
  markedOriginal(
    "kennan-k8m",
    "F major",
    "4/4",
    "C5 | A4 G4 F4 Bb4 | A4 D5 C5 Bb4 | A4 Bb4 G4 E4 | F4",
    "below",
    [2],
  ),
  markedOriginal(
    "kennan-k10m",
    "E major",
    "2/2",
    "E3 G#3 | A3 F#3 | G#3 C#3 | A2 B2 | E3",
    "above",
    [2],
  ),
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
/** Divided activity (stage V): the pulse, 2, 3 or 4 notes a beat between the two voices. */
export type DividedStage = "div2" | "div3" | "div4";
/**
 * A stage of the tonal course: 1:1, florid, syncopation (stage IV, Kennan's fourth species) or
 * divided activity (stage V).
 */
export type KennanStage = 1 | FloridRatio | "sync" | DividedStage | "mixed";

const isDividedStage = (s: KennanStage): s is DividedStage =>
  s === "div2" || s === "div3" || s === "div4";

const PULSE_TEXT: Record<DividedStage, string> = {
  div2: "eighth notes",
  div3: "triplet eighths",
  div4: "sixteenth notes",
};

/**
 * A Kennan exercise on a cantus of the tonal stage, on the given side: 1:1 (stage I), or florid
 * with `ratio` notes against each beat and one against the last (rulebook-tonal-florid.md),
 * offered on the metred cantus only.
 */
export function kennanExercise(e: CantusEntry, position: Position, ratio: KennanStage = 1): Score {
  const profile = PROFILES[KENNAN_PROFILE];
  const ref = { id: KENNAN_PROFILE, version: profile?.version ?? "" };
  if (isDividedStage(ratio)) return dividedExercise(e, position, ratio, ref);
  // the florid stage: the figure changes from beat to beat (rulebook-tonal-mixed.md)
  if (ratio === "mixed") return mixedExercise(e, position, ref);
  if (e.rhythm) {
    if (typeof ratio !== "number" || ratio === 1)
      throw new RangeError(`${e.id}: freer rhythm has no ${ratio === 1 ? "1:1" : ratio} exercise`);
    return rhythmExercise(e, position, ratio, ref);
  }
  const text =
    ratio === "sync"
      ? `Write a syncopated line ${position} the cantus, in ${keyText(e)}: each note enters half-way through a beat and is tied over into the next, and the last falls on the last beat. ` +
        "A tied note must be a chord tone of the new beat, or a suspension that steps down to a chord tone (or, rarely, an anticipation). Enter the notes off the beat; each is tied over for you."
      : ratio === 1 || isDividedStage(ratio)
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
      ...(e.chromatic ? { chromatic: true } : {}),
      ...(e.keys ? { keys: e.keys.join(">") } : {}),
      ...(e.phrases ? { phrases: [...e.phrases] } : {}),
      ...(e.marks ? { marks: [...e.marks] } : {}),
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
              range: { low: parsePitch(r.low), high: parsePitch(e.cptHigh ?? r.high) },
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
  const plan = (e.keys ?? []).map((k) => k.replace("b ", "♭ ").replace("# ", "♯ "));
  const phraseText = e.phrases?.length
    ? ` The cantus has two phrases: where the breath mark ends the first (beat ${e.phrases.join(", ")}), make a cadence, V–I, V–vi or a half cadence on V, and keep the counterpoint moving through it.`
    : "";
  const markText = e.marks?.length
    ? ` Beat ${e.marks.join(" and ")} is marked *: imply an altered harmony there, in most cases a secondary dominant of the next chord (a raised note often works as its third, a lowered one as its seventh).`
    : "";
  const chromaticText = e.keys
    ? ` Modulate from ${plan.join(" to ")}: turn to each new key through a pivot chord the two keys share (I in C = IV in G), let the new key sound a note the old one lacks, and confirm it with a cadence, V to I. Applied chords are allowed as in the chromatic exercises; Punctus reads the keys once every beat is filled.`
    : e.chromatic
      ? " Chromatic notes are allowed as members of applied chords (V/V, V7/IV, vii°7/V…) or the Neapolitan: raise a note going up, lower it going down, let a raised note rise a half step to the root of the chord it leads to, and keep a note and its alteration in the same voice."
      : "";
  return {
    ...score,
    profile: ref,
    context: {
      ...(score.context as NonNullable<Score["context"]>),
      instructions: { text: text + phraseText + markText + chromaticText },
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
  // two phrases (fixtures/tonal-harmonic-rhythm-florid.json HR2-CAD-KP1-3)
  "kennan-kp1-below-2to1":
    "E3 C3 G3 A3 B3 D4 G3 D3 A3 D4 C4 A3 B3 G3 A3 D4 B3 C4 E3 F3 C3 D3 C3 G3 C3",
  "kennan-kp2-above-2to1":
    "C4 D4 B3 D4 E4 B3 A3 E4 F4 A4 G4 D4 E4 A4 B4 E5 E4 B3 A3 E4 F4 E4 D4 B3 A3",
  "kennan-kp3-below-2to1":
    "G3 D3 C3 D3 B2 C3 D3 C3 G3 D3 D4 A3 B3 E4 A3 G3 E4 D4 C4 D4 D3 B2 D3 C3 G3",
  "kennan-k10-above-2to1": "B4 A4 B4 A4 G#4 F#4 E4 A4 B4 A4 C#5 E5 G#4 A4 G#4 F#4 E4",
  "kennan-k10-above-3to1":
    "E4 F#4 E4 D#4 E4 D#4 F#4 E4 F#4 E4 D#4 E4 F#4 G#4 A4 E4 F#4 E4 D#4 E4 D#4 E4 C#4 D#4 E4",
  // chromatic (fixtures/tonal-chromatic-florid.json: the models C2-KC1/KC4, the rest found by
  // the solver or a search seeded from the kept 1:1 and 2:1 answers, kept there as
  // C2/C3/C4-KC*-ANSWER)
  "kennan-kc1-below-2to1": "C3 E3 F3 D3 E3 G3 F3 A3 G3 G#3 A3 G3 F3 F#3 G3 D3 C3",
  "kennan-kc4-above-2to1": "F4 A4 G4 E4 F4 D4 A4 C5 Bb4 G4 B4 D5 C#5 E5 Eb5 D5 C#5 E5 D5",
  "kennan-kc2-above-2to1": "A4 C5 D5 E5 F5 E5 F5 E5 G5 F#5 F5 E5 F5 E5 F5 D5 C5 B4 C5",
  "kennan-kc3-below-2to1":
    "G3 F#3 A3 G3 B3 D4 C4 D4 B3 D4 C4 A3 B3 D4 A3 B3 F#3 G3 A3 B3 G3 B3 D4 F#3 G3",
  "kennan-kc5-below-2to1": "F3 E3 F3 G3 A3 G3 F3 E3 D3 C3 D3 C3 D3 E3 F3 G3 F3 C4 F3",
  "kennan-kc6-above-2to1":
    "A4 B4 C5 B4 A4 G4 A4 B4 A4 B4 G4 F4 E4 G4 E4 F#4 E4 F4 E4 F4 E4 D4 E4 D4 F#4",
  "kennan-kc7-below-2to1": "E3 G3 E3 F3 G3 F3 E3 D3 C3 B2 D3 C3 D3 D#3 E3 D3 C3 B2 E3",
  "kennan-kc8-above-2to1":
    "F4 Fb4 Eb4 D4 G4 A4 Bb4 A4 G4 F4 A4 Bb4 B4 C5 Bb4 C5 Bb4 C5 D5 C5 B4 C5 E4 F4 D4",
  "kennan-kc9-below-2to1":
    "G3 F3 E3 F3 D3 Eb3 F3 D3 C3 D3 E3 F#3 G3 F3 E3 G3 A3 D4 C4 D4 C4 D4 C4 D4 G3",
  "kennan-kc10-below-2to1": "A3 B3 A3 B3 C4 B3 A3 G#3 G3 F#3 G3 D3 E3 C3 B2 D3 E3 D3 A3",
  "kennan-kc1-below-3to1":
    "C4 B3 C4 Db4 C4 A3 G3 E3 F3 G3 A3 C4 A3 G3 Gb3 F3 E3 F3 G3 A3 F3 G3 A3 G3 C4",
  "kennan-kc2-above-3to1":
    "C5 B4 C5 D5 E5 F5 E5 F5 G5 B4 C5 B4 A4 Bb4 A4 G#4 A4 B4 A4 B4 C5 B4 C5 D5 G#4 A4 B4 A4",
  "kennan-kc4-above-3to1":
    "F4 E4 F4 G4 F4 E4 F4 E4 F4 D4 E4 D4 E4 F4 G4 D4 E4 D4 C#4 D4 C#4 E4 F4 G4 C#4 C4 C#4 D4",
  "kennan-kc5-below-3to1":
    "A2 F2 A2 D3 E3 D3 E3 F3 E3 F3 D3 F3 E3 D3 C3 F3 E3 D3 G3 A3 F3 E3 D3 E3 C3 D3 C3 F3",
  "kennan-kc1-below-4to1":
    "E3 F3 E3 G3 F3 E3 F3 G3 E3 F3 G3 Gb3 F3 E3 D3 C3 G3 E3 F3 E3 A3 G3 E3 G3 F3 E3 D3 F3 G3 Ab3 G3 A3 C3",
  "kennan-kc3-below-3to1":
    "G3 B3 C4 A3 B3 C4 B3 A3 G3 C4 D4 C4 B3 A3 G3 C4 A3 G3 B3 A3 G3 A3 G3 A3 F#3 A3 G3 A3 F#3 E3 G3 B3 C4 D4 C4 D4 G3",
  "kennan-kc6-above-3to1":
    "A4 B4 A4 C5 A4 G4 B4 D5 C#5 D5 B4 C#5 A4 E4 D4 G4 D4 C#4 E4 D4 F#4 E4 D4 C#4 E4 D4 F#4 E4 G4 F#4 E4 D4 C#4 E4 F#4 G4 F#4",
  "kennan-kc7-below-3to1":
    "E3 F#3 E3 F#3 E3 F#3 G3 D3 C3 E3 F#3 D3 D#3 A#2 B2 C#3 D#3 E3 D3 C#3 D3 C3 D3 C3 B2 E3 F#3 E3",
  "kennan-kc8-above-3to1":
    "F4 Eb4 F4 Eb4 F4 D4 G4 Bb4 A4 Bb4 G4 F4 A4 Bb4 C5 G4 Bb4 C5 B4 C5 A4 Bb4 A4 D5 Bb4 C5 A4 G4 F4 Eb4 D4 Eb4 D4 E4 F4 C4 D4",
  "kennan-kc9-below-3to1":
    "G3 F3 Eb3 E3 F3 E3 G3 E3 F#3 F3 Eb3 D3 Eb3 D3 G3 Bb3 F3 F#3 G3 A3 Bb3 A3 G3 F3 F#3 G3 A3 E3 F#3 E3 F#3 F3 Eb3 D3 G3 A3 G3",
  "kennan-kc10-below-3to1":
    "A3 D4 C#4 B3 C#4 G#3 B#3 C#4 G#3 C#4 B3 C#4 B3 A3 B3 G3 G#3 E3 F#3 E3 F#3 D3 E3 D3 E3 F#3 E3 A3",
  "kennan-kc2-above-4to1":
    "E5 F#5 G#5 A5 E5 D5 E5 D5 F5 E5 F#5 G#5 A5 G5 F#5 F5 A5 G5 F5 F#5 G#5 F#5 G#5 F#5 A5 G5 F5 G5 E5 F#5 F5 E5 D5 C5 E5 D5 C5",
  "kennan-kc3-below-4to1":
    "G3 F#3 G3 F#3 A3 B3 A3 G3 B3 C4 D4 B3 C4 B3 A3 C4 B3 C4 D4 E4 C4 D4 E4 C4 B3 A3 B3 G3 A3 B3 A3 B3 F#3 A3 G3 F#3 A3 G3 B3 A3 G3 A3 B3 C4 D4 B3 C4 D4 G3",
  "kennan-kc4-above-4to1":
    "F4 G4 F4 A4 G4 F4 G4 E4 F4 E4 D4 F4 A4 F4 G4 A4 E4 D4 C4 B3 D4 E4 D4 C4 C#4 D4 C#4 D4 E4 F4 E4 D4 C#4 D4 B3 C#4 D4",
  "kennan-kc5-below-4to1":
    "F3 G3 A3 Bb3 F3 A3 G3 A3 E3 D3 E3 D3 F3 D3 C3 D3 E3 F3 E3 G3 F3 G3 A3 Bb3 G3 A3 G3 F3 E3 D3 E3 D3 C3 Bb2 D3 C3 F3",
  "kennan-kc6-above-4to1":
    "D5 C#5 D5 C#5 C5 D5 E5 C#5 A4 B4 C#5 B4 D5 C#5 B4 D5 C#5 B4 C#5 D5 B4 D5 E5 F#5 C#5 D5 C#5 B4 D5 E5 D5 E5 C#5 A4 G4 A4 E4 F#4 G4 A4 E4 F#4 G4 F#4 A4 G4 A4 G4 F#4",
  "kennan-kc7-below-4to1":
    "E3 F#3 G3 F#3 E3 D#3 E3 F#3 G3 F#3 E3 G3 F#3 G3 F#3 E3 D#3 C#3 D#3 B2 D3 C#3 D#3 C#3 D3 D#3 B2 A2 C3 B2 C#3 C3 B2 C3 B2 A2 E3",
  "kennan-kc8-above-4to1":
    "F4 G4 F4 Eb4 Ab4 G4 F4 A4 G4 Bb4 A4 G4 Bb4 A4 G4 F4 A4 C5 Bb4 A4 G4 Bb4 C5 D5 A4 Bb4 C5 D5 Bb4 A4 C5 Bb4 A4 G4 F4 Eb4 G4 F4 Eb4 F4 D4 Eb4 C4 D4 E4 F4 G4 Eb4 D4",
  "kennan-kc9-below-4to1":
    "Bb3 C4 Bb3 D4 A3 C4 Bb3 A3 G3 F#3 E3 Eb3 F3 D3 E3 F3 Eb3 F3 Eb3 G3 Bb3 A3 Bb3 A3 G3 A3 G3 F#3 A3 Bb3 A3 G3 F#3 E3 F#3 G3 E3 F3 E3 F3 F#3 D3 E3 F#3 D3 Eb3 D3 C3 G3",
  "kennan-kc10-below-4to1":
    "A3 B3 C#4 D4 A3 B3 A3 G#3 B#3 B3 A3 B3 C#4 B3 A3 G#3 G3 F#3 G#3 A3 G3 G#3 E3 D3 F#3 G#3 E3 F#3 D3 B2 C#3 B2 E3 F#3 E3 D3 A3",
  "kennan-k10-above-4to1":
    "E5 B4 A4 B4 E4 A4 B4 A4 G#4 F#4 A4 B4 C#5 B4 A4 B4 E4 F#4 E4 D#4 F#4 E4 D#4 E4 C#4 E4 D#4 E4 C#4 E4 D#4 C#4 G#4",
};

/**
 * The kept 1:1 answer of each chromatic cantus: KC1-KC3 the models of fixtures/tonal-chromatic.json,
 * the rest found by the solver and kept there as C1-KC*-ANSWER (checked by the reference too).
 */
export const KENNAN_CHROMATIC_ANSWERS: Readonly<Record<string, string>> = {
  "kennan-kc1-below": "E3 F3 E3 F3 G3 A3 F3 G3 C3",
  "kennan-kc2-above": "C5 D5 E5 B4 A4 G#4 A4 B4 G#4 A4",
  "kennan-kc3-below": "G3 A3 B3 C4 B3 C4 B3 A3 F#3 A3 G3 D4 G3",
  "kennan-kc5-below": "A2 D3 E3 F3 E3 F3 G3 E3 C3 F3",
  "kennan-kc6-above": "D5 C5 B4 D5 C#5 B4 C#5 D5 C#5 E5 E4 A4 F#4",
  "kennan-kc7-below": "E3 F#3 G3 F#3 D#3 C#3 D3 C3 B2 E3",
  "kennan-kc8-above": "F4 Ab4 G4 Bb4 A4 G4 A4 Bb4 A4 G4 D4 F4 D4",
  "kennan-kc9-below": "Bb3 A3 G3 F3 Eb3 Bb3 Ab3 A3 F#3 E3 F#3 D3 G3",
  "kennan-kc10-below": "A3 B3 B#3 C#4 B3 E3 F#3 D3 E3 A3",
  // marked * (fixtures/tonal-task-variety.json TV-MARK-*)
  "kennan-k1m-below": "E3 F3 C3 E3 C#3 D3 E3 G3 C3",
  "kennan-k3m-above": "A3 G3 F3 E3 G3 C4 A3 G3",
  "kennan-k4m-below": "F3 C3 D3 C3 Bb2 A2 B2 C3 F2",
  "kennan-k5m-above": "D4 E4 G3 G#3 A3 C4 B3 A3 B3",
  "kennan-k6m-below": "D4 C#4 B3 G3 A3 B3 D#3 E3 A3 D3",
  "kennan-k7m-below": "D3 Eb3 G3 A3 Bb3 A3 Bb3 E3 F3 Bb3",
  "kennan-k8m-below": "E3 F#3 G3 A3 G3 F3 Bb3 A3 Bb3 C4 D4 Bb3 C4 F3",
  "kennan-k10m-above": "B4 D5 C#5 D#5 D#4 E4 F#4 D#4 E4",
};

/**
 * The kept 1:1 answer of each modulating cantus (rulebook-tonal-modulation.md §8): KM1-KM8 the
 * models of fixtures/tonal-modulation.json (KM5-KM8 found by tools/tnm_reference.py --search). The solver does not search modulating exercises (the reading
 * waits for every beat), so this answer is the one shown.
 */
export const KENNAN_MODULATION_ANSWERS: Readonly<Record<string, string>> = {
  "kennan-km1-below": "C3 G3 A3 C3 D3 B2 C3 G3 E3 G3 C3 D3 G2",
  "kennan-km2-above": "C4 A4 G#4 A4 D5 B4 C5 A4 F4 C5 A4 B4 C5",
  "kennan-km3-below": "E3 C3 D3 C3 C4 B3 C4 D4 G3 D3 F3 E3 D3 E3 D3 G3 C3",
  "kennan-km4-above": "F#4 G#4 A4 D5 C#5 B4 A4 C#5 B4 C#5 B4 G#4 A4",
  "kennan-km5-below": "B3 D4 C4 B3 A3 G3 F#3 E3 G3 A3 B3 E3 F#3 E3 D#3 B3 E3",
  "kennan-km6-above": "A4 D5 C5 Bb4 G4 A4 F4 G4 G#4 G4 F#4 G#4 A4",
  "kennan-km7-below": "F3 G3 A3 G3 F3 E3 F3 D3 C3 B2 C3 G3 C3",
  "kennan-km8-above": "G4 D4 E4 F#4 G4 F#4 G4 C4 A4 F#4 D4 G4 F#4 E4 F#4 D#4 E4",
  // Bach practice's two plans: fixtures/bach-harmony.json BH-PLAN-MAJOR-II and -MINOR-IV
  "kennan-km9-below": "C4 A3 B3 Bb3 A3 C4 B3 A3 Bb3 A3 G3 A3 D3",
  "kennan-km10-below": "C4 B3 A3 C4 Bb3 A3 G3 A3 Bb3 C#3 D3 A3 D3",
};

/** Is a cantus offered in stage I on this side? A chromatic one only with a kept answer. */
export const oneToOneOffered = (e: CantusEntry, side: Position): boolean =>
  e.rhythm
    ? false
    : e.keys
      ? `${e.id}-${side}` in KENNAN_MODULATION_ANSWERS
      : !e.chromatic || `${e.id}-${side}` in KENNAN_CHROMATIC_ANSWERS;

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
 * Elaborate a 1:1 into 2:1 (Kennan pp.46-48, Workbook p.19; rulebook-tonal-task-variety.md §2):
 * the kept answer for the Punctus frame (the given 1:1, KENNAN_BASES) of each cantus where one
 * was found (fixtures/tonal-task-variety.json, TV-ELAB-*), one pitch per position of the line.
 */
export const KENNAN_ELABORATE_ANSWERS: Readonly<Record<string, string>> = {
  "kennan-k1-below-e2-punctus": "E3 C3 F3 A3 C3 F3 E3 G3 F3 E3 A3 F3 E3 D3 G3 D3 C3",
  "kennan-k2-above-e2-punctus": "E4 G#4 A4 B4 C5 D5 B4 F#4 A4 G#4 B4 F#4 A4 G#4 B4 A4 G#4 F#4 A4",
  "kennan-k4-below-e2-punctus": "F3 D3 C3 E3 D3 F3 C3 D3 Bb2 G2 A2 G2 Bb2 A2 C3 G2 F2",
  "kennan-k9-below-e2-punctus":
    "G3 F#3 A3 Bb3 G3 F#3 A3 C4 Bb3 A3 G3 Bb3 C4 A3 Bb3 C4 A3 G3 Bb3 D4 C4 Bb3 D4 A3 G3",
};

/** The side the given 1:1 of a metred cantus is on (the side of its Stage I answer). */
export function baseSide(e: CantusEntry): Position | null {
  const b = KENNAN_BASES[e.id];
  if (!b) return null;
  const cf = e.cf
    .split(/[\s|]+/)
    .filter(Boolean)
    .map(parsePitch);
  const lo = b.split(" ").map(parsePitch);
  return midi(lo[0] as Pitch) > midi(cf[0] as Pitch) ? "above" : "below";
}

/** Is the Punctus frame of this cantus offered for elaboration on this side? */
export const elaborateOffered = (e: CantusEntry, side: Position): boolean =>
  `${e.id}-${side}-e2-punctus` in KENNAN_ELABORATE_ANSWERS;

/**
 * Elaborate a 1:1 frame into 2:1: the Stage II exercise with the frame's notes entered, and
 * locked, on the beats; the student fills the notes between (TV.ELABORATE.FRAME checks the frame
 * is kept).
 */
export function elaborateTonalExercise(
  e: CantusEntry,
  position: Position,
  frame: readonly Pitch[],
  origin: "punctus" | "own",
): Score {
  const base = kennanExercise(e, position, 2);
  const id = `${e.id}-${position}-e2-${origin}`;
  const voices = base.voices.map((v) =>
    v.role !== "counterpoint"
      ? v
      : {
          ...v,
          events: v.events.map((x, i) => {
            const p = i % 2 === 0 ? frame[i / 2] : undefined;
            return p
              ? {
                  id: x.id,
                  onset: x.onset,
                  duration: x.duration,
                  locked: true,
                  kind: "note" as const,
                  pitch: p,
                  tieToNext: false,
                }
              : x;
          }),
        },
  );
  const context = base.context as NonNullable<Score["context"]>;
  const whose =
    origin === "own"
      ? "your own note-against-note counterpoint"
      : "a note-against-note counterpoint";
  return {
    ...base,
    id,
    title: `Elaborate into 2:1 ${position}, ${e.name}`,
    voices,
    context: {
      ...context,
      exerciseId: id,
      elaborate: { frame: frame.map(pitchName), origin },
      instructions: {
        text:
          `The notes on the beats are ${whose} ${position} the cantus, in ${keyText(e)}. Elaborate it into two notes against one: ` +
          "add a note after each beat, a passing tone, a neighbour or a leap to another tone of the beat's chord, so that the line moves on to the next frame note (Kennan pp.46-48). Watch for parallel fifths and octaves the new notes make, or keep from the frame, and for too many arpeggios.",
      },
    },
  };
}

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
  const line =
    KENNAN_FLORID_ANSWERS[id] ??
    KENNAN_ELABORATE_ANSWERS[id] ??
    KENNAN_CHROMATIC_ANSWERS[id] ??
    KENNAN_MODULATION_ANSWERS[id] ??
    SEQUENCE_ANSWERS[id];
  return line ? line.split(" ").map(parsePitch) : null;
}

/** Is a metred cantus offered in stage IV on this side (it has a kept answer)? */
export const syncOffered = (e: CantusEntry, side: Position): boolean =>
  `${e.id}-${side}-sync` in KENNAN_SYNC_ANSWERS;

/** The ratios a metred cantus is offered in (those with a kept answer). */
export const floridRatios = (e: CantusEntry, side: Position): FloridRatio[] =>
  e.rhythm
    ? rhythmRatios(e, side)
    : ([2, 3, 4] as const).filter((r) => `${e.id}-${side}-${r}to1` in KENNAN_FLORID_ANSWERS);
/**
 * The given 1:1 setting of each metred cantus for divided activity (stage V,
 * rulebook-tonal-divided.md): the counterpoint, one note per beat. K1, K3, K4 and K5 are the
 * models of fixtures/tonal-first.json; the rest were found by the solver, with no error or warning.
 */
export const KENNAN_BASES: Readonly<Record<string, string>> = {
  "kennan-k1": "E3 F3 C3 E3 F3 A3 E3 G3 C3",
  "kennan-k2": "E4 A4 C5 B4 A4 B4 A4 B4 G#4 A4",
  "kennan-k3": "A3 B3 G3 A3 G3 C4 A3 G3",
  "kennan-k4": "F3 C3 D3 C3 Bb2 A2 Bb2 C3 F2",
  "kennan-k5": "D4 E4 G4 G3 A3 C4 B3 A3 B3",
  "kennan-k6": "D4 C#4 B3 G3 A3 B3 D3 E3 A3 D3",
  "kennan-k7": "D3 Eb3 G3 A3 Bb3 A3 D4 C4 F3 Bb3",
  "kennan-k8": "E3 F3 G3 A3 G3 F3 Bb3 A3 Bb3 C4 D4 Bb3 C4 F3",
  "kennan-k9": "G3 A3 G3 A3 Bb3 G3 C4 Bb3 A3 Bb3 C4 D4 G3",
  "kennan-k10": "B4 E5 C#5 D#5 D#4 E4 F#4 D#4 E4",
};

/**
 * A clean conversion of each basis to each pulse (2, 3 or 4 notes a beat), the upper and lower
 * voices one token per pulse ("-" holds), found by a search with the divided-activity rules and a
 * preference for steps, and checked by src/library/kennan.test.ts. Shown among the solutions.
 */
export const KENNAN_DIVIDED_ANSWERS: Readonly<Record<string, readonly [string, string]>> = {
  "kennan-k1-below-div2": [
    "E5 C5 | D5 - | C5 - | G4 - | A4 G4 | F4 - | G4 A4 | B4 - | C5",
    "E3 - | F3 - | C3 D3 | E3 D3 | F3 G3 | A3 F3 | E3 F3 | G3 D3 | C3",
  ],
  "kennan-k1-below-div3": [
    "E5 - - | D5 - - | C5 B4 C5 | G4 - - | A4 - G4 | F4 - - | G4 A4 - | B4 C5 B4 | C5",
    "E3 F3 E3 | F3 D3 E3 | C3 D3 - | E3 D3 E3 | F3 G3 - | A3 G3 F3 | E3 - F3 | G3 - D3 | C3",
  ],
  "kennan-k1-below-div4": [
    "E5 D5 C5 - | D5 - - - | C5 - - - | G4 A4 - G4 | A4 B4 A4 G4 | F4 - G4 A4 | G4 - A4 - | B4 - - - | C5",
    "E3 - D3 E3 | F3 E3 D3 E3 | C3 D3 C3 D3 | E3 - F3 G3 | F3 - G3 - | A3 G3 - F3 | E3 D3 E3 F3 | G3 F3 G3 D3 | C3",
  ],
  "kennan-k2-above-div2": [
    "E4 - | A4 B4 | C5 - | B4 C5 | A4 - | B4 - | A4 - | B4 A4 | G#4 - | A4",
    "A2 B2 | C3 D3 | E3 F3 | D3 - | C3 D3 | B2 D3 | C3 E3 | D3 - | E3 B2 | A2",
  ],
  "kennan-k2-above-div3": [
    "E4 F4 E4 | A4 B4 - | C5 D5 C5 | B4 A4 B4 | A4 B4 A4 | B4 - - | A4 - - | B4 - A4 | G#4 - - | A4",
    "A2 - B2 | C3 - D3 | E3 - - | D3 C3 D3 | C3 - - | B2 C3 D3 | C3 B2 C3 | D3 C3 D3 | E3 - B2 | A2",
  ],
  "kennan-k2-above-div4": [
    "E4 F4 E4 - | A4 - - B4 | C5 B4 - A4 | B4 A4 B4 - | A4 B4 - A4 | B4 - A4 B4 | A4 - B4 A4 | B4 - A4 - | G#4 - - - | A4",
    "A2 - - B2 | C3 D3 E3 D3 | E3 D3 C3 - | D3 C3 - B2 | C3 B2 C3 - | B2 C3 D3 - | C3 D3 - E3 | D3 C3 - D3 | E3 D3 E3 B2 | A2",
  ],
  "kennan-k3-above-div2": [
    "A3 - | B3 A3 | G3 F#3 | A3 - | G3 B3 | C4 - | A3 F#3 | G3",
    "D3 A2 | G2 A2 | B2 - | C3 D3 | E3 B2 | A2 C3 | D3 A2 | G2",
  ],
  "kennan-k3-above-div3": [
    "A3 G3 A3 | B3 A3 - | G3 F#3 G3 | A3 B3 A3 | G3 A3 B3 | C4 - B3 | A3 G3 F#3 | G3",
    "D3 A2 - | G2 - A2 | B2 A2 B2 | C3 - D3 | E3 - B2 | A2 B2 C3 | D3 - A2 | G2",
  ],
  "kennan-k3-above-div4": [
    "A3 B3 A3 - | B3 - A3 - | G3 A3 B3 - | A3 G3 A3 - | G3 - A3 B3 | C4 - - B3 | A3 G3 - F#3 | G3",
    "D3 - - A2 | G2 A2 B2 A2 | B2 C3 - D3 | C3 - - D3 | E3 D3 E3 B2 | A2 B2 C3 - | D3 - A2 - | G2",
  ],
  "kennan-k4-below-div2": [
    "A4 Bb4 | C5 - | Bb4 - | A4 - | G4 A4 | F4 E4 | D4 - | E4 - | F4",
    "F3 - | C3 Bb2 | D3 Bb2 | C3 D3 | Bb2 - | A2 - | Bb2 A2 | C3 G2 | F2",
  ],
  "kennan-k4-below-div3": [
    "A4 - Bb4 | C5 - - | Bb4 - - | A4 - - | G4 - - | F4 E4 - | D4 E4 F4 | E4 F4 E4 | F4",
    "F3 E3 F3 | C3 D3 E3 | D3 C3 D3 | C3 Bb2 A2 | Bb2 C3 Bb2 | A2 G2 A2 | Bb2 - - | C3 G2 - | F2",
  ],
  "kennan-k4-below-div4": [
    "A4 - - Bb4 | C5 - D5 C5 | Bb4 - C5 Bb4 | A4 Bb4 A4 - | G4 - F4 G4 | F4 E4 F4 E4 | D4 - E4 D4 | E4 - - - | F4",
    "F3 E3 F3 - | C3 D3 - E3 | D3 C3 D3 - | C3 Bb2 - A2 | Bb2 A2 G2 - | A2 - - - | Bb2 A2 Bb2 - | C3 Bb2 C3 G2 | F2",
  ],
  "kennan-k5-above-div2": [
    "D4 - | E4 F#4 | G4 D4 | G3 - | A3 B3 | C4 - | B3 - | A3 - | B3",
    "G2 B2 | C3 - | B2 D3 | E3 D3 | C3 B2 | A2 C3 | D3 C3 | D3 A2 | G2",
  ],
  "kennan-k5-above-div3": [
    "D4 - - | E4 F#4 - | G4 - D4 | G3 A3 G3 | A3 - B3 | C4 - - | B3 A3 B3 | A3 B3 A3 | B3",
    "G2 A2 B2 | C3 B2 C3 | B2 C3 D3 | E3 - D3 | C3 B2 - | A2 B2 C3 | D3 C3 - | D3 - A2 | G2",
  ],
  "kennan-k5-above-div4": [
    "D4 C4 - D4 | E4 - - F#4 | G4 - D4 - | G3 F#3 G3 - | A3 B3 A3 B3 | C4 - D4 C4 | B3 A3 B3 - | A3 G3 A3 - | B3",
    "G2 - A2 B2 | C3 B2 C3 - | B2 C3 - D3 | E3 - - D3 | C3 - B2 - | A2 B2 - C3 | D3 - - C3 | D3 - - A2 | G2",
  ],
  "kennan-k6-below-div2": [
    "F#4 G4 | A4 - | G4 A4 | B4 - | A4 B4 | G4 - | F#4 - | G4 - | E4 C#4 | D4",
    "D4 - | C#4 D4 | B3 A3 | G3 F#3 | A3 - | B3 G3 | D3 F#3 | E3 G3 | A3 E3 | D3",
  ],
  "kennan-k6-below-div3": [
    "F#4 G4 - | A4 B4 A4 | G4 - A4 | B4 A4 B4 | A4 G4 A4 | G4 F#4 G4 | F#4 E4 F#4 | G4 - F#4 | E4 D4 C#4 | D4",
    "D4 E4 D4 | C#4 - - | B3 A3 - | G3 F#3 G3 | A3 - - | B3 - G3 | D3 - - | E3 F#3 G3 | A3 - E3 | D3",
  ],
  "kennan-k6-below-div4": [
    "F#4 - G4 - | A4 G4 - A4 | G4 - A4 - | B4 - C#5 B4 | A4 G4 A4 - | G4 - - - | F#4 - G4 F#4 | G4 - F#4 - | E4 D4 - C#4 | D4",
    "D4 E4 - D4 | C#4 - B3 C#4 | B3 A3 G3 A3 | G3 A3 - G3 | A3 - B3 C#4 | B3 A3 B3 G3 | D3 E3 - F#3 | E3 F#3 - G3 | A3 - E3 - | D3",
  ],
  "kennan-k7-below-div2": [
    "D5 Bb4 | C5 - | Bb4 D5 | Eb5 F5 | D5 Bb4 | C5 A4 | F4 - | G4 F4 | A4 C5 | Bb4",
    "D3 - | Eb3 F3 | G3 - | A3 - | Bb3 - | A3 C4 | D4 Eb4 | C4 G3 | F3 A3 | Bb3",
  ],
  "kennan-k7-below-div3": [
    "D5 - - | C5 D5 C5 | Bb4 C5 D5 | Eb5 D5 C5 | D5 C5 Bb4 | C5 A4 - | F4 G4 F4 | G4 F4 G4 | A4 Bb4 C5 | Bb4",
    "D3 C3 D3 | Eb3 F3 - | G3 - - | A3 - - | Bb3 - - | A3 Bb3 C4 | D4 - Eb4 | C4 - G3 | F3 G3 A3 | Bb3",
  ],
  "kennan-k7-below-div4": [
    "D5 Eb5 D5 - | C5 Bb4 C5 - | Bb4 C5 - D5 | Eb5 D5 - C5 | D5 - C5 Bb4 | C5 - A4 - | F4 - - - | G4 A4 G4 - | A4 Bb4 C5 - | Bb4",
    "D3 - C3 D3 | Eb3 - - F3 | G3 A3 G3 - | A3 - Bb3 C4 | Bb3 A3 - Bb3 | A3 Bb3 - C4 | D4 Eb4 D4 Eb4 | C4 - - G3 | F3 G3 - A3 | Bb3",
  ],
  "kennan-k8-below-div2": [
    "C5 Bb4 | A4 - | G4 - | F4 A4 | Bb4 C5 | A4 C5 | D5 Bb4 | C5 - | Bb4 - | A4 - | Bb4 A4 | G4 F4 | E4 - | F4",
    "E3 - | F3 E3 | G3 F3 | A3 - | G3 - | F3 A3 | Bb3 - | A3 G3 | Bb3 A3 | C4 Bb3 | D4 C4 | Bb3 - | C4 G3 | F3",
  ],
  "kennan-k8-below-div3": [
    "C5 - Bb4 | A4 G4 A4 | G4 F4 G4 | F4 G4 A4 | Bb4 - - | A4 Bb4 C5 | D5 - - | C5 Bb4 C5 | Bb4 - - | A4 - - | Bb4 - A4 | G4 F4 - | E4 F4 E4 | F4",
    "E3 D3 E3 | F3 - - | G3 - - | A3 - - | G3 A3 G3 | F3 G3 A3 | Bb3 A3 Bb3 | A3 Bb3 A3 | Bb3 A3 Bb3 | C4 D4 C4 | D4 C4 - | Bb3 A3 Bb3 | C4 G3 - | F3",
  ],
  "kennan-k8-below-div4": [
    "C5 - - Bb4 | A4 Bb4 A4 - | G4 F4 G4 A4 | F4 - G4 A4 | Bb4 A4 - G4 | A4 Bb4 C5 - | D5 - C5 D5 | C5 D5 C5 - | Bb4 - A4 Bb4 | A4 Bb4 A4 - | Bb4 C5 Bb4 A4 | G4 F4 G4 F4 | E4 F4 - E4 | F4",
    "E3 F3 G3 - | F3 - E3 F3 | G3 - - - | A3 G3 F3 - | G3 - F3 E3 | F3 G3 - A3 | Bb3 C4 - Bb3 | A3 - G3 A3 | Bb3 C4 - Bb3 | C4 - Bb3 C4 | D4 - C4 - | Bb3 - A3 Bb3 | C4 - G3 - | F3",
  ],
  "kennan-k9-below-div2": [
    "D5 Bb4 | C5 D5 | Bb4 C5 | A4 - | G4 - | Bb4 D5 | Eb5 - | D5 - | C5 - | Bb4 C5 | A4 G4 | F#4 - | G4",
    "G3 - | A3 - | G3 - | A3 G3 | Bb3 A3 | G3 Bb3 | C4 D4 | Bb3 C4 | A3 G3 | Bb3 - | C4 - | D4 A3 | G3",
  ],
  "kennan-k9-below-div3": [
    "D5 - - | C5 - - | Bb4 C5 Bb4 | A4 - - | G4 - A4 | Bb4 C5 D5 | Eb5 - - | D5 C5 D5 | C5 Bb4 C5 | Bb4 - - | A4 - G4 | F#4 - - | G4",
    "G3 A3 Bb3 | A3 Bb3 A3 | G3 - - | A3 Bb3 C4 | Bb3 A3 - | G3 A3 Bb3 | C4 Bb3 C4 | Bb3 - - | A3 - - | Bb3 C4 Bb3 | C4 Bb3 C4 | D4 - A3 | G3",
  ],
  "kennan-k9-below-div4": [
    "D5 C5 - Bb4 | C5 - D5 C5 | Bb4 - C5 - | A4 - Bb4 A4 | G4 - A4 - | Bb4 C5 D5 - | Eb5 D5 C5 - | D5 C5 D5 - | C5 - Bb4 C5 | Bb4 A4 - Bb4 | A4 - - G4 | F#4 - - - | G4",
    "G3 A3 Bb3 - | A3 G3 - A3 | G3 A3 - G3 | A3 G3 A3 - | Bb3 A3 Bb3 A3 | G3 - A3 Bb3 | C4 D4 - C4 | Bb3 - A3 Bb3 | A3 Bb3 A3 - | Bb3 C4 D4 - | C4 Bb3 C4 - | D4 C4 D4 A3 | G3",
  ],
  "kennan-k10-above-div2": [
    "B4 - | E5 D#5 | C#5 - | D#5 - | D#4 - | E4 - | F#4 E4 | D#4 F#4 | E4",
    "E3 F#3 | G#3 - | A3 G#3 | F#3 E3 | G#3 D#3 | C#3 B2 | A2 C#3 | B2 D#3 | E3",
  ],
  "kennan-k10-above-div3": [
    "B4 C#5 B4 | E5 D#5 - | C#5 B4 C#5 | D#5 - - | D#4 E4 D#4 | E4 F#4 G#4 | F#4 E4 - | D#4 E4 F#4 | E4",
    "E3 - F#3 | G#3 F#3 G#3 | A3 - G#3 | F#3 E3 F#3 | G#3 - D#3 | C#3 - B2 | A2 G#2 A2 | B2 C#3 D#3 | E3",
  ],
  "kennan-k10-above-div4": [
    "B4 C#5 - B4 | E5 - - D#5 | C#5 B4 C#5 - | D#5 C#5 - D#5 | D#4 E4 D#4 - | E4 D#4 - E4 | F#4 G#4 F#4 E4 | D#4 E4 - F#4 | E4",
    "E3 - F#3 - | G#3 F#3 G#3 - | A3 - - G#3 | F#3 - E3 F#3 | G#3 - - D#3 | C#3 - B2 - | A2 - G#2 A2 | B2 C#3 D#3 - | E3",
  ],
};

/**
 * A divided-activity exercise (stage V, rulebook-tonal-divided.md): the cantus and its kept 1:1
 * basis, both voices to rewrite on a grid of 2, 3 or 4 notes a beat. The score starts as the
 * basis, one note a beat in each voice.
 */
function dividedExercise(
  e: CantusEntry,
  position: Position,
  stage: DividedStage,
  ref: { id: string; version: string },
  own?: string,
): Score {
  const basis = own ?? KENNAN_BASES[e.id];
  if (!e.metre || !basis) throw new RangeError(`${e.id}: no basis for divided activity`);
  const pulse = Number(stage.slice(3));
  const cptBars = rebar(e.cf, basis);
  const id = `${e.id}-${position}-${stage}${own ? "-own" : ""}`;
  const score = dividedFixtureToScore({
    id,
    description: `Divided activity, ${e.name}`,
    key: e.key ?? "C major",
    metre: e.metre,
    pulse,
    basis: position === "above" ? { upper: cptBars, lower: e.cf } : { upper: e.cf, lower: cptBars },
    cfPosition: position === "above" ? "lower" : "upper",
  });
  const text =
    `Here is ${own ? "your own" : "a"} note-against-note setting in ${keyText(e)}. Rewrite it in ${PULSE_TEXT[stage]}, with the motion shared between the voices as you like: ` +
    "keep each beat's notes (the bass on the beat), decorate them with chord tones, passing and neighbour tones, and let neither voice stop while the other rests. Choose a note's value with the value buttons; switch voices with V.";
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
 * Convert your own 1:1 (Workbook p.30; rulebook-tonal-task-variety.md §3): divided activity on
 * the student's finished Stage I counterpoint as the basis. There is no kept answer.
 */
export function dividedOwnExercise(
  e: CantusEntry,
  position: Position,
  stage: DividedStage,
  basis: readonly Pitch[],
): Score {
  const profile = PROFILES[KENNAN_PROFILE];
  const ref = { id: KENNAN_PROFILE, version: profile?.version ?? "" };
  return dividedExercise(e, position, stage, ref, basis.map(pitchName).join(" "));
}

/**
 * Suspensions made with ties (Workbook pp.31-32, rulebook-tonal-suspensions.md §3): on each basis
 * with a clean single tie, the task (a marked spot where there are fewer than three, else three
 * suspensions with some in each voice) and a clean answer, upper and lower voices one token a
 * pulse at two pulses a beat. Found by brute force over the ties with tools/tsu_reference.py.
 */
export const KENNAN_TIE_EXERCISES: Readonly<
  Record<
    string,
    {
      task: {
        spots?: readonly { voice: "upper" | "lower"; beat: number }[];
        count?: number;
        both?: boolean;
      };
      answer: readonly [string, string];
    }
  >
> = {
  "kennan-k1-below-ties": {
    task: { spots: [{ voice: "upper", beat: 2 }] },
    answer: [
      "E5 - - D5 C5 - G4 - A4 - F4 - G4 - B4 - C5",
      "E3 - F3 - C3 - E3 - F3 - A3 - E3 - G3 - C3",
    ],
  },
  "kennan-k2-above-ties": {
    task: { count: 3, both: true },
    answer: [
      "E4 - A4 - C5 - - B4 - A4 B4 - A4 - B4 - G#4 - A4",
      "A2 - C3 - E3 - D3 - C3 - - B2 C3 - D3 - E3 - A2",
    ],
  },
  "kennan-k3-above-ties": {
    task: { spots: [{ voice: "upper", beat: 5 }] },
    answer: ["A3 - B3 - G3 - A3 - - G3 C4 - A3 - G3", "D3 - G2 - B2 - C3 - E3 - A2 - D3 - G2"],
  },
  "kennan-k4-below-ties": {
    task: { count: 3, both: true },
    answer: [
      "A4 - C5 - - Bb4 - A4 G4 - F4 - D4 - E4 - F4",
      "F3 - C3 - D3 - C3 - - Bb2 A2 - Bb2 - C3 - F2",
    ],
  },
  "kennan-k6-below-ties": {
    task: { count: 3, both: true },
    answer: [
      "F#4 - A4 - - G4 B4 - - A4 G4 - F#4 - G4 - E4 - D4",
      "D4 - - C#4 B3 - G3 - A3 - B3 - D3 - E3 - A3 - D3",
    ],
  },
  "kennan-k7-below-ties": {
    task: { count: 3, both: true },
    answer: [
      "D5 - - C5 - Bb4 Eb5 - D5 - C5 - F4 - G4 - A4 - Bb4",
      "D3 - Eb3 - G3 - A3 - Bb3 - - A3 D4 - C4 - F3 - Bb3",
    ],
  },
  "kennan-k8-below-ties": {
    task: { count: 3, both: true },
    answer: [
      "C5 - A4 - - G4 - F4 Bb4 - A4 - D5 - C5 - Bb4 - A4 - Bb4 - G4 - E4 - F4",
      "E3 - F3 - G3 - A3 - - G3 F3 - Bb3 - A3 - Bb3 - C4 - D4 - Bb3 - C4 - F3",
    ],
  },
  "kennan-k9-below-ties": {
    task: { count: 3, both: true },
    answer: [
      "D5 - C5 - - Bb4 - A4 G4 - Bb4 - Eb5 - D5 - C5 - Bb4 - A4 - F#4 - G4",
      "G3 - A3 - G3 - A3 - Bb3 - G3 - C4 - - Bb3 A3 - Bb3 - C4 - D4 - G3",
    ],
  },
};

/** Is a metred cantus offered for suspensions made with ties on this side? */
export const tiesOffered = (e: CantusEntry, side: Position): boolean =>
  `${e.id}-${side}-ties` in KENNAN_TIE_EXERCISES;

/** A suspension exercise made with ties on the cantus's basis (Workbook pp.31-32). */
export function tiesExercise(e: CantusEntry, position: Position): Score {
  const id = `${e.id}-${position}-ties`;
  const spec = KENNAN_TIE_EXERCISES[id];
  if (!spec) throw new RangeError(`${id}: no suspension exercise`);
  const ref = { id: KENNAN_PROFILE, version: PROFILES[KENNAN_PROFILE]?.version ?? "" };
  const base = dividedExercise(e, position, "div2", ref);
  const where = (spec.task.spots ?? []).map((s) => `the ${s.voice} voice at beat ${s.beat}`);
  const ask = where.length
    ? `Make a suspension in ${where.join(" and ")}: hold the note of the beat before over into that beat, so that it clashes with the new chord and then steps down to the beat's own note.`
    : `Make at least ${spec.task.count} suspensions${spec.task.both ? ", some in each voice" : ""}: hold a note over into the next beat, where it clashes with the chord, and let it step down to that beat's own note half a beat later.`;
  return {
    ...base,
    id,
    context: {
      ...(base.context as NonNullable<Score["context"]>),
      exerciseId: id,
      suspensionTask: { ...spec.task, spots: [...(spec.task.spots ?? [])], tiesOnly: true },
      instructions: {
        text:
          `Here is a note-against-note setting in ${keyText(e)}, written in eighth notes, two a beat. ${ask} ` +
          "Change the setting only by ties: keep each beat's notes, delayed by half a beat where you tie. Use T to tie; switch voices with V.",
      },
    },
  };
}

/** A line of one note per beat, barred as the cantus is. */
function rebar(cf: string, line: string): string {
  const notes = line.split(" ");
  let k = 0;
  return cf
    .split("|")
    .map((bar) =>
      bar
        .trim()
        .split(/\s+/)
        .map(() => notes[k++] ?? "_")
        .join(" "),
    )
    .join(" | ");
}

/** Is a metred cantus offered in stage V at this pulse on this side (it has a kept answer)? */
export const dividedOffered = (e: CantusEntry, side: Position, stage: DividedStage): boolean =>
  `${e.id}-${side}-${stage}` in KENNAN_DIVIDED_ANSWERS;

/** The kept answer of a divided-activity exercise, as a score, if it has one. */
export function dividedAnswer(score: Score): Score | null {
  const id = score.context?.exerciseId;
  const basis = score.context?.basis;
  const answer = id ? (KENNAN_DIVIDED_ANSWERS[id] ?? KENNAN_TIE_EXERCISES[id]?.answer) : undefined;
  if (!answer || !basis || score.frame.kind !== "key") return null;
  const pulse = score.context?.ratio?.[0] ?? 2;
  const [upper, lower] = score.voices;
  if (!upper || !lower) return null;
  const tokens = (s: string) => s.split(/\s+/).filter((t) => t !== "" && t !== "|");
  // the beats' onsets and lengths, from the score's first events of each beat
  const g = pulseGrid(score);
  const n = basis.upper.length;
  const beat = mul(g.unit, rat(pulse));
  const last = upper.events[upper.events.length - 1];
  const times = Array.from({ length: n }, (_, i) => ({
    onset: add(g.start, mul(beat, rat(i))),
    duration: i === n - 1 && last ? last.duration : beat,
  }));
  return {
    ...score,
    voices: [
      { ...upper, events: pulseEvents(tokens(answer[0]), times, pulse, upper.id) },
      { ...lower, events: pulseEvents(tokens(answer[1]), times, pulse, lower.id) },
    ],
  };
}
