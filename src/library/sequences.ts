/**
 * Sequence exercises (docs/rulebook-tonal-sequence.md §10), on original patterns in Kennan's
 * formats (his own and the Workbook's motives are under copyright; Bach's own sequences come
 * later, with the Bach florid mode: project owner's decision, 2026-12-12).
 *
 * - Complete the sequence (Workbook pp.43, 55-56): the first statement of a pattern is given in
 *   every voice, with its 1:1 basis, and the first note of the second statement in the upper
 *   voice; the student continues every voice by sequential repetition to the end point. The
 *   answer is the exact continuation. Two voices ride on divided activity (stage V), three on
 *   Kennan's "convert" kind. Each pattern is fixtures/tonal-sequence.json's model of that name.
 * - Answer the sequence (Workbook p.11): 2:1 below an original cantus whose first bars are a
 *   sequence; the kept answer answers it with one.
 */
import { kennan3FixtureToScore } from "../model/kennan3Loader";
import { dividedFixtureToScore } from "../model/dividedLoader";
import type { Score } from "../model/types";
import { parsePitch, pitchName } from "../music/pitch";
import { keyOf, parseKey } from "../counterpoint/tonal/key";
import { expectedPassage } from "../counterpoint/tonal/sequence";
import type { CantusEntry } from "./cantus";
import { kennanExercise } from "./kennan";

type V = "upper" | "middle" | "lower";

export interface SequencePattern {
  id: string;
  key: string;
  metre: string;
  /** Notes a beat. */
  pulse: number;
  statementBeats: number;
  /** Scale steps per statement. */
  step: number;
  /** Beats in the whole passage, the last holding one note. */
  beats: number;
  /** The statement's 1:1 basis, one note a beat in each voice. */
  basis: Partial<Record<V, string>>;
  /** The statement, one token a pulse in each voice. */
  model: Partial<Record<V, string>>;
}

/** The patterns, SQ-*-MODEL and SQ3-*-MODEL of fixtures/tonal-sequence.json. */
export const SEQUENCE_PATTERNS: readonly SequencePattern[] = [
  {
    id: "SQ-C",
    key: "C major",
    metre: "4/4",
    pulse: 2,
    statementBeats: 2,
    step: -1,
    beats: 7,
    basis: { upper: "E5 C5", lower: "C3 A2" },
    model: { upper: "E5 D5 C5 E5", lower: "C3 - A2 C3" },
  },
  {
    id: "SQ-G",
    key: "G major",
    metre: "4/4",
    pulse: 4,
    statementBeats: 2,
    step: 1,
    beats: 7,
    basis: { upper: "B4 G4", lower: "G2 E2" },
    model: { upper: "B4 C5 D5 B4 G4 A4 B4 -", lower: "G2 - - - E2 - - G2" },
  },
  {
    id: "SQ-DM",
    key: "D minor",
    metre: "4/4",
    pulse: 2,
    statementBeats: 2,
    step: 1,
    beats: 7,
    basis: { upper: "F4 G4", lower: "D3 G2" },
    model: { upper: "F4 A4 G4 F4", lower: "D3 - G2 D3" },
  },
  {
    id: "SQ-F",
    key: "F major",
    metre: "3/4",
    pulse: 2,
    statementBeats: 3,
    step: -1,
    beats: 10,
    basis: { upper: "A4 Bb4 A4", lower: "F3 E3 F3" },
    model: { upper: "A4 - Bb4 C5 A4 Bb4", lower: "F3 A3 E3 G3 F3 -" },
  },
  {
    id: "SQ3-C",
    key: "C major",
    metre: "4/4",
    pulse: 2,
    statementBeats: 2,
    step: -1,
    beats: 7,
    basis: { upper: "E5 C5", middle: "G4 A4", lower: "C3 A2" },
    model: { upper: "E5 D5 C5 E5", middle: "G4 - A4 -", lower: "C3 - A2 C3" },
  },
];

const STEP_WORDS: Record<number, string> = {
  1: "a step higher",
  [-1]: "a step lower",
  2: "a third higher",
  [-2]: "a third lower",
};

export const findPattern = (id: string): SequencePattern | undefined =>
  SEQUENCE_PATTERNS.find((p) => p.id === id);

const voicesOf = (p: SequencePattern): V[] =>
  p.model.middle ? ["upper", "middle", "lower"] : ["upper", "lower"];

/** "C major, 4/4, two voices, each statement a step lower". */
export const patternLabel = (p: SequencePattern): string =>
  `${p.key}, ${p.metre}, ${voicesOf(p).length === 3 ? "three" : "two"} voices, each statement ${STEP_WORDS[p.step] ?? `${p.step} steps away`}`;

const tokens = (s: string) => s.split(/\s+/).filter((t) => t !== "" && t !== "|");

/** Tokens to a bar-lined string (one beat = `pulse` tokens, the last beat one). */
function barred(toks: readonly string[], perBar: number): string {
  const out: string[] = [];
  for (let i = 0; i < toks.length; i += perBar) out.push(toks.slice(i, i + perBar).join(" "));
  return out.join(" | ");
}

/** The passage Punctus keeps: every voice continued exactly, one token a pulse. */
export function patternAnswer(p: SequencePattern): Partial<Record<V, string[]>> {
  const key = keyOf(parseKey(p.key));
  const total = (p.beats - 1) * p.pulse + 1;
  const out: Partial<Record<V, string[]>> = {};
  for (const v of voicesOf(p))
    out[v] = expectedPassage(key, tokens(p.model[v] ?? ""), p.step, total, parsePitch, pitchName);
  return out;
}

/** The basis of the whole passage, one note a beat, moved with the pattern. */
function passageBasis(p: SequencePattern): Partial<Record<V, string[]>> {
  const key = keyOf(parseKey(p.key));
  const out: Partial<Record<V, string[]>> = {};
  for (const v of voicesOf(p)) {
    const b = tokens(p.basis[v] ?? "");
    // the basis is the same pattern with one pulse a beat
    out[v] = expectedPassage(key, b, p.step, p.beats, parsePitch, pitchName);
  }
  return out;
}

const beatsPerBar = (metre: string) => Number(metre.split("/")[0]);

/** The score: the given statement, and the rest of every voice to write. */
function patternScore(p: SequencePattern, voices: Partial<Record<V, string[]>>): Score {
  const vs = voicesOf(p);
  const perBar = beatsPerBar(p.metre);
  const basis = passageBasis(p);
  const bars = (v: V) => barred(basis[v] ?? [], perBar);
  const line = (v: V) => barred(voices[v] ?? [], perBar * p.pulse);
  const id = `seq-${p.id.toLowerCase()}`;
  const description = `Complete the sequence, ${patternLabel(p)}`;
  if (vs.length === 2)
    return dividedFixtureToScore({
      id,
      description,
      key: p.key,
      metre: p.metre,
      pulse: p.pulse,
      basis: { upper: bars("upper"), lower: bars("lower") },
      cfPosition: "upper",
      upper: line("upper"),
      lower: line("lower"),
      fragment: true,
    });
  return kennan3FixtureToScore({
    id,
    description,
    key: p.key,
    metre: p.metre,
    kind: "convert",
    pulse: p.pulse,
    basis: { upper: bars("upper"), middle: bars("middle"), lower: bars("lower") },
    basis_cf: "upper",
    cf: "upper",
    voices: { upper: line("upper"), middle: line("middle"), lower: line("lower") },
    fragment: true,
  });
}

/** A "complete the sequence" exercise. */
export function sequenceExercise(p: SequencePattern): Score {
  const L = p.statementBeats * p.pulse;
  const answer = patternAnswer(p);
  const start: Partial<Record<V, string[]>> = {};
  for (const v of voicesOf(p)) {
    const a = answer[v] ?? [];
    // the first statement, and the first note of the second in the upper voice
    start[v] = a.map((t, i) => (i < L || (v === "upper" && i === L) ? t : "_"));
  }
  const s = patternScore(p, start);
  const vs = voicesOf(p);
  const g = s.context;
  // the given notes are locked; every voice is written
  const statementEnd = p.statementBeats / beatsPerBar(p.metre);
  const firstOfNext = (v: string, onset: number) =>
    v === s.voices[0]?.id && Math.abs(onset - statementEnd) < 1e-9;
  const voices = s.voices.map((v) => ({
    ...v,
    role: "counterpoint" as const,
    editable: true,
    events: v.events.map((e) => {
      const o = e.onset.n / e.onset.d;
      const given = o < statementEnd - 1e-9 || (e.kind === "note" && firstOfNext(v.id, o));
      return given ? { ...e, locked: true } : { ...e, locked: false };
    }),
  }));
  const text =
    `Continue the pattern by sequential repetition, each statement ${STEP_WORDS[p.step] ?? `${p.step} scale steps away`}, ` +
    `in every voice, to the end of the passage. The first statement is given${vs.length === 2 ? "" : " in all three voices"}, and the first note of the next one in the upper voice. ` +
    "Copy the pattern note for note within the key, so that its harmony moves with it. Switch voices with V.";
  return {
    ...s,
    voices,
    context: {
      ...(g as NonNullable<Score["context"]>),
      sequence: {
        kind: "complete",
        statementBeats: p.statementBeats,
        step: p.step,
        model: Object.fromEntries(vs.map((v) => [v, tokens(p.model[v] ?? "")])),
      },
      instructions: { text },
      provenance: {
        origin: "curated",
        sourceCitation: "Original (Punctus), in the form of Kennan's Workbook pp.43, 55-56",
      },
    },
  };
}

/** The answer Punctus keeps for a "complete the sequence" exercise. */
export function sequenceAnswer(score: Score): Score | null {
  const seq = score.context?.sequence;
  if (seq?.kind !== "complete") return null;
  const id = (score.context?.exerciseId ?? "").replace(/^seq-/, "").toUpperCase();
  const p = findPattern(id);
  if (!p) return null;
  const full = patternScore(p, patternAnswer(p));
  return {
    ...score,
    voices: score.voices.map((v, i) => ({ ...v, events: full.voices[i]?.events ?? v.events })),
  };
}

// ---------------------------------------------------------------------------------------------
// Answer the sequence (Workbook p.11)
// ---------------------------------------------------------------------------------------------
/** The cantus with a sequence: SQA-C of fixtures/tonal-sequence.json. */
export const SEQUENCE_CANTUS: readonly CantusEntry[] = [
  {
    id: "seq-cantus-1",
    name: "Punctus sequence cantus 1, C major, 4/4",
    final: "C",
    style: "tonal",
    key: "C major",
    metre: "4/4",
    cf: "C5 E5 D5 F5 | E5 G5 F5 D5 | C5",
    kennan: ["below"],
    source: "Original (Punctus), in the form of Kennan's Workbook p.11",
    origin: "original",
    teacherReviewed: false,
    clean: { above: { count: 0, exact: false }, below: { count: 0, exact: false } },
  },
];

/** An "answer the sequence" exercise: 2:1 below the cantus. */
export function answerExercise(e: CantusEntry): Score {
  const s = kennanExercise(e, "below", 2);
  const text =
    "Write two notes against each note of the cantus, below it, in C major. The cantus's first two bars are a sequence: the figure of bar 1 comes back a third higher in bar 2. " +
    "Where a sequence occurs in the given voice, use one in your line as well (Kennan's Workbook p.11), then close with an authentic cadence.";
  return {
    ...s,
    context: {
      ...(s.context as NonNullable<Score["context"]>),
      sequence: { kind: "answer" },
      instructions: { text },
    },
  };
}

export const findSequenceCantus = (id: string): CantusEntry | undefined =>
  SEQUENCE_CANTUS.find((e) => e.id === id);
