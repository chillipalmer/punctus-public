/**
 * The sampled instruments. Each is a set of recorded notes a few semitones apart; a note between
 * two recordings plays the nearest one, retuned by its playback rate. The files are in
 * public/sounds (credits in docs/sound-credits.md) and load the first time the sound is chosen.
 *
 * - Piano: Salamander Grand Piano V3 by Alexander Holm (CC BY 3.0), every minor third, A1 to C7.
 * - Violin: the tonejs-instruments violin (CC BY 3.0), G3 to C7. A note below the violin's G is
 *   the G retuned downwards.
 */
import type { Sound } from "./sound";

export type SampledSound = Exclude<Sound, "tone">;

const NAMES = ["C", "Cs", "D", "Ds", "E", "F", "Fs", "G", "Gs", "A", "As", "B"];

/** "Ds4" → 63. */
export function noteMidi(name: string): number {
  const m = /^([A-G]s?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`not a note name: ${name}`);
  return NAMES.indexOf(m[1] as string) + 12 * (Number(m[2]) + 1);
}

export interface Instrument {
  notes: readonly string[];
  /** Gain that brings the recording to about the loudness of the plain tone. */
  level: number;
  /** Seconds the note takes to fade at its end (a damper or the bow lifting). */
  release: number;
  /** For a note longer than the recording: the part of it that repeats, in seconds. */
  loop?: readonly [number, number];
}

export const INSTRUMENTS: Record<SampledSound, Instrument> = {
  piano: {
    notes: [
      "A1",
      ...[2, 3, 4, 5, 6].flatMap((o) => ["C", "Ds", "Fs", "A"].map((n) => `${n}${o}`)),
      "C7",
    ],
    level: 2,
    release: 0.12,
  },
  violin: {
    notes: [
      "G3",
      "A3",
      ...[4, 5, 6].flatMap((o) => ["C", "E", "G", "A"].map((n) => `${n}${o}`)),
      "C7",
    ],
    level: 1.6,
    release: 0.1,
    loop: [1.5, 5.6],
  },
};

/** The recording to play for `midi`, and how many semitones to retune it. */
export function nearestSample(sound: SampledSound, midi: number): { note: string; shift: number } {
  let best = INSTRUMENTS[sound].notes[0] as string;
  for (const n of INSTRUMENTS[sound].notes)
    if (Math.abs(noteMidi(n) - midi) < Math.abs(noteMidi(best) - midi)) best = n;
  return { note: best, shift: midi - noteMidi(best) };
}

export const sampleUrl = (sound: SampledSound, note: string): string =>
  `sounds/v1/${sound}/${note}.mp3`;
