/** Where a note sits in its bar, in the words the app uses ("bar 4, third quarter"). */
import type { MusicEvent } from "./types";

export type Ordinal = "first" | "second" | "third" | "fourth";
const ORDINALS: readonly Ordinal[] = ["first", "second", "third", "fourth"];

/** A place in the counterpoint: its 0-based bar, and the half or quarter inside the bar. */
export interface Place {
  bar: number;
  half?: "first" | "second";
  quarter?: Ordinal;
  /** Fifth species: which eighth of a pair on the quarter. */
  eighth?: "first" | "second";
  /** 3:1: which of the bar's three half notes (rulebook-second-species.md §8). */
  beat?: Ordinal;
}

/** Where an event is: its bar, and the half or quarter in a bar of shorter notes. */
export function placeOf(e: Pick<MusicEvent, "onset" | "duration">): Place {
  const bar = Math.floor(e.onset.n / e.onset.d);
  const within = (e.onset.n % e.onset.d) / e.onset.d;
  if (e.duration.n * 8 === e.duration.d) {
    const k = Math.round(within * 8);
    return {
      bar,
      quarter: ORDINALS[Math.floor(k / 2)] ?? "first",
      eighth: k % 2 ? "second" : "first",
    };
  }
  if (e.duration.n * 4 === e.duration.d)
    return { bar, quarter: ORDINALS[Math.round(within * 4)] ?? "first" };
  const quarter = (ORDINALS[Math.floor(within * 4)] ?? "first") as Ordinal;
  if (e.duration.n * 2 === e.duration.d) {
    if (within === 0) return { bar, half: "first" };
    if (within * 2 === 1) return { bar, half: "second" };
    // fifth species: a half that starts on the second or fourth quarter (CP5.RHYTHM.PLACE)
    return { bar, quarter };
  }
  // 3:1 counts its half notes as thirds of the bar (model/ternary.ts)
  if (e.duration.n * 3 === e.duration.d)
    return { bar, beat: ORDINALS[Math.round(within * 3)] ?? "first" };
  // fifth species: a dotted half after a quarter
  if (within > 0) return { bar, quarter };
  return { bar };
}

/** "bar 3, second quarter", "bar 4, first half", "bar 2, second eighth of the fourth quarter". */
export const where5 = (e: MusicEvent): string => {
  const bar = Math.floor(e.onset.n / e.onset.d) + 1;
  const pos = Math.round(((e.onset.n % e.onset.d) / e.onset.d) * 8);
  const len = Math.round((e.duration.n / e.duration.d) * 8);
  if (len === 8) return `bar ${bar}`;
  if (len === 6) return `bar ${bar}, dotted half`;
  if (len === 4) return `bar ${bar}, ${pos === 0 ? "first" : pos === 4 ? "second" : "middle"} half`;
  if (len === 1)
    return `bar ${bar}, ${pos % 2 ? "second" : "first"} eighth of the ${ORDINALS[Math.floor(pos / 2)] ?? "first"} quarter`;
  return `bar ${bar}, ${ORDINALS[Math.floor(pos / 2)] ?? "first"} quarter`;
};
