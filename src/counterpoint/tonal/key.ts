/**
 * Key frames for the tonal stage (rulebook-tonal.md §1, T.KEY and T.KEY.MINOR). Mirrors the
 * `Key` class of tools/tn_reference.py: a pitch's scale degree (by letter, from the tonic) and
 * its difference in semitones from the natural scale (major, or natural minor). In minor the
 * sixth and seventh degrees may be raised; neither counts as chromatic (Kennan p.14; Workbook p.6).
 */
import { midi, pitch, stepIndex, type Pitch, type Step } from "../../music/pitch";
import type { TonalFrame } from "../../model/types";

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];

export type KeyFrame = Extract<TonalFrame, { kind: "key" }>;

export interface Key {
  readonly tonic: Step;
  readonly alter: -1 | 0 | 1;
  readonly mode: "major" | "minor";
  /** Pitch class of the tonic. */
  readonly pc: number;
}

export const keyOf = (f: KeyFrame): Key => ({
  tonic: f.tonic,
  alter: f.tonicAlter,
  mode: f.quality,
  pc: ((midi(pitch(f.tonic, f.tonicAlter, 4)) % 12) + 12) % 12,
});

const mod12 = (x: number) => ((x % 12) + 12) % 12;

/** [degree 0–6, difference from the natural scale in semitones, −5…6]. */
export function degreeOf(key: Key, p: Pitch): readonly [number, number] {
  const d = (stepIndex(p.step) - stepIndex(key.tonic) + 7) % 7;
  const scale = key.mode === "major" ? MAJOR : MINOR;
  let diff = mod12(midi(p) - key.pc - (scale[d] as number));
  if (diff > 6) diff -= 12;
  return [d, diff];
}

/** In the key: diatonic, or in minor the raised sixth or seventh. */
export function inKey(key: Key, p: Pitch): boolean {
  const [d, diff] = degreeOf(key, p);
  return diff === 0 || (key.mode === "minor" && (d === 5 || d === 6) && diff === 1);
}

/** The leading tone: the seventh degree in major, the raised seventh in minor. */
export function isLeadingTone(key: Key, p: Pitch): boolean {
  const [d, diff] = degreeOf(key, p);
  return d === 6 && diff === (key.mode === "major" ? 0 : 1);
}

export function isTonic(key: Key, p: Pitch): boolean {
  const [d, diff] = degreeOf(key, p);
  return d === 0 && diff === 0;
}

const ACC = { [-1]: "♭", 0: "", 1: "♯" } as const;
/** "C major", "F♯ minor". */
export const keyName = (k: Pick<Key, "tonic" | "alter" | "mode">): string =>
  `${k.tonic}${ACC[k.alter]} ${k.mode}`;

/** Reads "A minor", "Bb major", "F# minor" (the fixture format). */
export function parseKey(s: string): KeyFrame {
  const [name = "", mode] = s.trim().split(/\s+/);
  const tonic = name[0]?.toUpperCase() as Step;
  const rest = name.slice(1);
  const tonicAlter = (rest === "#" || rest === "♯" ? 1 : rest === "b" || rest === "♭" ? -1 : 0) as
    -1 | 0 | 1;
  if (!"CDEFGAB".includes(tonic) || (mode !== "major" && mode !== "minor"))
    throw new RangeError(`Not a key: ${s}`);
  return { kind: "key", tonic, tonicAlter, quality: mode };
}
