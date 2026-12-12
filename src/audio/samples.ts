/**
 * The sampled instruments. Each is a set of recorded notes a few semitones apart; a note between
 * two recordings plays the nearest one, retuned by its playback rate. The files are in
 * public/sounds (credits in docs/sound-credits.md) and load the first time the sound is chosen.
 *
 * - Piano: Salamander Grand Piano V3 by Alexander Holm (CC BY 3.0), every minor third, A1 to C7.
 * - Strings: the string sections of the VS Chamber Orchestra 2 Community Edition (CC0), soft
 *   bowing, C2 to D6: cellos up to C4, violas D4 to A4, violins from C5, so each voice sounds in
 *   its section's register. Built by tools/sounds/build_strings.py. Played legato, in a small
 *   room, with the voices spread across the stereo field.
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
  /** The release rings on past the note's end, into the next (bowed legato), not inside it. */
  legato?: boolean;
  /** How much of the room's reverberation is heard: 0 (dry) to 1. */
  room?: number;
  /** How far apart the voices sit in the stereo field: 0 (all centre) to 1 (see voicePans). */
  spread?: number;
}

/**
 * Stereo positions for voices in notated order (top staff first), from -1 (left) to 1 (right),
 * before `spread` scales them. Upper voices alternate left and right; with three or more, the
 * lowest stays in the centre, as a bass usually sits.
 */
export function voicePans(count: number): number[] {
  if (count <= 1) return [0];
  const upper = count >= 3 ? count - 1 : count;
  const pans = Array.from({ length: upper }, (_, i) => {
    const pair = Math.floor(i / 2);
    const side = i % 2 === 0 ? -1 : 1;
    return side * (1 - pair / Math.ceil(upper / 2));
  });
  return count >= 3 ? [...pans, 0] : pans;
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
  strings: {
    notes: [
      ...["C2", "E2", "G2", "B2", "D3", "F3", "A3", "C4"], // cellos
      ...["D4", "F4", "A4"], // violas
      ...["C5", "E5", "G5", "B5", "D6"], // violins
    ],
    level: 1.4,
    release: 0.3,
    loop: [1.5, 5.0],
    legato: true,
    room: 0.25,
    spread: 0.35,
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
