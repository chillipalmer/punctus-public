import { melodic, type MelodicInterval } from "../../music/intervals";
import { midi, type Pitch } from "../../music/pitch";
import type { AnalysisContext } from "../context";
import type { RawFinding } from "../types";

/** Reads a position the rule has already checked is filled. */
export function at<T>(xs: readonly (T | null | undefined)[], i: number): T {
  const x = xs[i];
  if (x === null || x === undefined) throw new Error(`Rule read an empty position ${i}`);
  return x;
}

export const bars = (
  start: number,
  end: number = start,
  detail?: string,
  kase?: string,
): RawFinding => ({
  bars: [start, end],
  ...(detail === undefined ? {} : { detail }),
  ...(kase === undefined ? {} : { case: kase }),
});

export const mel = (a: Pitch, b: Pitch): MelodicInterval => melodic(a, b);
export const isSkip = (a: Pitch, b: Pitch): boolean => melodic(a, b).size >= 3;

/** Pairs of adjacent bars where both voices have a note. */
export function* completePairs(ctx: AnalysisContext): Generator<number> {
  for (let i = 0; i + 1 < ctx.n; i++) if (ctx.have[i] && ctx.have[i + 1]) yield i;
}

/** The highest MIDI value in a list of pitches. */
export const top = (ps: readonly Pitch[]): number => Math.max(...ps.map(midi));

export const name = (p: Pitch): string => {
  const acc = { [-2]: "bb", [-1]: "b", 0: "", 1: "#", 2: "##" }[p.alter];
  return `${p.step}${acc}${p.octave}`;
};

/** Steps raised at the cadence, by final (rulebook T.MODE; Mann n.2 p.28). */
export const CADENTIAL_RAISE: Readonly<Partial<Record<string, string>>> = {
  D: "C",
  G: "F",
  A: "G",
};
