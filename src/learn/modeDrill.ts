/**
 * "Name the mode" (lesson 3.3; docs/fux-leftovers.md §4, §6): a scale or one of the library's
 * modal cantus firmi, untransposed or transposed by one or two sharps or flats (Q265), and the
 * learner names its mode. Fux: a mode is an octave set apart by the place of its semitones
 * (1725 p.143); a transposed mode keeps those places, so the same solmisation, and differs only
 * in position (pp.222-223). The answer is read from the notes, not from how the question was
 * built: the final (the last note) against the signature's semitones.
 */
import type { TonalFrame, Score } from "../model/types";
import { LIBRARY } from "../library/cantus";
import { seeded } from "../counterpoint/solver";
import {
  midi,
  parsePitch,
  pitchClass,
  pitchName,
  stepBy,
  type Alter,
  type Pitch,
  type Step,
} from "../music/pitch";
import { keySignature } from "../music/scales";
import type { DrillSpec } from "./content";
import { exampleScore } from "./examples";
import { noteLabel } from "./frameDrill";

/** The six modes in Fux's letter order with the customary names (Q263). */
export const MODES = ["D", "E", "F", "G", "A", "C"] as const;
export type ModeLetter = (typeof MODES)[number];

export const MODE_NAMES: Record<ModeLetter, string> = {
  D: "Dorian",
  E: "Phrygian",
  F: "Lydian",
  G: "Mixolydian",
  A: "Aeolian",
  C: "Ionian",
};

export const modeLabel = (m: ModeLetter): string => `${m} mode (${MODE_NAMES[m]})`;

/** Semitones above C of each mode's final, untransposed. */
const MODE_OFFSET: Record<number, ModeLetter> = { 0: "C", 2: "D", 4: "E", 5: "F", 7: "G", 9: "A" };

/** A signature of `fifths` sharps (positive) or flats, as a frame the engraver shows. */
export function signatureFrame(fifths: number): TonalFrame {
  const tonic: Record<number, [Step, -1 | 0 | 1]> = {
    [-2]: ["B", -1],
    [-1]: ["F", 0],
    0: ["C", 0],
    1: ["G", 0],
    2: ["D", 0],
  };
  const t = tonic[fifths];
  if (!t) throw new RangeError(`No mode drill signature with ${fifths} fifths`);
  return fifths === 0
    ? { kind: "mode", final: "C", transposition: 0 }
    : { kind: "key", tonic: t[0], tonicAlter: t[1], quality: "major" };
}

/** The mode of a line: its last note against the signature. Null if it fits none of the six. */
export function modeOf(notes: Pitch[], fifths: number): ModeLetter | null {
  const final = notes[notes.length - 1];
  if (!final) return null;
  const c = (((7 * fifths) % 12) + 12) % 12; // where the signature's "C" lies
  return MODE_OFFSET[(pitchClass(final) - c + 12) % 12] ?? null;
}

/** The octave of a mode from its final under the signature, final repeated at the top. */
export function modeScale(final: Pitch, fifths: number): Pitch[] {
  const sig = keySignature(signatureFrame(fifths));
  return Array.from({ length: 8 }, (_, i) => {
    const p = stepBy(final, i);
    return { ...p, alter: sig[p.step] };
  });
}

/** "2–3 and 6–7 (E–F, B–C)": where the semitones fall, counted from the final. */
export function semitonePlaces(scale: Pitch[]): string {
  const at: number[] = [];
  for (let i = 0; i < 7; i++) {
    const [a, b] = [scale[i], scale[i + 1]];
    if (a && b && midi(b) - midi(a) === 1) at.push(i);
  }
  const deg = at.map((i) => `${i + 1}–${i + 2}`).join(" and ");
  const names = at
    .map(
      (i) =>
        `${noteLabel(scale[i] as Pitch).replace(/-?\d+$/, "")}–${noteLabel(scale[i + 1] as Pitch).replace(/-?\d+$/, "")}`,
    )
    .join(", ");
  return `${deg} (${names})`;
}

/**
 * Moves a line by `fifths` up a fifth each (down for negative), kept near its register: one up
 * = down a fourth, two up = up a tone. Spelled, so B moved up a fifth is F♯, not G♭.
 */
export function transpose(notes: Pitch[], fifths: number): Pitch[] {
  const move: Record<number, [number, number]> = {
    [-2]: [-1, -2],
    [-1]: [3, 5],
    0: [0, 0],
    1: [-3, -5],
    2: [1, 2],
  };
  const m = move[fifths];
  if (!m) throw new RangeError(`Cannot transpose by ${fifths} fifths`);
  return notes.map((p) => {
    const q = stepBy({ ...p, alter: 0 }, m[0]);
    const alter = midi(p) + m[1] - midi(q);
    if (alter < -2 || alter > 2) throw new RangeError(`${pitchName(p)} cannot move`);
    return { ...q, alter: alter as Alter };
  });
}

const signatureWords = (fifths: number, scale: Pitch[]): string => {
  if (fifths === 0) return "no sharps or flats";
  const sig = keySignature(signatureFrame(fifths));
  const marked = [...new Set(scale.map((p) => p.step))].filter((s) => sig[s] !== 0);
  const order = fifths > 0 ? ["F", "C", "G", "D"] : ["B", "E", "A", "D"];
  const list = order
    .filter((s) => marked.includes(s as Step))
    .map((s) => noteLabel({ step: s as Step, alter: sig[s as Step], octave: 4 }).replace(/4$/, ""));
  const n = Math.abs(fifths);
  return `${n === 1 ? "one" : "two"} ${fifths > 0 ? "sharp" : "flat"}${n > 1 ? "s" : ""} (${list.join(", ")})`;
};

export interface ModeQuestion {
  score: Score;
  /** "Fux's cantus in the D mode" or "a scale". */
  source: string;
  /** The letter the question was built from (the tests check it against `answer`). */
  built: ModeLetter;
  fifths: number;
  options: string[];
  accepted: string[];
  answer: string;
  explanation: string;
  why: Record<string, string>;
}

interface Line {
  mode: ModeLetter;
  notes: Pitch[];
  source: string;
}

/** Every line a question can use: the six scales and the modal library's cantus firmi. */
export function modeLines(): Line[] {
  const scales: Line[] = MODES.map((m) => ({
    mode: m,
    notes: modeScale(parsePitch(`${m}${m === "A" ? 3 : 4}`), 0),
    source: "A scale",
  }));
  const cantus: Line[] = LIBRARY.filter((e) => e.style === "modal").flatMap((e) => {
    const notes = e.cf.split(/\s+/).map(parsePitch);
    const mode = modeOf(notes, 0);
    if (!mode || mode !== e.final || notes.some((p) => p.alter !== 0)) return [];
    return [{ mode, notes, source: `${e.name.startsWith("Fux") ? "Fux's" : "A"} cantus firmus` }];
  });
  return [...scales, ...cantus];
}

/** A seeded set: about a third untransposed, the rest moved by one or two sharps or flats. */
export function makeModeQuestions(spec: DrillSpec, seed: number): ModeQuestion[] {
  const rand = seeded(seed);
  const lines = modeLines();
  const out: ModeQuestion[] = [];
  // each mode in turn, so all six come up
  const order = [...MODES];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j] as ModeLetter, order[i] as ModeLetter];
  }
  for (let k = 0; out.length < spec.questions && k < spec.questions * 4; k++) {
    const want = order[k % order.length] as ModeLetter;
    const pool = lines.filter((l) => l.mode === want);
    const line = pool[Math.floor(rand() * pool.length)];
    if (!line) continue;
    const fifths = rand() < 0.35 ? 0 : ([-2, -1, 1, 2][Math.floor(rand() * 4)] as number);
    const notes = transpose(line.notes, fifths);
    const final = notes[notes.length - 1] as Pitch;
    if (Math.abs(final.alter) > 1) continue;
    const mode = modeOf(notes, fifths);
    if (!mode) continue;
    const id = `mode-${out.length}`;
    const score: Score = {
      ...exampleScore(id, [{ notes: notes.map(pitchName).join(" ") }]),
      frame: signatureFrame(fifths),
    };
    const finalName = noteLabel(final).replace(/-?\d+$/, "");
    const places = semitonePlaces(modeScale(final, fifths));
    const where =
      fifths === 0 ? `the ${mode} mode itself` : `the ${mode} mode transposed to ${finalName}`;
    const answer = modeLabel(mode);
    const options = MODES.map(modeLabel);
    const why: Record<string, string> = {};
    for (const m of MODES)
      if (m !== mode) {
        const own = semitonePlaces(modeScale(parsePitch(`${m}4`), 0)).replace(/ \(.*\)$/, "");
        why[modeLabel(m)] = `the ${m} mode has its semitones between ${own}.`;
      }
    out.push({
      score,
      source: `${line.source}${fifths === 0 ? "" : ", transposed"}`,
      built: line.mode,
      fifths,
      options,
      accepted: [answer],
      answer,
      explanation: `It ends on ${finalName}, and the signature has ${signatureWords(fifths, modeScale(final, fifths))}. Counted up from ${finalName}, the semitones fall between ${places}, as in the ${mode} mode: this is ${where}.`,
      why,
    });
  }
  return out;
}
