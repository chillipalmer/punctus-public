/**
 * Spelled intervals (rulebook T.INTERVAL, T.CONSONANCE). Mirrors tools/fs_reference.py:
 * the size comes from the diatonic distance, the quality from the semitones against the
 * major/perfect reference, so C–E is a third and C–F♭ a diminished fourth.
 */
import { dia, midi, type Pitch } from "./pitch";

export type Quality = "P" | "M" | "m" | "A" | "d" | "AA" | "dd" | "?";
export type ConsonanceClass = "perfect" | "imperfect" | "dissonant";

export interface Interval {
  /** 1 = unison, 8 = octave, 10 = compound third … */
  readonly size: number;
  readonly semis: number;
  /** Size reduced into 1–8: a tenth is 3, a fifteenth is 8. */
  readonly simple: number;
  readonly quality: Quality;
}

const REF: Record<number, number> = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 8: 12 };
const PERFECT_FAMILY = new Set([1, 4, 5, 8]);
const PERFECT_Q: Record<number, Quality> = { 0: "P", 1: "A", [-1]: "d", 2: "AA", [-2]: "dd" };
const IMPERFECT_Q: Record<number, Quality> = {
  0: "M",
  [-1]: "m",
  1: "A",
  [-2]: "d",
  2: "AA",
  [-3]: "dd",
};

/** Orders two pitches by staff position, then by sound (the oracle's sort key). */
const lowerFirst = (a: Pitch, b: Pitch): [Pitch, Pitch] =>
  dia(a) < dia(b) || (dia(a) === dia(b) && midi(a) <= midi(b)) ? [a, b] : [b, a];

/** The interval between two pitches. Order does not matter. */
export function interval(a: Pitch, b: Pitch): Interval {
  const [lo, hi] = lowerFirst(a, b);
  const size = dia(hi) - dia(lo) + 1;
  const semis = midi(hi) - midi(lo);
  const simple = size === 1 ? 1 : ((size - 2) % 7) + 2;
  const octaves = (size - simple) / 7;
  const delta = semis - 12 * octaves - (REF[simple] ?? 0);
  const quality = (PERFECT_FAMILY.has(simple) ? PERFECT_Q : IMPERFECT_Q)[delta] ?? "?";
  return { size, semis, simple, quality };
}

/** "M3", "P12", "d5". */
export const intervalName = (iv: Interval): string => `${iv.quality}${iv.size}`;

/** +1 up, −1 down, 0 for the same pitch. Same sound spelled as a step (B♯3→C4) counts as written. */
export function direction(a: Pitch, b: Pitch): -1 | 0 | 1 {
  const s = Math.sign(midi(b) - midi(a)) || Math.sign(dia(b) - dia(a));
  return (s + 0) as -1 | 0 | 1;
}

export interface MelodicInterval extends Interval {
  readonly direction: -1 | 0 | 1;
}

export const melodic = (a: Pitch, b: Pitch): MelodicInterval => ({
  ...interval(a, b),
  direction: direction(a, b),
});

/** Strict two-voice class: P1 P5 P8 (and compounds) perfect; m/M 3 and 6 imperfect; the rest dissonant. */
export function classify(iv: Interval): ConsonanceClass {
  if (iv.quality === "P" && (iv.simple === 1 || iv.simple === 5 || iv.simple === 8))
    return "perfect";
  if ((iv.quality === "M" || iv.quality === "m") && (iv.simple === 3 || iv.simple === 6))
    return "imperfect";
  return "dissonant";
}

/**
 * A third voice under two others (rulebook-three-voice-species.md §3): the pitch per bar, and
 * whether the tritone between the two voices above it counts as consonant.
 */
export interface Floor {
  /** The third voice, one note a bar (a voice in whole notes). */
  readonly pitches: readonly (Pitch | null)[];
  /** "any-fourth" (four voices, rulebook-four-voice.md §3): every fourth above the floor, the
   * diminished and augmented included, counts as consonant, and so does the tritone. */
  readonly tritone: boolean | "any-fourth";
  /** Where the third voice moves too (rulebook-three-voice-mixed.md section 3): the note it
   * sounds at (bar, eighth in the bar), used instead of `pitches`. */
  readonly at?: (bar: number, eighth: number) => Pitch | null;
}

/** The floor under a note struck at (bar, eighth). */
export function floorAt(floor: Floor, bar: number, eighth: number): Pitch | null {
  return floor.at ? floor.at(bar, eighth) : (floor.pitches[bar] ?? null);
}

/**
 * classify() for two voices of three: when a third voice sounds below both, their fourth is
 * consonant (Fux p.71 reckons from the bass), and so is their tritone where `tritone` allows it.
 * fs_reference.classify_over.
 */
export function classifyOver(
  iv: Interval,
  a: Pitch,
  b: Pitch,
  floor: Pitch | null | undefined,
  tritone: boolean | "any-fourth",
): ConsonanceClass {
  if (floor && midi(floor) < Math.min(midi(a), midi(b))) {
    if (iv.simple === 4 && iv.quality === "P") return "imperfect";
    if (
      tritone &&
      (iv.simple === 4 || iv.simple === 5) &&
      (iv.quality === "A" || iv.quality === "d") &&
      iv.semis % 12 === 6
    )
      return "imperfect";
    // Fux p.112 (four voices): reckoned from the bass, any fourth between upper voices (Fig.183)
    if (tritone === "any-fourth" && iv.simple === 4) return "imperfect";
  }
  return classify(iv);
}

/** "1" for a true unison, "8" for octaves and compound octaves, "5" for fifths and compounds. */
export function perfectClass(iv: Interval): "1" | "5" | "8" | null {
  if (classify(iv) !== "perfect") return null;
  return iv.simple === 1 ? "1" : iv.simple === 5 ? "5" : "8";
}

export type Motion = "static" | "oblique" | "contrary" | "parallel" | "similar";

/**
 * Motion between two successive verticals (rulebook T.MOTION), by voice identity, not by
 * registral order, so it stays right when the voices cross. `a` and `b` are the two voices.
 */
export function motion(a1: Pitch, b1: Pitch, a2: Pitch, b2: Pitch): Motion {
  const da = Math.sign(midi(a2) - midi(a1));
  const db = Math.sign(midi(b2) - midi(b1));
  if (da === 0 && db === 0) return "static";
  if (da === 0 || db === 0) return "oblique";
  if (da !== db) return "contrary";
  return interval(a1, b1).size === interval(a2, b2).size ? "parallel" : "similar";
}
