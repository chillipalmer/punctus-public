/**
 * Which sound plays the music: the synthesised tone, a sampled piano or a sampled violin. One
 * choice for the whole app (the exercises, the solutions and the Learn section's examples), kept
 * with the settings.
 */
export type Sound = "tone" | "piano" | "violin";

export const SOUNDS: readonly (readonly [Sound, string])[] = [
  ["tone", "Plain tone"],
  ["piano", "Piano"],
  ["violin", "Violin"],
];

export const isSound = (x: unknown): x is Sound => SOUNDS.some(([s]) => s === x);

let current: Sound = "tone";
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
