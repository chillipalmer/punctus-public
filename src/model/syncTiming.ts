/**
 * Where the beats of a fourth-species (syncopated) exercise fall. In the modal species a cantus
 * note fills a bar, so a "downbeat" is a whole-number onset and the tied-over note is a half
 * note. In the tonal stage (rulebook-tonal-fourth.md F4.SHAPE) a cantus note fills a beat of a
 * metre: the downbeats are the cantus onsets, and a tie may land on any of them but the last.
 */
import { pulseGrid } from "./dividedLoader";
import type { MusicEvent, Score } from "./types";

export interface SyncTiming {
  /** The event starts with a cantus note. */
  onBeat(e: MusicEvent): boolean;
  /** A note held over from the half before may be tied into this event. */
  tieTarget(e: MusicEvent): boolean;
}

const key = (e: MusicEvent) => `${e.onset.n}/${e.onset.d}`;

export function syncTiming(score: Score): SyncTiming {
  if (score.context?.basis) {
    // divided activity (rulebook-tonal-divided.md): the beats of the given setting
    const { start, unit, pulse } = pulseGrid(score);
    const n = score.context.basis.upper.length;
    const at = (e: MusicEvent) =>
      Math.round((e.onset.n / e.onset.d - start.n / start.d) / (unit.n / unit.d));
    const onBeat = (e: MusicEvent) => at(e) % pulse === 0;
    return { onBeat, tieTarget: (e) => onBeat(e) && at(e) / pulse < n - 1 };
  }
  if (score.frame.kind !== "key") {
    const onBeat = (e: MusicEvent) => e.onset.n % e.onset.d === 0;
    return { onBeat, tieTarget: (e) => onBeat(e) && e.duration.n * 2 === e.duration.d };
  }
  const id = score.context?.cantusVoiceId;
  const cantus = score.voices.find((v) => (id ? v.id === id : v.role === "cantus"));
  const starts = new Set((cantus?.events ?? []).map(key));
  const last = cantus?.events[cantus.events.length - 1];
  const lastKey = last ? key(last) : "";
  const onBeat = (e: MusicEvent) => starts.has(key(e));
  return { onBeat, tieTarget: (e) => onBeat(e) && key(e) !== lastKey };
}
