/** Where a note sits in its bar, in the words the app uses ("bar 4, third quarter"). */
import type { MusicEvent } from "./types";

export type Ordinal = "first" | "second" | "third" | "fourth";
const ORDINALS: readonly Ordinal[] = ["first", "second", "third", "fourth"];

/** A place in the counterpoint: its 0-based bar, and the half or quarter inside the bar. */
export interface Place {
  bar: number;
  half?: "first" | "second";
  quarter?: Ordinal;
}

/** Where an event is: its bar, and the half or quarter in a bar of shorter notes. */
export function placeOf(e: Pick<MusicEvent, "onset" | "duration">): Place {
  const bar = Math.floor(e.onset.n / e.onset.d);
  const within = (e.onset.n % e.onset.d) / e.onset.d;
  if (e.duration.n * 4 === e.duration.d)
    return { bar, quarter: ORDINALS[Math.round(within * 4)] ?? "first" };
  if (e.duration.n * 2 === e.duration.d) return { bar, half: within === 0 ? "first" : "second" };
  return { bar };
}
