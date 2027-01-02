/**
 * Kennan's ratios against a cantus in mixed values (docs/rulebook-tonal-rhythm.md): freer
 * rhythm. Mirrors tools/tnr_reference.py exactly, ties included, because the differential test
 * compares the two.
 *
 * Both voices lie on a grid of `pulse` pulses a beat (2, 3 or 4). The cantus may hold a note
 * across beats or move within a beat; the counterpoint strikes a note a pulse by default, and may
 * hold one or open with a rest. Each beat implies one chord, read as 2:1 reads it (florid.ts)
 * from the beat's principal vertical: the first moment where both voices sound chord tones
 * forming an essential interval. With one cantus note a beat and one counterpoint note a pulse
 * this is florid.ts exactly.
 */
import { classify, interval, melodic, motion, type Interval } from "../../music/intervals";
import { dia, midi, pitchName, type Pitch } from "../../music/pitch";
import type { Severity } from "../types";
import {
  CHROMATIC_VOCAB,
  label,
  leadingRole,
  matchesPin,
  roleOf,
  TONIC,
  transPref,
  type Chord,
  type Reading,
  type Role,
} from "./harmony";
import { FLORID_VOCAB, floridDefaults, nhtKind } from "./florid";
import { SYNC_SEVERITIES } from "./fourth";
import { harmonyCases } from "./practice";
import { degreeOf, inKey, isLeadingTone, isTonic, type Key } from "./key";
import {
  appliedRules,
  cadenceKind,
  chromaticSemitone,
  crossRelations,
  harmonyAt,
  leapCase,
  type SeverityOf,
  type Strength,
} from "./rules";
import { DIVIDED_SEVERITIES, type PulseNote } from "./divided";
import {
  consonantFigure,
  figure,
  resolutionOf,
  type FoundSuspension,
  type SuspensionTask,
} from "./suspension";

const DOMINANTS = new Set(["V", "vii°"]);
/** The 1:1 rules this checker replaces for the counterpoint line (as florid.ts). */
const RESOLVED_HERE = new Set([
  "TN.LT.RESOLUTION",
  "TN.SEVENTH.RESOLUTION",
  "TN.CHROM.RESOLUTION",
  "TN.VERT.DOUBLED_LT",
]);

const diaStep = (a: Pitch, b: Pitch): boolean =>
  Math.abs(dia(a) - dia(b)) === 1 && midi(a) !== midi(b);
const cstep = (a: Pitch, b: Pitch): boolean => diaStep(a, b) || chromaticSemitone(a, b);
const dir = (a: Pitch, b: Pitch): number => Math.sign(midi(b) - midi(a));

export interface RhythmInput {
  key: Key;
  /** Per beat (R.METRE). */
  strength: readonly Strength[];
  /** Pulses a beat: the ratio. */
  pulse: number;
  /** All pulses: (beats - 1) * pulse + 1, the last one the final. */
  total: number;
  cf: readonly PulseNote[];
  cp: readonly PulseNote[];
  /** The pulse the counterpoint's first note may start at (after an opening rest). */
  opening: number;
  cfPosition: "lower" | "upper";
  fragment: boolean;
  pins: readonly (string | null)[];
  chromatic?: boolean;
  /** Beats with an unwritten pulse: no gap is reported there, and no harmony is read. */
  unfinished?: ReadonlySet<number>;
  /**
   * Mixed figures (rulebook-tonal-mixed.md): the grid has MIXED_PULSE pulses a beat and each beat
   * of the counterpoint takes its own figure; the rhythm rules of §4 replace the fixed pulse's.
   */
  mixed?: boolean;
  /** A suspension exercise (rulebook-tonal-suspensions.md §5): SU.COUNT and SU.CONSONANT. */
  task?: SuspensionTask;
  /**
   * A chorale tune (rulebook-tonal-task-variety.md §5): the 0-based beats a fermata note is struck
   * on. A pause on the fermata's beats is no TND.PULSE.GAP; each but the last needs a cadence.
   */
  fermatas?: readonly number[];
}

/** Pulses a beat in a mixed-figure exercise: halves, thirds and quarters of the beat at once. */
export const MIXED_PULSE = 12;

export interface RhythmFinding {
  rule: string;
  severity: Severity;
  /** 1-based beat. */
  beat: number;
  case?: string;
  detail: string;
  /** The voice the finding is about, where it is about one note of the cantus. */
  voice?: "cf" | "cp";
}

/** A beat's chord, its principal vertical and the role of every note sounding in it. */
export interface RhythmBeatReading {
  readonly reading: Reading;
  /** The pulse of the principal vertical. */
  readonly principal: number;
  /** Per counterpoint note sounding in the beat: its role, or null (a non-harmonic tone). */
  readonly tones: readonly (Role | null)[];
  /** The same for the cantus. */
  readonly cfTones: readonly (Role | null)[];
}

export interface RhythmResult {
  findings: RhythmFinding[];
  /** The reading per beat (null: no chord), or null while a beat is unfinished. */
  reading: (RhythmBeatReading | null)[] | null;
  /** A suspension exercise's suspensions in the counterpoint. */
  suspensions?: FoundSuspension[];
}

type Perfect = "5" | "8" | null;
const perf = (iv: Interval): Perfect =>
  iv.quality !== "P"
    ? null
    : iv.simple === 5
      ? "5"
      : iv.simple === 1 || iv.simple === 8
        ? "8"
        : null;

/** Both voices on the pulse grid: what sounds when, beat by beat. */
export class Grid {
  readonly n: number;
  constructor(
    readonly cf: readonly PulseNote[],
    readonly cp: readonly PulseNote[],
    readonly p: number,
    readonly total: number,
    readonly pos: "lower" | "upper",
  ) {
    this.n = Math.floor((total - 1) / p) + 1;
  }
  span(i: number): [number, number] {
    const lo = i * this.p;
    return [lo, i < this.n - 1 ? lo + this.p : this.total];
  }
  beatOf(t: number): number {
    return Math.min(Math.floor(t / this.p), this.n - 1);
  }
  static at(notes: readonly PulseNote[], t: number): PulseNote | null {
    for (const nt of notes) if (nt.start <= t && t < nt.end) return nt;
    return null;
  }
  cfAt(t: number) {
    return Grid.at(this.cf, t);
  }
  cpAt(t: number) {
    return Grid.at(this.cp, t);
  }
  inside(notes: readonly PulseNote[], i: number): PulseNote[] {
    const [lo, hi] = this.span(i);
    return notes.filter((nt) => nt.start < hi && nt.end > lo);
  }
  /** The beat itself and every attack in it, in order. */
  moments(i: number): number[] {
    const [lo, hi] = this.span(i);
    const ts = new Set<number>([lo]);
    for (const nt of [...this.cf, ...this.cp])
      if (lo <= nt.start && nt.start < hi) ts.add(nt.start);
    return [...ts].sort((a, b) => a - b);
  }
  lowerUpper(cf: Pitch, cp: Pitch): [Pitch, Pitch] {
    return this.pos === "lower" ? [cf, cp] : [cp, cf];
  }
  vertical(cf: Pitch, cp: Pitch): Interval {
    const [lo, hi] = this.lowerUpper(cf, cp);
    return interval(lo, hi);
  }
}

/** R.READING: every chord that holds the cantus note at the beat and an essential vertical. */
export function rhythmReadings(
  key: Key,
  g: Grid,
  i: number,
  chromatic = false,
): RhythmBeatReading[] {
  const cps = g.inside(g.cp, i);
  const cfs = g.inside(g.cf, i);
  const out = readingsFrom(key, g, i, cps, cfs, FLORID_VOCAB[key.mode]);
  if (chromatic && (out.length === 0 || ![...cps, ...cfs].every((nt) => inKey(key, nt.pitch))))
    out.push(...readingsFrom(key, g, i, cps, cfs, CHROMATIC_VOCAB[key.mode]));
  return out;
}

function readingsFrom(
  key: Key,
  g: Grid,
  i: number,
  cps: readonly PulseNote[],
  cfs: readonly PulseNote[],
  vocab: readonly Chord[],
): RhythmBeatReading[] {
  const out: RhythmBeatReading[] = [];
  const [lo] = g.span(i);
  const last = i === g.n - 1;
  const head = g.cfAt(lo);
  const moments = g.moments(i);
  for (const ch of vocab) {
    if (head === null || roleOf(ch, key, head.pitch) === null) continue;
    const tones = cps.map((nt) => roleOf(ch, key, nt.pitch));
    const cfTones = cfs.map((nt) => roleOf(ch, key, nt.pitch));
    if (ch.seventh && !tones.includes("7") && !cfTones.includes("7")) continue;
    let principal: [number, Role, Role] | null = null;
    for (const t of moments) {
      const a = g.cfAt(t);
      const b = g.cpAt(t);
      if (a === null || b === null) continue;
      const ra = roleOf(ch, key, a.pitch);
      const rb = roleOf(ch, key, b.pitch);
      if (ra === null || rb === null) continue;
      const iv = g.vertical(a.pitch, b.pitch);
      const tritone =
        (iv.simple === 4 || iv.simple === 5) && (iv.quality === "A" || iv.quality === "d");
      if (classify(iv) === "dissonant" && !(tritone && ch.seventh)) continue; // never essential
      principal = [t, ra, rb];
      break;
    }
    if (principal === null) continue;
    const [t, rc, rp] = principal;
    const [rb, ru] = g.pos === "lower" ? [rc, rp] : [rp, rc];
    if (ch.name === "N" && rb === "5") continue; // the Neapolitan: first inversion or root
    const nht = tones.filter((x) => x === null).length + cfTones.filter((x) => x === null).length;
    let pref = ch.pref + 0.6 * nht;
    const notes: [Pitch, Role | null][] = [
      ...cps.map((nt, k): [Pitch, Role | null] => [nt.pitch, tones[k] ?? null]),
      ...cfs.map((nt, k): [Pitch, Role | null] => [nt.pitch, cfTones[k] ?? null]),
    ];
    pref += 5 * 1e2 * notes.filter(([x, r]) => r === null && !inKey(key, x)).length;
    if (rb === "3") pref += 0.3;
    if (rb === "5") pref += 1.0;
    if (rb === "3" && ru === "3") pref += 1.0;
    if (ch.seventh) pref += 1.0;
    if (ch.name.startsWith("vii") && rb === "R") pref += 2.0;
    if (last && (tones.length === 0 || tones[tones.length - 1] === null)) continue;
    out.push({ reading: { chord: ch, bass: rb, upper: ru, pref }, principal: t, tones, cfTones });
  }
  return out;
}

const WEIGHT: Readonly<Record<Severity | "hidden", number>> = {
  error: 1e6,
  warning: 1e4,
  hidden: 1e5,
  suggestion: 1e2,
  info: 1,
};

interface BeatFinding {
  rule: string;
  severity: Severity | "hidden";
  detail: string;
  case?: string;
}

interface Ctx {
  inp: RhythmInput;
  g: Grid;
  fragment: boolean;
  sev: SeverityOf;
}

/** Kennan's rules for a ratio against a cantus in mixed values, and the reading they judged. */
export function analyseRhythm(inp: RhythmInput, sev: SeverityOf): RhythmResult {
  const { key, pulse: p, cfPosition } = inp;
  const chromatic = inp.chromatic ?? false;
  const g = new Grid(inp.cf, inp.cp, p, inp.total, cfPosition);
  const n = g.n;
  const line = inp.cp;
  const F: RhythmFinding[] = [];
  const add = (rule: string, beat: number, detail = "", kase?: string, voice?: "cf" | "cp") => {
    const s = sev(rule, kase);
    if (s)
      F.push({
        rule,
        severity: s,
        beat,
        detail,
        ...(kase ? { case: kase } : {}),
        ...(voice ? { voice } : {}),
      });
  };
  const st = chromatic ? cstep : diaStep;
  const stLeap = (a: Pitch, b: Pitch) => !st(a, b) && midi(a) !== midi(b);

  // ---- the counterpoint as a line (F.LINE, R.LINE) ----------------------------------------
  for (let k = 0; k + 1 < line.length; k++) {
    const a = line[k] as PulseNote;
    const b = line[k + 1] as PulseNote;
    const i2 = g.beatOf(b.start);
    if (midi(a.pitch) === midi(b.pitch)) {
      add("TN.MEL.REPEAT", i2 + 1, pitchName(a.pitch)); // p.38; p.61 (c)
      continue;
    }
    const iv = melodic(a.pitch, b.pitch);
    const c = leapCase(a.pitch, b.pitch, chromatic);
    if (c)
      add(
        "TN.MEL.INTERVAL",
        i2 + 1,
        `${iv.quality}${iv.size} ${iv.direction > 0 ? "up" : "down"}`,
        c,
      );
    if (key.mode === "minor" && !(chromatic && chromaticSemitone(a.pitch, b.pitch))) {
      const [dg, diff] = degreeOf(key, a.pitch);
      const i = g.beatOf(a.start);
      if (dg === 5 && diff === 1 && iv.direction < 0)
        add("TN.MINOR.SIX_SEVEN", i + 1, `raised 6th ${pitchName(a.pitch)} falls`); // p.14
      if (dg === 6 && diff === 0 && iv.direction > 0)
        add("TN.MINOR.SIX_SEVEN", i + 1, `lowered 7th ${pitchName(a.pitch)} rises`);
    }
  }
  if (!chromatic) {
    for (const nt of line)
      if (!inKey(key, nt.pitch))
        add("TN.KEY.CHROMATIC", g.beatOf(nt.start) + 1, pitchName(nt.pitch));
  } else {
    const v = (notes: readonly PulseNote[]) =>
      notes.map((nt) => [Math.floor((nt.start * 12) / p), g.beatOf(nt.start), nt.pitch] as const);
    for (const [beat, detail] of crossRelations(key, [v(inp.cf), v(line)]))
      add("TN.CROSS_RELATION", beat + 1, detail); // p.55 Ex.9
  }
  for (let k = 0; k + 2 < line.length; k++) {
    const na = line[k] as PulseNote;
    const nb = line[k + 1] as PulseNote;
    const nc = line[k + 2] as PulseNote;
    const [a, b, c] = [na.pitch, nb.pitch, nc.pitch];
    const i2 = g.beatOf(nc.start);
    const names = `${pitchName(a)} ${pitchName(b)} ${pitchName(c)}`;
    const short = nb.end - nb.start < p; // a rule of fast values (p.61)
    if (short && st(a, b) && stLeap(b, c) && dir(a, b) === dir(b, c))
      add("TN2.MEL.STEP_LEAP", i2 + 1, names, nc.start % p === 0 ? "into-beat" : "within-beat");
    if (stLeap(a, b) && stLeap(b, c) && dir(a, b) === dir(b, c)) {
      if (Math.abs(midi(b) - midi(a)) >= 8 && Math.abs(midi(c) - midi(b)) >= 8)
        add("TN2.MEL.LEAPS", i2 + 1, "two large leaps one way");
      else if (
        ![...FLORID_VOCAB[key.mode], ...(chromatic ? CHROMATIC_VOCAB[key.mode] : [])].some((ch) =>
          [a, b, c].every((x) => roleOf(ch, key, x) !== null),
        )
      )
        add("TN2.MEL.LEAPS", i2 + 1, `${names} outline no chord`);
    }
    if (Math.abs(midi(b) - midi(a)) >= 8 && dir(b, c) === dir(a, b))
      add("TN2.MEL.LEAP_TURN", i2 + 1, names);
  }
  if (inp.mixed)
    // the note on the middle of a beat in quarters, with another after it in the beat,
    // anticipates the next beat's first note (p.64 Ex.8e: 4:1's third note)
    for (let i = 0; i + 1 < n; i++) {
      const lo = i * p;
      const mid = line.find((nt) => nt.start === lo + p / 2);
      const later = line.some((nt) => nt.start > lo + p / 2 && nt.start < lo + p);
      const b = line.find((nt) => nt.start === lo + p);
      if (mid && later && b && midi(mid.pitch) === midi(b.pitch))
        add("TN2.MEL.ANTICIPATED", i + 2, pitchName(b.pitch));
    }
  else if (p === 4)
    // the third note of a group anticipates the next beat's first note (p.64 Ex.8e)
    for (let i = 0; i + 1 < n; i++) {
      const a = line.find((nt) => nt.start === i * p + 2);
      const b = line.find((nt) => nt.start === (i + 1) * p);
      if (a && b && midi(a.pitch) === midi(b.pitch))
        add("TN2.MEL.ANTICIPATED", i + 2, pitchName(b.pitch));
    }
  // a tie into a longer value (p.78); short-long (p.77)
  for (const nt of line) {
    if (nt.start % p === 0) continue;
    const boundary = (Math.floor(nt.start / p) + 1) * p;
    if (nt.end > boundary && nt.end - boundary > boundary - nt.start)
      add("TND.TIE.LONGER", g.beatOf(boundary) + 1, pitchName(nt.pitch));
  }
  for (let k = 0; k + 1 < line.length; k++) {
    const a = line[k] as PulseNote;
    const b = line[k + 1] as PulseNote;
    const da = a.end - a.start;
    // short-long: one pulse then three (a fixed pulse), or any value then three times it (mixed)
    const snap = inp.mixed ? da < p && b.end - b.start >= 3 * da : da === 1 && b.end - b.start >= 3;
    if (a.start % p === 0 && snap && b.start === a.end && g.beatOf(b.start) < n - 1)
      add("TND.RHYTHM.SNAP", g.beatOf(a.start) + 1, `${pitchName(a.pitch)} ${pitchName(b.pitch)}`);
  }
  if (inp.mixed) mixedRhythm(inp, g, add);

  // ---- verticals and motion (F.VERT, F.PARALLEL, R.MOTION) --------------------------------
  for (let i = 0; i < n; i++)
    for (const t of g.moments(i)) {
      const a = g.cfAt(t);
      const b = g.cpAt(t);
      if (a === null || b === null) continue;
      const [lo, hi] = g.lowerUpper(a.pitch, b.pitch);
      if (midi(lo) > midi(hi)) add("TN.CROSSING", i + 1); // p.38
      const iv = g.vertical(a.pitch, b.pitch);
      if (t === g.span(i)[0] && iv.semis > 24)
        add("TN.SPACING.WIDE", i + 1, `${iv.quality}${iv.size}`);
    }
  const vert = (t: number): [Pitch, Pitch] | null => {
    const a = g.cfAt(t);
    const b = g.cpAt(t);
    return a !== null && b !== null ? [a.pitch, b.pitch] : null;
  };
  const mot = (v1: [Pitch, Pitch], v2: [Pitch, Pitch]) => {
    const [lo1, hi1] = g.lowerUpper(...v1);
    const [lo2, hi2] = g.lowerUpper(...v2);
    return { m: motion(lo1, hi1, lo2, hi2), lo1, hi1, lo2, hi2 };
  };
  const kind = (x: Perfect) => (x === "5" ? "fifths" : "octaves");
  for (let i = 0; i + 1 < n; i++) {
    const t2 = (i + 1) * p;
    const v2 = vert(t2);
    if (v2 === null) continue;
    const b = perf(g.vertical(...v2));
    const ms = g.moments(i).filter((t) => vert(t) !== null);
    for (const t of ms) {
      const v1 = vert(t) as [Pitch, Pitch];
      if (midi(v1[0]) === midi(v2[0])) continue; // the cantus stays: oblique
      const a = perf(g.vertical(...v1));
      if (a && a === b && midi(v1[1]) !== midi(v2[1])) {
        const { m } = mot(v1, v2);
        if (m === "parallel" || (m === "contrary" && t === ms[ms.length - 1])) {
          const j = t - i * p;
          // 4:1's second note (p.65 Ex.9); in a mixed line, the second sixteenth of a beat
          const second = inp.mixed ? j === p / 4 : p === 4 && j === 1;
          add(
            "TN2.PARALLEL",
            i + 2,
            `${kind(a)} from pulse ${j + 1}`,
            second ? "second-of-four" : "any",
          ); // p.48, p.62, p.65 Ex.9
        }
      }
    }
    if (ms.length === 0) continue;
    const v1 = vert(ms[ms.length - 1] as number) as [Pitch, Pitch];
    const { m, lo1, hi1, lo2, hi2 } = mot(v1, v2);
    if (b && m === "similar") {
      const ok = b === "8" && st(hi1, hi2) && !st(lo1, lo2);
      if (!ok)
        add("TN2.PERFECT.DIRECT", i + 2, `similar motion into a ${b === "5" ? "fifth" : "octave"}`);
    }
    const iv1 = g.vertical(...v1);
    const iv2 = g.vertical(...v2);
    if (iv1.simple === 5 && iv1.quality === "d" && iv2.simple === 5 && iv2.quality === "P")
      add("TN.PERFECT.DIM_TO_PERFECT", i + 2);
    // symmetrical parallels between weak parts of the beat (p.48 item 2b and n.3)
    const here = new Set(g.moments(i));
    const there = new Set(g.moments(i + 1));
    for (let j = 1; j < p; j++) {
      const ta = i * p + j;
      const tb = (i + 1) * p + j;
      if (tb >= g.span(i + 1)[1]) break;
      if (!here.has(ta) || !there.has(tb)) continue;
      const va = vert(ta);
      const vb = vert(tb);
      if (va === null || vb === null) continue;
      const a = perf(g.vertical(...va));
      const c = perf(g.vertical(...vb));
      if (a && a === c && midi(va[1]) !== midi(vb[1])) {
        const dissonant = [i, i + 1].some((x) => {
          const h = vert(x * p);
          return h !== null && classify(g.vertical(...h)) === "dissonant";
        });
        add(
          "TN2.PARALLEL.OFFBEAT",
          i + 2,
          `${kind(a)} on pulse ${j + 1}`,
          dissonant ? "dissonant-beat" : "consonant",
        );
      }
    }
  }
  // within a beat, where the cantus moves too: adjacent moments in parallel perfects (R.MOTION)
  for (let i = 0; i < n; i++) {
    const ms = g.moments(i).filter((t) => vert(t) !== null);
    for (let k = 0; k + 1 < ms.length; k++) {
      const v1 = vert(ms[k] as number) as [Pitch, Pitch];
      const v2 = vert(ms[k + 1] as number) as [Pitch, Pitch];
      if (midi(v1[0]) === midi(v2[0]) || midi(v1[1]) === midi(v2[1])) continue;
      const a = perf(g.vertical(...v1));
      const b = perf(g.vertical(...v2));
      const { m } = mot(v1, v2);
      if (a && a === b && (m === "parallel" || m === "contrary"))
        add("TN2.PARALLEL", i + 1, `${kind(a)} within the beat`, "any");
    }
  }

  // ---- the pulse (p.77; Workbook p.26 ex.8) -------------------------------------------------
  const starts = new Set([...inp.cf, ...line].map((nt) => nt.start));
  const gaps: number[][] = [];
  let run: number[] = [];
  for (let t = inp.opening; t < (n - 1) * p; t++) {
    if (starts.has(t) || inp.unfinished?.has(g.beatOf(t))) {
      if (run.length) gaps.push(run);
      run = [];
    } else run.push(t);
  }
  if (run.length) gaps.push(run);
  // "at fermatas within a chorale melody, the motion may either continue or pause" (Workbook
  // p.17): no gap on the beats a fermata note sounds
  const paused = new Set<number>();
  for (const b of inp.fermatas ?? []) {
    const nt = inp.cf.find((x) => x.start === b * p);
    if (nt) for (let t = nt.start; t < Math.max(nt.end, nt.start + 1); t++) paused.add(g.beatOf(t));
  }
  // a mixed line has no fixed pulse: TNF.STALL stands in (rulebook-tonal-mixed.md §4)
  if (!inp.mixed)
    for (const gp of gaps.filter((x) => !paused.has(g.beatOf(x[0] as number))))
      add(
        "TND.PULSE.GAP",
        g.beatOf(gp[0] as number) + 1,
        `${gp.length} pulse${gp.length > 1 ? "s" : ""} without a note`,
        gp.length > 1 ? "long" : "brief",
      );

  // ---- the harmony layer --------------------------------------------------------------------
  if (n === 0 || (inp.unfinished && inp.unfinished.size > 0) || line.length === 0)
    return { findings: harmonyCases(F, sev), reading: null };
  const cands: (RhythmBeatReading | null)[][] = [];
  for (let i = 0; i < n; i++) {
    let rs = rhythmReadings(key, g, i, chromatic);
    const pin = inp.pins[i];
    if (pin) {
      const keep = rs.filter((r) => matchesPin(r.reading, pin));
      if (keep.length) rs = keep;
      else add("TN.HARM.PIN", i + 1, `${pin} does not fit`);
    }
    cands.push(rs.length ? rs : [null]);
  }
  const ctx: Ctx = { inp, g, fragment: inp.fragment, sev };
  const path = bestPath(ctx, cands);
  for (let i = 0; i < n; i++)
    for (const f of beatRules(ctx, path, i)) {
      if (f.severity === "hidden") continue;
      F.push({
        rule: f.rule,
        severity: f.severity,
        beat: i + 1,
        detail: f.detail,
        ...(f.case ? { case: f.case } : {}),
      });
    }
  // a fermata ends a phrase: an interior one ends on a cadence (TN.CAD.INTERIOR, pp.28-29)
  const labelAt = (i: number) => {
    const r = path[i];
    return r ? label(r.reading) : "?";
  };
  for (const b of inp.fermatas ?? [])
    if (
      b < n - 1 &&
      cadenceKind(key, path[b - 1]?.reading ?? null, path[b]?.reading ?? null) === null
    )
      add("TN.CAD.INTERIOR", b + 1, `${labelAt(b - 1)}-${labelAt(b)} at the fermata`);
  if (inp.mixed) mixedSuspensions(g, path, add);
  if (inp.task) {
    const found = passageSuspensions(g, path);
    const need = inp.task.count ?? 0;
    if (!inp.fragment && need && found.length < need)
      add("SU.COUNT", 1, `${found.length} of ${need}`);
    for (const x of found) if (consonantFigure(x.figure)) add("SU.CONSONANT", x.beat, x.figure);
    return { findings: harmonyCases(F, sev), reading: path, suspensions: found };
  }
  return { findings: harmonyCases(F, sev), reading: path };
}

type Add = (rule: string, beat: number, detail?: string, kase?: string) => void;

/** The rhythm rules of a mixed line (rulebook-tonal-mixed.md §4; tnf_reference.py). */
function mixedRhythm(inp: RhythmInput, g: Grid, add: Add): void {
  const p = g.p;
  const n = g.n;
  const line = inp.cp;
  const attacks = (i: number) => {
    const [lo, hi] = g.span(i);
    return line.filter((nt) => lo <= nt.start && nt.start < hi).map((nt) => nt.start - lo);
  };
  /** Offsets in beat i where a note held from an earlier beat ends. */
  const heldEnds = (i: number) => {
    const [lo, hi] = g.span(i);
    return line
      .filter((nt) => nt.start < lo && lo < nt.end && nt.end < hi)
      .map((nt) => nt.end - lo);
  };
  // sixteenth, eighth, sixteenth: "generally" avoided (p.77)
  for (const nt of line) {
    const off = nt.start % p;
    if ((off === p / 4 || off === (3 * p) / 4) && nt.end - nt.start === p / 2 && nt.end % p !== 0)
      add("TNF.RHYTHM.OFFBEAT", g.beatOf(nt.start) + 1, pitchName(nt.pitch));
  }
  // two sixteenths and an eighth after longer notes: "stiff and square-cut" (p.77), unless the
  // eighth is tied into the next beat, which "is usually effective" (p.78)
  for (let i = 1; i < n - 1; i++) {
    const lo = i * p;
    const at = attacks(i);
    if (at.join() !== [0, p / 4, p / 2].join() || heldEnds(i).length) continue;
    const last = line.find((nt) => nt.start === lo + p / 2) as PulseNote;
    if (last.end > lo + p) continue;
    const before = line.find((nt) => nt.end === lo) ?? null;
    if (before !== null && before.end - before.start >= p / 2)
      add("TNF.RHYTHM.SQUARE", i + 1, pitchName(last.pitch));
  }
  // two beats in a row without a second note (p.77: a brief slackening only)
  let still = 0;
  for (let i = 0; i < n - 1; i++) {
    // a beat still to write is not a stop
    still = attacks(i).length <= 1 && !inp.unfinished?.has(i) ? still + 1 : 0;
    if (still === 2) add("TNF.STALL", i + 1, "two beats in a row without a second note");
  }
  // one figure throughout: 2:1, 3:1 or 4:1, not florid (p.75); judged once every beat is written
  if (inp.unfinished && inp.unfinished.size > 0) return;
  const shapes = new Set(
    Array.from({ length: n - 1 }, (_, i) => `${attacks(i).join(",")}/${heldEnds(i).join(",")}`),
  );
  if (n > 3 && shapes.size === 1) add("TNF.VARIETY", 1, `every beat is ${attacks(0).length}:1`);
}

/** The counterpoint's suspensions in a passage (twin of tsu_reference.passage_suspensions). */
function passageSuspensions(
  g: Grid,
  path: readonly (RhythmBeatReading | null)[],
): FoundSuspension[] {
  const found: FoundSuspension[] = [];
  for (let i = 1; i < g.n; i++) {
    const [lo, hi] = g.span(i);
    const r = path[i] ?? null;
    if (r === null) continue;
    const own = g.inside(g.cp, i);
    for (const nt of own) {
      if (!(nt.start < lo && lo < nt.end) || r.tones[own.indexOf(nt)] !== null) continue;
      const later = g.cp.slice(g.cp.indexOf(nt) + 1).filter((x) => x.start < hi);
      const res = resolutionOf(
        nt,
        later,
        (x) => own.includes(x) && r.tones[own.indexOf(x)] !== null,
      );
      if (res === null) continue;
      const nx = res.note;
      const a1 = g.cfAt(lo) as PulseNote;
      const a2 = g.cfAt(nx.start) as PulseNote;
      const [lo1, hi1] = g.lowerUpper(a1.pitch, nt.pitch);
      const [lo2, hi2] = g.lowerUpper(a2.pitch, nx.pitch);
      found.push({
        voice: "cp",
        beat: i + 1,
        figure: figure(lo1, hi1, lo2, hi2),
        up: dir(nt.pitch, nx.pitch) > 0,
        delayed: res.delayed,
        held: nt,
        resolution: nx,
      });
    }
  }
  return found;
}

/** The suspensions to avoid (pp.68-69 Ex.16-17), for a note held into a beat in a mixed line. */
function mixedSuspensions(g: Grid, path: readonly (RhythmBeatReading | null)[], add: Add): void {
  const p = g.p;
  const line = g.cp;
  for (let k = 0; k + 1 < line.length; k++) {
    const nt = line[k] as PulseNote;
    const i = Math.floor(nt.start / p) + 1;
    if (nt.start % p === 0 || nt.end <= i * p || i >= g.n) continue;
    const r = path[i] ?? null;
    if (r === null) continue;
    const own = g.inside(line, i);
    if (r.tones[own.indexOf(nt)] !== null) continue; // a chord tone held: no suspension
    const hiT = g.span(i)[1];
    const res = resolutionOf(
      nt,
      line.slice(k + 1).filter((x) => x.start < hiT),
      (x) => own.includes(x) && (r.tones[own.indexOf(x)] ?? null) !== null,
    );
    if (res === null || dir(nt.pitch, res.note.pitch) > 0) continue; // TND.TIE.UNUSABLE or a retardation: judged with the harmony
    const nx = res.note;
    const a1 = g.cfAt(i * p) as PulseNote;
    const a2 = g.cfAt(nx.start) as PulseNote;
    const s = g.vertical(a1.pitch, nt.pitch);
    const rv = g.vertical(a2.pitch, nx.pitch);
    if (rv.size === 1 && s.size === 2) add("TN4.SUSP.AVOIDED", i + 1, "2-1");
    else if (rv.simple === 4 && rv.quality === "P" && g.pos === "upper") continue;
    else if (rv.simple === 5 && rv.quality === "P" && s.simple === 4)
      add("TN4.SUSP.FOUR_FIVE", i + 1, "4-5");
    else if (rv.simple === 8 && s.simple === 2 && s.quality === "m" && s.size > 8)
      add("TN4.SUSP.MINOR_NINTH", i + 1, "minor 9-8");
  }
}

/** The lower and upper principal notes per beat, under the readings in `path`. */
function principalLines(
  g: Grid,
  path: readonly (RhythmBeatReading | null)[],
): { lower: Pitch[]; upper: Pitch[] } {
  const lower: Pitch[] = [];
  const upper: Pitch[] = [];
  path.forEach((r, i) => {
    const t = r !== null ? r.principal : g.span(i)[0];
    const a = g.cfAt(t) as PulseNote;
    let b = g.cpAt(t);
    if (b === null) b = g.cp.find((nt) => nt.end > t) ?? (g.cp[0] as PulseNote); // an opening rest
    const [lo, hi] = g.lowerUpper(a.pitch, b.pitch);
    lower.push(lo);
    upper.push(hi);
  });
  return { lower, upper };
}

/** Is note nt a chord tone where it starts (or an anticipation of the next beat, p.71)? */
function chordToneAt(
  path: readonly (RhythmBeatReading | null)[],
  g: Grid,
  nt: PulseNote,
  voice: "cf" | "cp",
): boolean | null {
  const i = g.beatOf(nt.start);
  const r = path[i] ?? null;
  if (r === null) return null;
  const notes = voice === "cp" ? g.cp : g.cf;
  const own = g.inside(notes, i);
  const tones = voice === "cp" ? r.tones : r.cfTones;
  const ct = tones[own.indexOf(nt)] !== null;
  if (ct || nt.start % g.p === 0) return ct;
  const j = g.beatOf(nt.end - 1);
  const r2 = path[j] ?? null;
  if (j > i && r2 !== null) {
    const own2 = g.inside(notes, j);
    const tones2 = voice === "cp" ? r2.tones : r2.cfTones;
    return tones2[own2.indexOf(nt)] !== null;
  }
  return false;
}

/** Harmony, non-harmonic-tone and tie findings of beat i, given the readings in `path`. */
function beatRules(
  ctx: Ctx,
  path: readonly (RhythmBeatReading | null)[],
  i: number,
): BeatFinding[] {
  const { inp, g, sev } = ctx;
  const { key, cfPosition } = inp;
  const chromatic = inp.chromatic ?? false;
  const n = g.n;
  const out: BeatFinding[] = [];
  const push = (rule: string, detail: string, kase?: string) => {
    const s = sev(rule, kase);
    if (s) out.push({ rule, severity: s, detail, ...(kase ? { case: kase } : {}) });
  };
  const at = (x: number) => (x >= 0 && x < n ? (path[x] ?? null) : null);
  const cur = at(i);
  const prev = at(i - 1);
  const nxt = i < n - 1 ? at(i + 1) : null;
  if (cur === null)
    push("TN2.BEAT.ESSENTIAL", "no chord holds the cantus note and a consonant counterpoint note");
  const { lower, upper } = principalLines(g, path);
  const hctx = {
    key,
    strength: inp.strength,
    cf: [],
    cpt: [],
    cfPosition,
    fragment: ctx.fragment,
    pins: [],
    chromatic,
  };
  for (const f of harmonyAt(
    hctx,
    lower,
    upper,
    sev,
    i,
    prev?.reading ?? null,
    cur?.reading ?? null,
    nxt?.reading ?? null,
  ))
    if (
      !RESOLVED_HERE.has(f.rule) ||
      (f.rule === "TN.VERT.DOUBLED_LT" && !f.detail.includes("leading tone of"))
    )
      out.push(f);
  if (cur === null) return out;
  const [loT, hiT] = g.span(i);
  const cps = g.inside(g.cp, i);
  const cfs = g.inside(g.cf, i);
  // the leading tone is never doubled (p.24, p.37), wherever in the beat
  cps.forEach((nt, k) => {
    const r = cur.tones[k] ?? null;
    if (r === null) return;
    const a = g.cfAt(Math.max(nt.start, loT));
    if (isLeadingTone(key, nt.pitch) && a !== null && isLeadingTone(key, a.pitch))
      push("TN.VERT.DOUBLED_LT", pitchName(nt.pitch));
    else if (
      cur.reading.chord.target !== undefined &&
      r === leadingRole(cur.reading.chord) &&
      a !== null &&
      roleOf(cur.reading.chord, key, a.pitch) === leadingRole(cur.reading.chord)
    )
      push("TN.VERT.DOUBLED_LT", `leading tone of ${label(cur.reading)}`);
  });
  // non-harmonic tones struck in this beat, in either voice
  for (const voice of ["cp", "cf"] as const) {
    const notes = voice === "cp" ? g.cp : g.cf;
    const mine: number[] = [];
    notes.forEach((nt, k) => {
      if (loT <= nt.start && nt.start < hiT) mine.push(k);
    });
    if (mine.length === 0) continue;
    const loK = Math.max(0, (mine[0] as number) - 6);
    const hiK = Math.min(notes.length, (mine[mine.length - 1] as number) + 7);
    const seq: [Pitch, boolean][] = [];
    for (let k = loK; k < hiK; k++) {
      const nt = notes[k] as PulseNote;
      seq.push([nt.pitch, chordToneAt(path, g, nt, voice) === true]);
    }
    for (const k of mine) {
      const x = k - loK;
      const [pch, ct] = seq[x] as [Pitch, boolean];
      if (ct) continue;
      if (voice === "cf" && (notes[k] as PulseNote).start === loT) continue; // the reading holds it
      const kindOf = nhtKind(seq, x, chromatic);
      if (kindOf === null) {
        if (voice === "cp")
          push(
            "TN2.NHT.UNRESOLVED",
            `${pitchName(pch)} is not a chord tone and does not resolve by step`,
          );
        else out.push({ rule: "TNR.CF.UNEXPLAINED", severity: "hidden", detail: pitchName(pch) });
      } else if (voice === "cp" && chromatic && !inKey(key, pch) && x + 1 < seq.length) {
        const q = (seq[x + 1] as [Pitch, boolean])[0];
        const iv = interval(pch, q);
        if (!(iv.size === 2 && iv.quality === "m"))
          push(
            "TN.CHROM.SPELLING",
            `${pitchName(pch)} moves to ${pitchName(q)}: spell it as the note it leads to`,
          );
      }
    }
  }
  // a counterpoint note held into the beat: a chord tone, or a suspension (pp.67-68, p.73)
  g.cp.forEach((nt, k) => {
    if (!(nt.start < loT && loT < nt.end)) return;
    if ((cur.tones[cps.indexOf(nt)] ?? null) !== null) return;
    const res = resolutionOf(
      nt,
      g.cp.slice(k + 1).filter((x) => x.start < hiT),
      (x) => (cur.tones[cps.indexOf(x)] ?? null) !== null,
    );
    if (res === null)
      push("TND.TIE.UNUSABLE", pitchName(nt.pitch)); // p.73 Ex.25a
    else if (dir(nt.pitch, res.note.pitch) > 0) {
      const nx = res.note;
      const lt = isLeadingTone(key, nt.pitch) && isTonic(key, nx.pitch);
      if (cfPosition === "upper")
        push("TN4.RETARDATION", pitchName(nt.pitch), "bass"); // Ex.25c
      else if (!lt) push("TN4.RETARDATION", pitchName(nt.pitch), "upper"); // p.67
    }
  });
  // two non-harmonic tones against each other (rulebook-tonal-divided.md TND.NHT.CLASH)
  for (const t of g.moments(i)) {
    const a = g.cfAt(t);
    const b = g.cpAt(t);
    if (a === null || b === null || (a.start !== t && b.start !== t)) continue;
    const ra = cur.cfTones[cfs.indexOf(a)] ?? null;
    const rb = cur.tones[cps.indexOf(b)] ?? null;
    if (ra === null && rb === null && classify(g.vertical(a.pitch, b.pitch)) === "dissonant")
      push("TND.NHT.CLASH", `${pitchName(a.pitch)}-${pitchName(b.pitch)}`);
  }
  // the leading tone and the seventh: the last active tone of the beat resolves (pp.13-14, p.21)
  if (nxt !== null) {
    const tonic = TONIC[key.mode];
    const moves: ["cf" | "cp", Pitch, Pitch, Role | null][] = [];
    const aLast = g.cfAt(hiT - 1);
    const aNext = g.cfAt(hiT);
    if (aLast && aNext)
      moves.push(["cf", aLast.pitch, aNext.pitch, cur.cfTones[cfs.indexOf(aLast)] ?? null]);
    const bLast = g.cpAt(hiT - 1);
    if (bLast) {
      const k = g.cp.indexOf(bLast);
      const bNext = g.cp[k + 1];
      if (bNext)
        moves.push(["cp", bLast.pitch, bNext.pitch, cur.tones[cps.indexOf(bLast)] ?? null]);
    }
    for (const [, pch, q, role] of moves) {
      if (role === null) continue;
      const rise = midi(q) - midi(pch);
      if (
        DOMINANTS.has(cur.reading.chord.name) &&
        [tonic, "vi", "VI"].includes(nxt.reading.chord.name) &&
        isLeadingTone(key, pch) &&
        !(isTonic(key, q) && rise > 0 && rise <= 2)
      )
        push("TN.LT.RESOLUTION", `${pitchName(pch)} to ${pitchName(q)}`);
      if (cur.reading.chord.seventh && role === "7") {
        const iv = melodic(pch, q);
        if (!(iv.direction < 0 && iv.size === 2))
          push("TN.SEVENTH.RESOLUTION", `${pitchName(pch)} to ${pitchName(q)}`);
      }
    }
    if (cur.reading.chord.target !== undefined) {
      const mv = moves
        .filter(([v, , , r]) => v === "cf" || r !== null)
        .map(([, a, b]): [Pitch, Pitch] => [a, b]);
      for (const f of appliedRules(key, cur.reading, nxt.reading, mv))
        if (f.rule === "TN.CHROM.RESOLUTION") push(f.rule, f.detail);
    }
  }
  // too many beats of chord tones alone (p.46; p.64)
  const plain = (x: number) => {
    const r = path[x] ?? null;
    return r !== null && r.tones.every((t) => t !== null) && r.tones.length > 1;
  };
  if (i >= 2 && plain(i - 2) && plain(i - 1) && plain(i) && !(i >= 3 && plain(i - 3)))
    push("TN2.LINE.ARPEGGIO", "three beats of chord tones alone");
  return out;
}

/** Viterbi over pairs of beat readings, as tools/tnr_reference.py best_path does. */
function bestPath(
  ctx: Ctx,
  cands: readonly (readonly (RhythmBeatReading | null)[])[],
): (RhythmBeatReading | null)[] {
  const n = cands.length;
  const score = (window: Map<number, RhythmBeatReading | null>, i: number) => {
    const path: (RhythmBeatReading | null)[] = Array.from({ length: n }, () => null);
    for (const [x, r] of window) path[x] = r;
    return beatRules(ctx, path, i).reduce((s, f) => s + WEIGHT[f.severity], 0);
  };
  type State = {
    a: RhythmBeatReading | null;
    b: RhythmBeatReading | null;
    cost: number;
    path: (RhythmBeatReading | null)[];
  };
  let states = new Map<string, State>();
  (cands[0] ?? []).forEach((c, k) => {
    const key = `x,${k}`;
    if (!states.has(key))
      states.set(key, {
        a: null,
        b: c,
        cost: c ? c.reading.pref + transPref(null, c.reading) : 0,
        path: [c],
      });
  });
  for (let i = 1; i <= n; i++) {
    const next = new Map<string, State>();
    const bIndex = new Map<RhythmBeatReading | null, number>();
    (cands[i - 1] ?? []).forEach((c, k) => bIndex.set(c, k));
    for (const s of states.values()) {
      const row: readonly (RhythmBeatReading | null)[] = i < n ? (cands[i] ?? []) : [null];
      row.forEach((c, k) => {
        const window = new Map<number, RhythmBeatReading | null>();
        if (i - 3 >= 0) window.set(i - 3, s.path[i - 3] ?? null);
        window.set(i - 1, s.b);
        if (i - 2 >= 0) window.set(i - 2, s.a);
        if (i < n) window.set(i, c);
        let total = s.cost + score(window, i - 1);
        if (c !== null) total += c.reading.pref + transPref(s.b?.reading ?? null, c.reading);
        const key = `${bIndex.get(s.b) ?? "x"},${i < n ? k : "end"}`;
        const old = next.get(key);
        if (!old || total < old.cost - 1e-9)
          next.set(key, { a: s.b, b: c, cost: total, path: i < n ? [...s.path, c] : s.path });
      });
    }
    states = next;
  }
  let best: State | null = null;
  for (const s of states.values()) if (!best || s.cost < best.cost) best = s;
  return best ? best.path : [];
}

/** The numerals of a rhythm reading ("?" where a beat has no chord). */
export const rhythmNumerals = (reading: readonly (RhythmBeatReading | null)[]): string[] =>
  reading.map((r) => (r ? label(r.reading) : "?"));

/** Strength per beat (R.METRE): `tn_reference.beat_strength` counted in beats. */
export function rhythmStrengths(beatsPerBar: number, n: number, firstBarBeats: number): Strength[] {
  const offset = firstBarBeats < beatsPerBar ? beatsPerBar - firstBarBeats : 0;
  return Array.from({ length: n }, (_, i) => {
    const pos = (i + offset) % beatsPerBar;
    return pos === 0 ? "S" : beatsPerBar === 4 && pos === 2 ? "s" : "w";
  });
}

/** Kennan's beat in a metre: the denominator, or the dotted value in compound metre. */
export function beatsPerBar(metre: string): number {
  if (metre === "C") return 4;
  if (metre === "¢" || metre === "C|") return 2;
  const [num, den] = metre.split("/").map(Number) as [number, number];
  if ([6, 9, 12].includes(num) && [4, 8, 16].includes(den)) return num / 3;
  return num;
}

/**
 * A voice written one token a pulse ("C4" strikes, "-" holds, "r" an opening rest), bars "|":
 * its notes, the pulse of its first note, its pulse count and the beats of its first bar
 * (tnr_reference.parse_voice).
 */
export function parseRhythmVoice(
  s: string,
  p: number,
  parse: (t: string) => Pitch,
  rests = false,
): { notes: PulseNote[]; opening: number; total: number; firstBarBeats: number } {
  const bars = s.split("|").map((b) => b.trim().split(/\s+/).filter(Boolean));
  const toks = bars.flat();
  const notes: PulseNote[] = [];
  let opening = 0;
  toks.forEach((tok, t) => {
    if (tok === "r") {
      if (!rests || notes.length > 0 || t >= p)
        throw new RangeError(
          "a rest only in the counterpoint, at the opening, within the first beat",
        );
      opening = t + 1;
      return;
    }
    if (tok === "-") {
      const last = notes[notes.length - 1];
      if (!last) throw new RangeError("a held pulse with nothing to hold");
      notes[notes.length - 1] = { ...last, end: t + 1 };
      return;
    }
    notes.push({ pitch: parse(tok), start: t, end: t + 1 });
  });
  const first = bars.length > 1 ? (bars[0] as string[]).length : toks.length;
  return { notes, opening, total: toks.length, firstBarBeats: Math.ceil(first / p) };
}

/** A fixture of fixtures/tonal-rhythm.json (or a tn2 fixture on the pulse grid). */
export interface RhythmCase {
  key: Key;
  metre: string;
  ratio: number;
  cfPosition: "lower" | "upper";
  cf: string;
  cpt: string;
  fragment?: boolean;
  pins?: readonly (string | null)[];
  chromatic?: boolean;
}

/** The engine's input for a written case. */
export function rhythmInputOf(c: RhythmCase, parse: (t: string) => Pitch): RhythmInput {
  const cf = parseRhythmVoice(c.cf, c.ratio, parse);
  const cp = parseRhythmVoice(c.cpt, c.ratio, parse, true);
  if (cf.total !== cp.total)
    throw new RangeError(`the counterpoint has ${cp.total} pulses, the cantus ${cf.total}`);
  const n = Math.floor((cf.total - 1) / c.ratio) + 1;
  return {
    key: c.key,
    strength: rhythmStrengths(beatsPerBar(c.metre), n, cf.firstBarBeats),
    pulse: c.ratio,
    total: cf.total,
    cf: cf.notes,
    cp: cp.notes,
    opening: cp.opening,
    cfPosition: c.cfPosition,
    fragment: c.fragment ?? false,
    pins: c.pins ?? Array.from({ length: n }, () => null),
    chromatic: c.chromatic ?? false,
  };
}

/**
 * One beat of a voice in beat notation (rulebook-tonal-mixed.md §2, tnf_reference.beat_tokens)
 * as MIXED_PULSE grid tokens: notes joined by "+", sharing the beat equally unless weighted
 * ("C4:2+D4+E4"); "-" holds the note before, "r" an opening rest. The last beat is the final.
 */
export function mixedBeatTokens(beat: string, last = false): string[] {
  const parts = beat.split("+");
  if (last) {
    const only = parts[0] ?? "";
    if (parts.length !== 1 || only === "-" || only === "r" || only.includes(":"))
      throw new RangeError(`the last beat holds one note, the final: ${beat}`);
    return [only];
  }
  const names = parts.map((x) => x.split(":")[0] as string);
  const weights = parts.map((x) => (x.includes(":") ? Number(x.split(":")[1]) : 1));
  const total = weights.reduce((a, b) => a + b, 0);
  if (![1, 2, 3, 4].includes(total) || weights.some((w) => !(w >= 1)))
    throw new RangeError(`a beat divides in halves, thirds or quarters: ${beat}`);
  const unit = MIXED_PULSE / total;
  const out: string[] = [];
  names.forEach((name, k) => {
    out.push(name);
    for (let j = 1; j < (weights[k] as number) * unit; j++) out.push(name === "r" ? "r" : "-");
  });
  return out;
}

/** A voice in beat notation as pulse tokens on the MIXED_PULSE grid, bar lines kept. */
export function mixedVoice(s: string): string {
  const bars = s.split("|").map((b) => b.trim().split(/\s+/).filter(Boolean));
  const count = bars.flat().length;
  let k = 0;
  return bars
    .map((b) => b.flatMap((x) => mixedBeatTokens(x, k++ === count - 1)).join(" "))
    .join(" | ");
}

/** A fixture of fixtures/tonal-mixed.json. */
export interface MixedCase {
  key: Key;
  metre: string;
  cfPosition: "lower" | "upper";
  cf: string;
  cpt: string;
  fragment?: boolean;
  pins?: readonly (string | null)[];
}

/** The engine's input for a mixed case written in beat notation. */
export const mixedInputOf = (c: MixedCase, parse: (t: string) => Pitch): RhythmInput => ({
  ...rhythmInputOf(
    { ...c, ratio: MIXED_PULSE, cf: mixedVoice(c.cf), cpt: mixedVoice(c.cpt) },
    parse,
  ),
  mixed: true,
});

/** The rules this engine adds to 2:1's (FLORID_RULES), with their cases. */
export const RHYTHM_RULES: Readonly<Record<string, readonly string[] | null>> = {
  "TNF.RHYTHM.OFFBEAT": null,
  "TNF.RHYTHM.SQUARE": null,
  "TNF.STALL": null,
  "TNF.VARIETY": null,
  "TN4.SUSP.AVOIDED": null,
  "TN4.SUSP.FOUR_FIVE": null,
  "TN4.SUSP.MINOR_NINTH": null,
  "TND.TIE.UNUSABLE": null,
  "TND.NHT.CLASH": null,
  "TND.PULSE.GAP": ["brief", "long"],
  "TND.RHYTHM.SNAP": null,
  "TND.TIE.LONGER": null,
  "TN4.RETARDATION": ["bass", "upper"],
};

/** The rules of docs/rulebook-tonal-mixed.md §4 that are new: all suggestions. */
export const MIXED_SEVERITIES: Readonly<Record<string, Severity>> = {
  "TNF.RHYTHM.OFFBEAT": "suggestion",
  "TNF.RHYTHM.SQUARE": "suggestion",
  "TNF.STALL": "suggestion",
  "TNF.VARIETY": "suggestion",
};

/** The severities of docs/rulebook-tonal-rhythm.md (and tools/tnr_reference.py). */
export const rhythmDefaults: SeverityOf = (rule, kase) => {
  if (rule in RHYTHM_RULES) {
    const d = DIVIDED_SEVERITIES[rule] ?? SYNC_SEVERITIES[rule] ?? MIXED_SEVERITIES[rule];
    if (d === undefined) return null;
    if (typeof d === "string") return d;
    return kase !== undefined ? (d[kase] ?? null) : null;
  }
  return floridDefaults(rule, kase);
};
