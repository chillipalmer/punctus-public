/**
 * Sequence (docs/rulebook-tonal-sequence.md, Kennan pp.16-17; Workbook pp.11, 43, 55-56): a port
 * of tools/tsq_reference.py, tested against it (sequence.test.ts).
 *
 * - findSequences: the sequences of one line (SQ.FIND): a figure of three or more notes that comes
 *   back at once, in the same rhythm, a constant number of scale steps away; the last note of a
 *   statement may change if the figure has four notes; a plain scale is not a figure.
 * - TSQ.LIMIT: a fourth statement in a row ("three may be considered a safe limit", p.17).
 * - licence: a merely unusual feature that comes back at the same beat of two statements is
 *   shown as information (pp.16-17, 24, 61-65, 75, 78); an objectionable one is not.
 * - TSQ.PATTERN / TSQ.ALTERED: a completed sequential pattern, note for note (Workbook p.43).
 * - TSQ.ANSWER: a sequence in the cantus answered by one in the counterpoint (Workbook p.11).
 */
import { dia, midi, pitch, STEPS, type Pitch, type Step } from "../../music/pitch";
import type { Severity } from "../types";
import { degreeOf, inKey, type Key } from "./key";

export interface SeqParams {
  /** "Not enough to qualify as a sequence": two notes (p.134). */
  minNotes: number;
  /** With a changed link, the figure needs four notes. */
  minNotesLoose: number;
  maxNotes: number;
  /** "Three may be considered a safe limit" (p.17). */
  limit: number;
}

export const SEQ_PARAMS: SeqParams = { minNotes: 3, minNotesLoose: 4, maxNotes: 16, limit: 3 };

export interface Tone {
  readonly onset: number;
  readonly dia: number;
  readonly midi: number;
}

export interface Run {
  /** Index of the first note of the first statement. */
  readonly start: number;
  /** Notes per statement. */
  readonly notes: number;
  /** Statements. */
  readonly count: number;
  /** Scale steps from one statement to the next. */
  readonly step: number;
  /** Time from one statement to the next. */
  readonly span: number;
  /** The last note of a statement differs (a link). */
  readonly loose: boolean;
  /** Every statement keeps the semitones too. */
  readonly real: boolean;
}

export const runEnd = (r: Run): number => r.start + r.notes * r.count;

export const toneOf = (p: Pitch, onset: number): Tone => ({ onset, dia: dia(p), midi: midi(p) });

function runFrom(T: readonly Tone[], i: number, m: number, loose: boolean): Run | null {
  const n = T.length;
  if (i + 2 * m > n) return null;
  const t0 = T[i] as Tone;
  const span = (T[i + m] as Tone).onset - t0.onset;
  if (span <= 0) return null;
  const cmp = loose ? m - 1 : m;
  const at = (k: number) => T[k] as Tone;
  const relOn = Array.from({ length: m }, (_, j) => at(i + j).onset - t0.onset);
  const relDia = Array.from({ length: m }, (_, j) => at(i + j).dia - t0.dia);
  const relMidi = Array.from({ length: m }, (_, j) => at(i + j).midi - t0.midi);
  if ((relOn[m - 1] as number) >= span) return null;
  let step: number | null = null;
  let real = true;
  let k = 1;
  while (i + (k + 1) * m <= n) {
    const s = i + k * m;
    if (at(s).onset - t0.onset !== k * span) break;
    const t = at(s).dia - at(s - m).dia;
    if (t === 0 || (step !== null && t !== step)) break;
    let ok = true;
    for (let j = 1; j < m && ok; j++) if (at(s + j).onset - at(s).onset !== relOn[j]) ok = false;
    for (let j = 1; j < cmp && ok; j++) if (at(s + j).dia - at(s).dia !== relDia[j]) ok = false;
    if (!ok) break;
    for (let j = 1; j < cmp; j++) if (at(s + j).midi - at(s).midi !== relMidi[j]) real = false;
    step = t;
    k++;
  }
  if (k < 2 || step === null) return null;
  return { start: i, notes: m, count: k, step, span, loose, real };
}

/** A plain scale, or a line by one repeated interval, is not a figure. */
function trivial(T: readonly Tone[], r: Run): boolean {
  const ivs = new Set<number>();
  for (let j = r.start; j < runEnd(r) - 1; j++)
    ivs.add((T[j + 1] as Tone).dia - (T[j] as Tone).dia);
  return ivs.size <= 1;
}

/** SQ.FIND: non-overlapping runs, most notes covered first, then strict, then the shorter figure. */
export function findSequences(T: readonly Tone[], params: SeqParams = SEQ_PARAMS): Run[] {
  const cands: Run[] = [];
  for (let i = 0; i < T.length; i++)
    for (let m = params.minNotes; m <= params.maxNotes; m++)
      for (const loose of [false, true]) {
        if (loose && m < params.minNotesLoose) continue;
        const r = runFrom(T, i, m, loose);
        if (r && !trivial(T, r)) cands.push(r);
      }
  cands.sort(
    (a, b) =>
      b.notes * b.count - a.notes * a.count ||
      Number(a.loose) - Number(b.loose) ||
      a.notes - b.notes ||
      a.start - b.start,
  );
  const taken = new Array<boolean>(T.length).fill(false);
  const out: Run[] = [];
  for (const r of cands) {
    let free = true;
    for (let j = r.start; j < runEnd(r); j++) if (taken[j]) free = false;
    if (!free) continue;
    for (let j = r.start; j < runEnd(r); j++) taken[j] = true;
    out.push(r);
  }
  return out.sort((a, b) => a.start - b.start);
}

/** TSQ.LIMIT: the index of the first note of each statement past the limit's. */
export function overLimit(runs: readonly Run[], params: SeqParams = SEQ_PARAMS): number[] {
  return runs.filter((r) => r.count > params.limit).map((r) => r.start + params.limit * r.notes);
}

// ---------------------------------------------------------------------------------------------
// Moving a pitch by scale steps in a key (a tonal sequence)
// ---------------------------------------------------------------------------------------------
/** The key's own accidental on each letter (natural minor in minor). */
function sig(key: Key): Record<Step, number> {
  const out = {} as Record<Step, number>;
  for (const s of STEPS) out[s] = -(degreeOf(key, pitch(s, 0, 4))[1] as number);
  return out;
}

const at = (d: number, alter: number): Pitch => {
  const octave = Math.floor(d / 7);
  return pitch(STEPS[d - octave * 7] as Step, alter as Pitch["alter"], octave);
};

/** p moved by scale steps on the key's own note. */
export function diatonicMove(key: Key, p: Pitch, steps: number): Pitch {
  const s = sig(key);
  const q = at(dia(p) + steps, 0);
  return at(dia(q), s[q.step]);
}

/**
 * p moved by scale steps in a tonal sequence: its distance from the key's note is kept where the
 * result stays in the key (G# in A minor a step lower is F#), otherwise the key's own note.
 */
export function moveInKey(key: Key, p: Pitch, steps: number): Pitch {
  const s = sig(key);
  const d = dia(p) + steps;
  const letter = at(d, 0).step;
  const carried = s[letter] + p.alter - s[p.step];
  if (Math.abs(carried) <= 2) {
    const q = at(d, carried);
    if (inKey(key, q)) return q;
  }
  return diatonicMove(key, p, steps);
}

// ---------------------------------------------------------------------------------------------
// TSQ.PATTERN / TSQ.ALTERED: completing a sequential pattern
// ---------------------------------------------------------------------------------------------
/** One pulse of a voice: a pitch name, "-" (held), "r" (rest) or "_" (not written yet). */
export type Token = string;

/** The model statement (L pulses) continued by `step` scale steps a statement, `total` pulses. */
export function expectedPassage(
  key: Key,
  model: readonly Token[],
  step: number,
  total: number,
  parse: (s: string) => Pitch,
  name: (p: Pitch) => string,
): Token[] {
  const L = model.length;
  return Array.from({ length: total }, (_, t) => {
    const k = Math.floor(t / L);
    const tok = model[t % L] as Token;
    return tok === "-" || tok === "r" ? tok : name(moveInKey(key, parse(tok), k * step));
  });
}

export interface PatternFinding {
  rule: "TSQ.PATTERN" | "TSQ.ALTERED";
  severity: Severity;
  /** 1-based beat. */
  beat: number;
  detail: string;
}

/**
 * The notes of one voice of a completed pattern, pulse by pulse, against the model moved by the
 * step: a wrong letter or octave, or a hold or note out of place, is TSQ.PATTERN (once a beat);
 * the right letter outside the key is TSQ.ALTERED. Pulses not yet written ("_") are skipped.
 */
export function patternFindings(
  key: Key,
  voice: string,
  model: readonly Token[],
  got: readonly Token[],
  step: number,
  pulse: number,
  parse: (s: string) => Pitch,
): PatternFinding[] {
  const L = model.length;
  const bad = new Set<number>();
  const out: PatternFinding[] = [];
  for (let t = L; t < got.length; t++) {
    const k = Math.floor(t / L);
    const a = got[t] as Token;
    const m = model[t % L] as Token;
    const beat = Math.floor(t / pulse) + 1;
    if (a === "_") continue;
    if (a === "-" || a === "r" || m === "-" || m === "r") {
      if (a !== m) bad.add(beat);
      continue;
    }
    const pa = parse(a);
    const pm = parse(m);
    if (dia(pa) !== dia(pm) + k * step) bad.add(beat);
    else if (!inKey(key, pa))
      out.push({ rule: "TSQ.ALTERED", severity: "warning", beat, detail: `${voice} ${a}` });
  }
  for (const b of [...bad].sort((x, y) => x - y))
    out.push({
      rule: "TSQ.PATTERN",
      severity: "error",
      beat: b,
      detail: `${voice} leaves the pattern`,
    });
  return out;
}

// ---------------------------------------------------------------------------------------------
// The licence (pp.16-17, 24, 61-65, 75, 78)
// ---------------------------------------------------------------------------------------------
/** "Merely unusual": justified when it comes back in the sequence. */
export const LICENSABLE: ReadonlySet<string> = new Set([
  "TN.MEL.REPEAT",
  "TN2.MEL.ANTICIPATED",
  "TN2.MEL.STEP_LEAP",
  "TN2.MEL.LEAP_TURN",
  "TN2.MEL.LEAPS",
  "TN.VERT.OCTAVE",
  "TN.VERT.DOUBLED_THIRD",
  "TND.TIE.UNUSABLE",
  "TND.RHYTHM.SNAP",
  "TML.RHYTHM.WEAK_LONG",
]);

export const licensable = (rule: string, severity: string): boolean =>
  LICENSABLE.has(rule) || (rule === "TN.MEL.INTERVAL" && severity === "warning");

/**
 * Which findings (rule, severity, 1-based beat) the sequence justifies: a licensable finding
 * found at the same beat of two statements of `sb` beats or more. Returns their indices.
 */
export function licensed(
  fs: readonly { rule: string; severity: string; beat: number }[],
  sb: number,
): Set<number> {
  const where = new Map<string, Set<number>>();
  fs.forEach((f) => {
    const k = Math.floor((f.beat - 1) / sb);
    const key = `${f.rule}@${(f.beat - 1) % sb}`;
    where.set(key, (where.get(key) ?? new Set()).add(k));
  });
  const out = new Set<number>();
  fs.forEach((f, i) => {
    const key = `${f.rule}@${(f.beat - 1) % sb}`;
    if (licensable(f.rule, f.severity) && (where.get(key)?.size ?? 0) >= 2) out.add(i);
  });
  return out;
}

// ---------------------------------------------------------------------------------------------
// TSQ.ANSWER
// ---------------------------------------------------------------------------------------------
/**
 * The cantus's sequences that the counterpoint does not answer: for each, the 1-based beat where
 * its second statement starts. A sequence answers when its statements are as long and it covers
 * at least half the cantus's sequence. Times: cantus notes at beat*ratio, counterpoint per pulse.
 */
export function unanswered(cf: readonly Tone[], cp: readonly Tone[], ratio: number): number[] {
  const rcf = findSequences(cf);
  const rcp = findSequences(cp);
  const out: number[] = [];
  for (const r of rcf) {
    const a = (cf[r.start] as Tone).onset;
    const b = (cf[runEnd(r) - 1] as Tone).onset + ratio;
    let covered = 0;
    for (const q of rcp) {
      if (q.span !== r.span) continue;
      const qa = (cp[q.start] as Tone).onset;
      const qb = (cp[runEnd(q) - 1] as Tone).onset + 1;
      covered = Math.max(covered, Math.min(b, qb) - Math.max(a, qa));
    }
    if (covered * 2 < b - a) out.push(r.start + r.notes + 1);
  }
  return out;
}

/** The sequence rules and their default severities (rulebook-tonal-sequence.md). */
export const SEQUENCE_SEVERITIES: Readonly<Record<string, Severity>> = {
  "TSQ.LIMIT": "suggestion",
  "TSQ.ANSWER": "suggestion",
  "TSQ.PATTERN": "error",
  "TSQ.ALTERED": "warning",
};

/** For the registry. */
export const SEQUENCE_RULES: Readonly<Record<string, null>> = Object.fromEntries(
  Object.keys(SEQUENCE_SEVERITIES).map((k) => [k, null]),
);
