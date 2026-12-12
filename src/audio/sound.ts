/**
 * Which sound plays the music: a sampled piano (the default), sampled section strings or the
 * synthesised tone. One choice for the whole app (the exercises, the solutions and the Learn
 * section's examples), kept with the settings.
 */
export type Sound = "tone" | "piano" | "strings";

export const SOUNDS: readonly (readonly [Sound, string])[] = [
  ["piano", "Piano"],
  ["strings", "Strings"],
  ["tone", "Plain tone"],
];

export const DEFAULT_SOUND: Sound = "piano";

export const isSound = (x: unknown): x is Sound => SOUNDS.some(([s]) => s === x);

/** A saved sound: the old solo violin became the strings; anything unknown, the default. */
export const readSound = (x: unknown): Sound =>
  x === "violin" ? "strings" : isSound(x) ? x : DEFAULT_SOUND;

let current: Sound = DEFAULT_SOUND;
const listeners = new Set<() => void>();

export const getSound = (): Sound => current;

export function setSound(s: Sound): void {
  if (s === current) return;
  current = s;
  listeners.forEach((f) => f());
}

export function subscribeSound(f: () => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}
