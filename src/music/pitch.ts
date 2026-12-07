/**
 * Spelled pitch (data model D1, rulebook T.PITCH).
 * A pitch is step + alter + octave; MIDI number, diatonic index and pitch class are derived.
 * C4 is middle C (scientific pitch notation), so C4 = MIDI 60.
 */
export const STEPS = ["C", "D", "E", "F", "G", "A", "B"] as const;
export type Step = (typeof STEPS)[number];
export type Alter = -2 | -1 | 0 | 1 | 2;

export interface Pitch {
  readonly step: Step;
  readonly alter: Alter;
  readonly octave: number;
}

const STEP_SEMITONES: Record<Step, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACCIDENTAL: Record<Alter, string> = { [-2]: "bb", [-1]: "b", 0: "", 1: "#", 2: "##" };

export const isStep = (s: string): s is Step => (STEPS as readonly string[]).includes(s);
export const isAlter = (n: number): n is Alter => Number.isInteger(n) && n >= -2 && n <= 2;

export function pitch(step: Step, alter: Alter, octave: number): Pitch {
  if (!Number.isInteger(octave)) throw new RangeError(`Octave must be an integer: ${octave}`);
  return { step, alter, octave };
}

/** Index of the step within the octave, C = 0 … B = 6. */
export const stepIndex = (s: Step): number => STEPS.indexOf(s);

/** Diatonic index: seven per octave, C0 = 0. Two pitches on the same staff position share it. */
export const dia = (p: Pitch): number => p.octave * 7 + stepIndex(p.step);

/** Chromatic index (MIDI number). */
export const midi = (p: Pitch): number => 12 * (p.octave + 1) + STEP_SEMITONES[p.step] + p.alter;

/** Sounding pitch class 0–11 (C = 0). Enharmonic spellings share it. */
export const pitchClass = (p: Pitch): number =>
  (((STEP_SEMITONES[p.step] + p.alter) % 12) + 12) % 12;

/** "C#4", "Bb3", "F##4", "Ebb5". The inverse of {@link parsePitch}. */
export const pitchName = (p: Pitch): string => `${p.step}${ACCIDENTAL[p.alter]}${p.octave}`;

const PITCH_RE = /^([A-G])(bb|b|##|#)?(-?\d+)$/;

/** Parses the fixture spelling ("C#4", "Bb3", "F##4"). Returns null for anything else. */
export function tryParsePitch(s: string): Pitch | null {
  const m = PITCH_RE.exec(s);
  if (!m) return null;
  const [, step, acc = "", oct] = m;
  const alter = ({ bb: -2, b: -1, "": 0, "#": 1, "##": 2 } as const)[
    acc as "bb" | "b" | "" | "#" | "##"
  ];
  return pitch(step as Step, alter, Number(oct));
}

export function parsePitch(s: string): Pitch {
  const p = tryParsePitch(s);
  if (!p) throw new SyntaxError(`Not a spelled pitch: "${s}"`);
  return p;
}

export const samePitch = (a: Pitch, b: Pitch): boolean =>
  a.step === b.step && a.alter === b.alter && a.octave === b.octave;

/** Two pitches whose spelling and sound disagree on which is higher (rulebook T.INTERVAL: refused). */
export const spellingConflict = (a: Pitch, b: Pitch): boolean =>
  Math.sign(dia(a) - dia(b)) * Math.sign(midi(a) - midi(b)) < 0;

/** Moves by diatonic steps, keeping the alteration (used by transposition and arrow keys). */
export function stepBy(p: Pitch, steps: number): Pitch {
  const d = dia(p) + steps;
  const octave = Math.floor(d / 7);
  return pitch(STEPS[d - octave * 7] as Step, p.alter, octave);
}

/**
 * The same sound spelled on a neighbouring letter (C#4 ↔ Db4, E4 → Fb4, B#3 → C4).
 * Picks the spelling with the fewer accidentals; on a tie, a sharp moves up a letter
 * and anything else moves down. Null when neither neighbour fits within a double accidental.
 */
export function respell(p: Pitch): Pitch | null {
  const options: Pitch[] = [];
  for (const dir of p.alter > 0 ? [1, -1] : [-1, 1]) {
    const q = stepBy({ ...p, alter: 0 }, dir);
    const alter = midi(p) - midi(q);
    if (isAlter(alter)) options.push(pitch(q.step, alter, q.octave));
  }
  options.sort((a, b) => Math.abs(a.alter) - Math.abs(b.alter));
  return options[0] ?? null;
}
