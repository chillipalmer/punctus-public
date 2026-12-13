/**
 * Kennan's single melodic line (docs/rulebook-tonal-melody.md; Kennan ch.2). Mirrors
 * tools/tml_reference.py exactly, ties included, because the differential test compares the two.
 *
 * A melody lies on a grid of `grid` pulses a beat. Each note has an onset and a length in pulses
 * from the start of the melody (an anacrusis counted from 0); the last note is the final. The
 * line rules Kennan states for every line (pp.11-15) judge the melody on its own, with its rhythm
 * deciding the severity of the step-then-leap rule (p.15, Ex.22-23); the frame of the whole
 * melody (opening, ending, range, climax: pp.5-11), its active tones (pp.11-12), its rhythm
 * (pp.16-18) and the most charitable implied harmony, one chord a beat (p.14 item 2), are new.
 */
import { melodic } from "../../music/intervals";
import { dia, midi, parsePitch, pitchName, type Pitch } from "../../music/pitch";
import type { Severity } from "../types";
import { roleOf, triad, type Chord } from "./harmony";
import { FLORID_VOCAB, nhtKind } from "./florid";
import { degreeOf, inKey, isLeadingTone, isTonic, type Key } from "./key";
import { leapCase, type SeverityOf } from "./rules";
import { beatsPerBar } from "./rhythm";
import { findSequences, SEQ_PARAMS, toneOf } from "./sequence";

/** The parameters of rulebook-tonal-melody.md §8 (TML.ACTIVE.TENDENCY's level is a severity). */
export interface MelodyParams {
  /** "Within the range of a 12th" (p.11). */
  rangeWarnSemis: number;
  /** "Large leaps (say of a 6th or more)" (p.15). */
  largeLeapSemis: number;
  /** TML.OPEN.DEGREE applies to subjects and motives (p.10). */
  subject: boolean;
  /** TML.RHYTHM.VALUES: different note values, and longest to shortest (p.17) [I]. */
  maxValues: number;
  maxValueRatio: number;
}

export const MELODY_PARAMS: MelodyParams = {
  rangeWarnSemis: 19,
  largeLeapSemis: 8,
  subject: false,
  maxValues: 4,
  maxValueRatio: 8,
};

export interface MelodyNote {
  readonly pitch: Pitch;
  /** Pulse from the start of the melody (the anacrusis counted from 0). */
  readonly onset: number;
  /** Pulses. */
  readonly dur: number;
  /** 0-based number of the struck note. */
  readonly index: number;
}

export interface MelodyInput {
  key: Key;
  /** Beats a bar (Kennan's beat: the dotted value in compound metre). */
  beats: number;
  /** Pulses a beat. */
  grid: number;
  /** Pulses in the first bar: fewer than a bar is an anacrusis. */
  firstBar: number;
  /** Pulses in the whole melody, the final held to the end of its bar. */
  total: number;
  notes: readonly MelodyNote[];
  /** A chord name per beat, or null (name-the-harmonies). */
  pins?: readonly (string | null)[];
  params?: Partial<MelodyParams>;
}

export interface MelodyFinding {
  rule: string;
  severity: Severity;
  /** 1-based number of the struck note. */
  note: number;
  detail: string;
  case?: string;
}

export interface MelodyResult {
  findings: MelodyFinding[];
  /** The implied harmony, a chord name a beat ("V7" for the seventh chord). */
  harmony: string[];
}

type Default = Severity | Readonly<Record<string, Severity>>;

/** The severities of docs/rulebook-tonal-melody.md (and tools/tml_reference.py). */
export const MELODY_SEVERITIES: Readonly<Record<string, Default>> = {
  "TN.KEY.CHROMATIC": "error",
  "TN.MEL.INTERVAL": { forbidden: "error", awkward: "warning" },
  "TN.MINOR.SIX_SEVEN": "warning",
  "TML.ACTIVE.LT": "warning",
  "TML.ACTIVE.TENDENCY": "suggestion",
  "TN2.MEL.STEP_LEAP": {
    "into-beat": "warning",
    "within-beat": "suggestion",
    "over-bar": "suggestion",
  },
  "TN2.MEL.LEAPS": "warning",
  "TN2.MEL.LEAP_TURN": "suggestion",
  "TML.RANGE": "warning",
  "TML.CONTOUR": "info",
  "TML.CLIMAX.REPEATED": "suggestion",
  "TML.OPEN.TONIC": "warning",
  "TML.OPEN.DEGREE": "suggestion",
  "TML.END.TONIC": "warning",
  "TML.END.STRONG": "warning",
  "TML.RHYTHM.HALT": "suggestion",
  "TML.RHYTHM.WEAK_LONG": "suggestion",
  "TML.RHYTHM.VALUES": "suggestion",
  "TML.CORROBORATION": "suggestion",
  "TML.NHT.UNRESOLVED": "warning",
  "TSQ.LIMIT": "suggestion",
};

/** The default severities as a SeverityOf. */
export const melodyDefaults: SeverityOf = (rule, kase) => {
  const d = MELODY_SEVERITIES[rule];
  if (d === undefined) return null;
  if (typeof d === "string") return d;
  return kase !== undefined ? (d[kase] ?? null) : null;
};

/** The rules of the melody checker, with their cases (for the registry). */
export const MELODY_RULES: Readonly<Record<string, readonly string[] | null>> = Object.fromEntries(
  Object.entries(MELODY_SEVERITIES).map(([k, v]) => [
    k,
    typeof v === "string" ? null : Object.keys(v),
  ]),
);

// ---------------------------------------------------------------------------------------------
// ML.SHAPE  the fixture format: a pitch strikes a note, "-" holds it, "|" separates bars
// ---------------------------------------------------------------------------------------------
const compound = (metre: string): boolean => {
  if (metre === "C" || metre === "¢" || metre === "C|") return false;
  const [num, den] = metre.split("/").map(Number) as [number, number];
  return [6, 9, 12].includes(num) && [4, 8, 16].includes(den);
};

/** Two pulses a beat in simple metre, three in compound. */
export const defaultGrid = (metre: string): number => (compound(metre) ? 3 : 2);

/** Reads a melody in the fixture format (fixtures/tonal-melody.json). */
export function parseMelody(
  s: string,
  metre: string,
  grid = defaultGrid(metre),
): Omit<MelodyInput, "key"> {
  const beats = beatsPerBar(metre);
  const perBar = beats * grid;
  const bars = s.split("|").map((b) => b.split(/\s+/).filter(Boolean));
  if (bars.length === 0 || (bars[0] as string[]).length === 0) throw new RangeError("empty melody");
  bars.forEach((b, k) => {
    if (b.length > perBar || (k > 0 && k < bars.length - 1 && b.length !== perBar))
      throw new RangeError(`bar ${k + 1} has ${b.length} pulses, expected ${perBar}`);
  });
  const first = (bars[0] as string[]).length;
  const lastLen = (bars[bars.length - 1] as string[]).length;
  if (bars.length > 1 && lastLen !== perBar && lastLen + first !== perBar)
    throw new RangeError("the last bar must be full, or complete the anacrusis");
  const toks = bars.flat();
  if (toks[0] === "-" || toks[0] === "r") throw new RangeError("the melody starts with a note");
  const notes: MelodyNote[] = [];
  toks.forEach((tok, t) => {
    if (tok === "-") {
      const n = notes[notes.length - 1] as MelodyNote;
      notes[notes.length - 1] = { ...n, dur: n.dur + 1 };
    } else if (tok === "r") throw new RangeError("no rests in a melody");
    else notes.push({ pitch: parsePitch(tok), onset: t, dur: 1, index: notes.length });
  });
  return { beats, grid, firstBar: first, total: toks.length, notes };
}

// ---------------------------------------------------------------------------------------------
// The metric grid
// ---------------------------------------------------------------------------------------------
type Str = "S" | "s" | "w" | "o";
const strong = (x: Str) => x === "S" || x === "s";

class Grid {
  readonly perBar: number;
  readonly offset: number;
  constructor(
    readonly beats: number,
    readonly grid: number,
    firstBar: number,
  ) {
    this.perBar = beats * grid;
    this.offset = firstBar < this.perBar ? this.perBar - firstBar : 0;
  }
  firstDownbeat(): number {
    return this.offset === 0 ? 0 : this.perBar - this.offset;
  }
  beat(pulse: number): number {
    return Math.floor(pulse / this.grid);
  }
  /** "S" downbeat, "s" beat 3 of four, "w" weak beat, "o" off the beat. */
  strength(pulse: number): Str {
    const p = pulse + this.offset;
    if (p % this.grid) return "o";
    const pos = Math.floor((p % this.perBar) / this.grid);
    return pos === 0 ? "S" : this.beats === 4 && pos === 2 ? "s" : "w";
  }
}

// ---------------------------------------------------------------------------------------------
// Scale degrees and steps
// ---------------------------------------------------------------------------------------------
const deg = (key: Key, p: Pitch) => degreeOf(key, p);

function tonicTriad(key: Key, p: Pitch): boolean {
  const [d, diff] = deg(key, p);
  return (d === 0 || d === 2 || d === 4) && diff === 0;
}

/** A note of the dominant seventh: 5, 7, 2, 4; in minor also the lowered sixth (p.13 Ex.18). */
function v7Member(key: Key, p: Pitch): boolean {
  const [d, diff] = deg(key, p);
  if (d === 6) return isLeadingTone(key, p);
  if (d === 5 && key.mode === "minor") return diff === 0;
  return (d === 4 || d === 1 || d === 3) && diff === 0;
}

/** A note of vii°7 in minor: raised 7, 2, 4, lowered 6 (p.13 Ex.18). */
function dim7Member(key: Key, p: Pitch): boolean {
  if (key.mode !== "minor") return false;
  const [d, diff] = deg(key, p);
  return (d === 6 && diff === 1) || ((d === 1 || d === 3 || d === 5) && diff === 0);
}

const second = (a: Pitch, b: Pitch): boolean =>
  midi(a) !== midi(b) && Math.abs(dia(a) - dia(b)) === 1;
/** A step of the line: a minor or major second (the augmented 2nd sounds as a leap) [I]. */
const step = (a: Pitch, b: Pitch): boolean => second(a, b) && Math.abs(midi(b) - midi(a)) <= 2;
const leap = (a: Pitch, b: Pitch): boolean => midi(a) !== midi(b) && !step(a, b);
const dir = (a: Pitch, b: Pitch): number => Math.sign(midi(b) - midi(a));

/** The chords consecutive leaps may outline: the florid vocabulary and, in minor, vii°7. */
const MELODY_VOCAB: Readonly<Record<Key["mode"], readonly Chord[]>> = {
  major: FLORID_VOCAB.major,
  minor: [...FLORID_VOCAB.minor, triad("vii°", 6, [1, 0, 0], 2.0, 0)],
};

const oneChord = (key: Key, ps: readonly Pitch[]): boolean =>
  MELODY_VOCAB[key.mode].some((ch) => ps.every((x) => roleOf(ch, key, x) !== null));

function nextDifferent(ps: readonly Pitch[], k: number): number {
  let j = k + 1;
  while (j < ps.length && midi(ps[j] as Pitch) === midi(ps[k] as Pitch)) j++;
  return j;
}

function prevDifferent(ps: readonly Pitch[], k: number): number {
  let i = k - 1;
  while (i >= 0 && midi(ps[i] as Pitch) === midi(ps[k] as Pitch)) i--;
  return i;
}

const nm = pitchName;

// ---------------------------------------------------------------------------------------------
// The analysis
// ---------------------------------------------------------------------------------------------
export function analyseMelody(inp: MelodyInput, sev: SeverityOf = melodyDefaults): MelodyResult {
  const { key, notes } = inp;
  const params = { ...MELODY_PARAMS, ...inp.params };
  const G = new Grid(inp.beats, inp.grid, inp.firstBar);
  const n = notes.length;
  const F: MelodyFinding[] = [];
  const add = (rule: string, k: number, detail = "", kase?: string) => {
    const s = sev(rule, kase);
    if (s) F.push({ rule, severity: s, note: k + 1, detail, ...(kase ? { case: kase } : {}) });
  };
  const ps = notes.map((x) => x.pitch);
  const P = (k: number) => ps[k] as Pitch;
  if (n === 0) return { findings: [], harmony: [] };

  // ---- the key and the intervals (ML.LINE) ---------------------------------------------------
  for (const x of notes) if (!inKey(key, x.pitch)) add("TN.KEY.CHROMATIC", x.index, nm(x.pitch));
  for (let k = 0; k < n - 1; k++) {
    const p = P(k);
    const q = P(k + 1);
    if (midi(p) === midi(q)) continue; // a repeated note is allowed in a melody (p.16 Ex.27)
    const iv = melodic(p, q);
    const d = dir(p, q);
    let kase = leapCase(p, q);
    if (kase && iv.simple === 2 && iv.quality === "A" && aug2InDim7(key, ps, k)) kase = null; // p.13 Ex.18
    if (kase)
      add("TN.MEL.INTERVAL", k + 1, `${iv.quality}${iv.size} ${d > 0 ? "up" : "down"}`, kase);
    if (key.mode === "minor") {
      const [dg, diff] = deg(key, p);
      const i0 = prevDifferent(ps, k);
      const o = i0 >= 0 ? P(i0) : null;
      if (!step(p, q)) continue; // p.13 speaks of scale passages
      // Ex.17: the raised forms falling into V (7♯-6♯-5), the lowered rising from iv (6-7-8)
      if (dg === 5 && diff === 1 && d < 0 && !(o !== null && isLeadingTone(key, o) && step(o, p)))
        add("TN.MINOR.SIX_SEVEN", k, `raised 6th ${nm(p)} falls`);
      if (dg === 6 && diff === 0 && d > 0) {
        const od = o !== null ? deg(key, o) : null;
        const ok = o !== null && od?.[0] === 5 && od[1] === 0 && step(o, p) && step(p, q);
        if (!ok) add("TN.MINOR.SIX_SEVEN", k, `lowered 7th ${nm(p)} rises`);
      }
    }
  }

  // ---- active tones (ML.ACTIVE, pp.11-12) -----------------------------------------------------
  for (let k = 0; k < n; k++) {
    if (isLeadingTone(key, P(k))) {
      const why = leadingToneUnresolved(key, ps, k);
      if (why) add("TML.ACTIVE.LT", k, why);
    }
    const why = tendencyReversed(key, ps, k);
    if (why) add("TML.ACTIVE.TENDENCY", k, why);
  }

  // ---- leaps (ML.LEAP, pp.14-15) --------------------------------------------------------------
  for (let k = 0; k < n - 2; k++) {
    const a = P(k);
    const b = P(k + 1);
    const c = P(k + 2);
    if (step(a, b) && leap(b, c) && dir(a, b) === dir(b, c)) {
      const kase = stepLeapCase(G, notes[k + 1] as MelodyNote, notes[k + 2] as MelodyNote);
      if (kase) add("TN2.MEL.STEP_LEAP", k + 2, `${nm(a)} ${nm(b)} ${nm(c)}`, kase);
    }
    if (leap(a, b) && leap(b, c) && dir(a, b) === dir(b, c)) {
      const large = params.largeLeapSemis;
      if (Math.abs(midi(b) - midi(a)) >= large && Math.abs(midi(c) - midi(b)) >= large)
        add("TN2.MEL.LEAPS", k + 2, "two large leaps one way", "large");
      else if (!oneChord(key, [a, b, c])) {
        const d4 = k + 3 < n ? P(k + 3) : null;
        const resolved =
          d4 !== null && step(c, d4) && dir(c, d4) !== dir(b, c) && oneChord(key, [a, b, d4]);
        if (!resolved)
          add("TN2.MEL.LEAPS", k + 2, `${nm(a)} ${nm(b)} ${nm(c)} outline no chord`, "no-chord");
      }
    }
    if (
      Math.abs(midi(b) - midi(a)) >= params.largeLeapSemis &&
      midi(a) !== midi(b) &&
      dir(b, c) === dir(a, b)
    )
      add("TN2.MEL.LEAP_TURN", k + 2, `${nm(a)} ${nm(b)} ${nm(c)}`);
  }

  // ---- the whole line: range, climax, contour (ML.FRAME, pp.5-11) -----------------------------
  const m = ps.map(midi);
  const hi = Math.max(...m);
  const lo = Math.min(...m);
  if (hi - lo > params.rangeWarnSemis) {
    let k = 0;
    m.forEach((x, i) => {
      if (x === hi || x === lo) k = i;
    });
    add("TML.RANGE", k, `${hi - lo} semitones`);
  }
  const [kind, at] = contour(ps);
  add("TML.CONTOUR", at, kind);
  const arrivals: number[] = [];
  for (let k = 0; k < n; k++) if (m[k] === hi && (k === 0 || m[k - 1] !== hi)) arrivals.push(k);
  if (arrivals.length > 1 && !kind.startsWith("pivotal"))
    add(
      "TML.CLIMAX.REPEATED",
      arrivals[1] as number,
      `${nm(P(arrivals[0] as number))} reached ${arrivals.length} times`,
    );

  // ---- opening and ending (ML.OPEN, ML.END, p.10) --------------------------------------------
  const t0 = G.firstDownbeat();
  const down = notes.find((x) => x.onset <= t0 && t0 < x.onset + x.dur);
  if (down && !tonicTriad(key, down.pitch) && !tonicTriad(key, P(0)))
    add("TML.OPEN.TONIC", down.index, `${nm(down.pitch)} on the first downbeat`);
  if (params.subject) {
    const [d0, diff0] = deg(key, P(0));
    const ok =
      ((d0 === 0 || d0 === 4) && diff0 === 0) ||
      ((notes[0] as MelodyNote).onset < G.firstDownbeat() &&
        (isLeadingTone(key, P(0)) || (d0 === 1 && diff0 === 0)));
    if (!ok) add("TML.OPEN.DEGREE", 0, nm(P(0)));
  }
  const last = notes[n - 1] as MelodyNote;
  if (!tonicTriad(key, last.pitch)) add("TML.END.TONIC", last.index, nm(last.pitch));
  if (!strong(G.strength(last.onset))) add("TML.END.STRONG", last.index, G.strength(last.onset));

  // ---- rhythm (ML.RHYTHM, pp.16-18) ----------------------------------------------------------
  const byBeat = new Map<number, MelodyNote[]>();
  for (const x of notes) {
    const b = G.beat(x.onset);
    byBeat.set(b, [...(byBeat.get(b) ?? []), x]);
  }
  for (const b of [...byBeat.keys()].sort((x, y) => x - y)) {
    const here = byBeat.get(b) as MelodyNote[];
    const nxt = byBeat.get(b + 1);
    if (here.length < 2 || !nxt || !strong(G.strength(b * G.grid))) continue;
    const y = nxt[0] as MelodyNote;
    if (
      nxt.length === 1 &&
      y.onset === (b + 1) * G.grid &&
      G.strength(y.onset) === "w" &&
      y.dur >= G.grid &&
      y.index < n - 1
    )
      add("TML.RHYTHM.HALT", y.index, "motion on the strong beat, a halt on the weak");
  }
  for (const x of notes.slice(1, -1)) {
    if (strong(G.strength(x.onset))) continue;
    const prev = notes[x.index - 1] as MelodyNote;
    let crosses = false;
    for (let t = x.onset + 1; t < x.onset + x.dur; t++) if (strong(G.strength(t))) crosses = true;
    if (crosses && x.dur > prev.dur)
      add("TML.RHYTHM.WEAK_LONG", x.index, "a long note struck off the strong beat");
  }
  const body = notes.slice(0, -1).map((x) => x.dur);
  if (body.length) {
    const values = [...new Set(body)].sort((x, y) => x - y);
    const vmin = values[0] as number;
    const vmax = values[values.length - 1] as number;
    if (values.length > params.maxValues)
      add("TML.RHYTHM.VALUES", 0, `${values.length} different note values`, "count");
    else if (vmax > params.maxValueRatio * vmin)
      add("TML.RHYTHM.VALUES", 0, `values from ${vmin} to ${vmax} pulses`, "ratio");
  }
  // a sequence of any figure counts as corroboration too (rulebook-tonal-sequence.md §6)
  const runs = findSequences(notes.map((x) => toneOf(x.pitch, x.onset)));
  if (!corroborated(G, notes) && runs.length === 0)
    add("TML.CORROBORATION", 0, "no figure or rhythm comes back");
  // TSQ.LIMIT: a fourth statement in a row (p.17)
  for (const r of runs)
    if (r.count > SEQ_PARAMS.limit)
      add(
        "TSQ.LIMIT",
        r.start + SEQ_PARAMS.limit * r.notes,
        `${r.count} statements of a ${r.notes}-note figure`,
      );

  // ---- implied harmony (ML.HARMONY, pp.9-10, p.14 item 2) ------------------------------------
  const { names, unexplained } = impliedHarmony(key, G, notes, inp.total, inp.pins);
  for (const k of unexplained) add("TML.NHT.UNRESOLVED", k, nm(P(k)));
  return { findings: F, harmony: names };
}

function aug2InDim7(key: Key, ps: readonly Pitch[], k: number): boolean {
  const p = ps[k] as Pitch;
  const q = ps[k + 1] as Pitch;
  if (!(dim7Member(key, p) && dim7Member(key, q))) return false;
  const before = k > 0 && dim7Member(key, ps[k - 1] as Pitch) && leap(ps[k - 1] as Pitch, p);
  const after =
    k + 2 < ps.length && dim7Member(key, ps[k + 2] as Pitch) && leap(q, ps[k + 2] as Pitch);
  return before || after;
}

/** TML.ACTIVE.LT (pp.11-12): null when the leading tone is resolved, else why not. */
function leadingToneUnresolved(key: Key, ps: readonly Pitch[], k: number): string | null {
  const n = ps.length;
  let j = nextDifferent(ps, k);
  if (j >= n) return null; // the line ends on it: TML.END.TONIC reports that
  const lt = ps[k] as Pitch;
  const q = ps[j] as Pitch;
  if (isTonic(key, q) && step(lt, q) && midi(q) > midi(lt)) return null; // up to the tonic
  const i = prevDifferent(ps, k);
  if (
    i >= 0 &&
    step(ps[i] as Pitch, lt) &&
    midi(ps[i] as Pitch) > midi(lt) &&
    step(lt, q) &&
    midi(q) < midi(lt)
  )
    return null; // a descending scale, 8-7-6 (Ex.14a)
  // a leap to another note of the dominant seventh: the last of the series resolves (Ex.14b)
  let cur = k;
  while (j < n && v7Member(key, ps[j] as Pitch) && leap(ps[cur] as Pitch, ps[j] as Pitch)) {
    cur = j;
    j = nextDifferent(ps, j);
  }
  if (cur === k) return `${nm(lt)} to ${nm(q)}`;
  if (j >= n) return null; // ends inside the dominant: TML.END.TONIC
  const s = ps[cur] as Pitch;
  const r = ps[j] as Pitch;
  const [d] = deg(key, s);
  if (!tonicTriad(key, r)) return `${nm(lt)} … ${nm(s)} to ${nm(r)}`;
  let ok: boolean;
  if (isLeadingTone(key, s)) ok = isTonic(key, r) && step(s, r) && midi(r) > midi(s);
  else if (d === 3) ok = step(s, r) && midi(r) < midi(s);
  else if (d === 1) ok = step(s, r);
  else if (d === 5)
    ok = step(s, r) && midi(r) < midi(s); // the lowered sixth of vii°7 falls
  else ok = true; // the fifth degree: on to the tonic chord
  return ok ? null : `${nm(lt)} … ${nm(s)} to ${nm(r)}`;
}

/** TML.ACTIVE.TENDENCY (Q216): 4 stepping up to 5, or the natural 6 stepping up. */
function tendencyReversed(key: Key, ps: readonly Pitch[], k: number): string | null {
  const p = ps[k] as Pitch;
  const [d, diff] = deg(key, p);
  if (diff !== 0 || (d !== 3 && d !== 5)) return null;
  const j = nextDifferent(ps, k);
  if (j >= ps.length) return null;
  const q = ps[j] as Pitch;
  if (!(step(p, q) && midi(q) > midi(p))) return null;
  const i = prevDifferent(ps, k);
  if (i >= 0 && step(ps[i] as Pitch, p) && midi(ps[i] as Pitch) < midi(p)) return null; // a rising scale
  if (i >= 0 && midi(ps[i] as Pitch) === midi(q)) return null; // a lower neighbour [I]
  if (d === 5) {
    const r = nextDifferent(ps, j);
    if (
      r < ps.length &&
      isLeadingTone(key, q) &&
      isTonic(key, ps[r] as Pitch) &&
      step(q, ps[r] as Pitch) &&
      midi(ps[r] as Pitch) > midi(q)
    )
      return null; // 6-7-8 (Ex.14b)
  }
  return `${d === 3 ? "4th" : "6th"} degree ${nm(p)} rises to ${nm(q)}`;
}

/**
 * TN2.MEL.STEP_LEAP in a melody (Ex.22-23): a quick middle note leaping into the beat is worst,
 * within the beat a suggestion; a slow one matters only over the bar line.
 */
function stepLeapCase(G: Grid, mid: MelodyNote, land: MelodyNote): string | null {
  const st = G.strength(land.onset);
  const fast = mid.dur < G.grid;
  if (st === "o") return fast ? "within-beat" : null;
  if (fast) return "into-beat";
  return st === "S" ? "over-bar" : null;
}

/** TML.CONTOUR: Kennan's broad types (pp.5-7), and the note it points at. */
export function contour(ps: readonly Pitch[]): [string, number] {
  const n = ps.length;
  const m = ps.map(midi);
  const hi = Math.max(...m);
  const lo = Math.min(...m);
  const ih = m.indexOf(hi);
  const il = m.indexOf(lo);
  const ihLast = m.lastIndexOf(hi);
  const counts = new Map<number, number>();
  for (const x of m) counts.set(x, (counts.get(x) ?? 0) + 1);
  let centre = m[0] as number;
  let times = -1;
  const mid = (hi + lo) / 2;
  for (const [x, c] of counts) {
    if (c > times || (c === times && -Math.abs(x - mid) > -Math.abs(centre - mid))) {
      centre = x;
      times = c;
    }
  }
  if (times >= 4 && times * 3 >= n && lo < centre && centre < hi)
    return [`pivotal, around ${nm(ps[m.indexOf(centre)] as Pitch)}`, m.indexOf(centre)];
  const third = (i: number) =>
    (["first third", "middle third", "last third"] as const)[
      Math.min(2, Math.floor((3 * i) / Math.max(1, n)))
    ];
  if (il === 0 && ihLast === n - 1) return ["rising: lowest first, highest last", n - 1];
  if (ih === 0 && m[n - 1] === lo) return ["falling: highest first, lowest last", n - 1];
  if (0 < ih && ih < n - 1 && (il === 0 || m[n - 1] === lo || il > ih))
    return [`arch: high point in the ${third(ih)}`, ih];
  if (0 < il && il < n - 1 && ihLast > il) {
    if ((m[n - 1] as number) - (m[0] as number) > 2)
      return ["dip, then a climb above the start", ihLast];
    return ["dip and return", il];
  }
  return [`arch: high point in the ${third(ih)}`, ih];
}

/**
 * TML.CORROBORATION (p.16 item 6) [I]: a melodic figure of four notes (its intervals in scale
 * steps; a plain scale does not count) or a full bar's rhythm comes back.
 */
function corroborated(G: Grid, notes: readonly MelodyNote[]): boolean {
  const d = notes.map((x) => dia(x.pitch));
  const shapes = new Map<string, number>();
  for (let k = 0; k < d.length - 3; k++) {
    const sh = [0, 1, 2].map((i) => (d[k + i + 1] as number) - (d[k + i] as number));
    const key = sh.join(",");
    if (key === "1,1,1" || key === "-1,-1,-1") continue; // a plain scale is not a figure
    const seen = shapes.get(key);
    if (seen !== undefined && k - seen >= 3) return true;
    if (seen === undefined) shapes.set(key, k);
  }
  const bars = new Map<number, [number, number][]>();
  for (const x of notes.slice(0, -1)) {
    const b = Math.floor((x.onset + G.offset) / G.perBar);
    bars.set(b, [...(bars.get(b) ?? []), [(x.onset + G.offset) % G.perBar, x.dur]]);
  }
  const rhythms = [...bars.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, v]) => v)
    .filter((v) => v.reduce((s, [, dur]) => s + dur, 0) === G.perBar && v.length > 1)
    .map((v) => JSON.stringify(v));
  return new Set(rhythms).size < rhythms.length;
}

// ---------------------------------------------------------------------------------------------
// ML.HARMONY  the most charitable implied harmony, one chord a beat
// ---------------------------------------------------------------------------------------------
const WARNING_WEIGHT = 1e4;

/**
 * Second-order Viterbi over one chord a beat. A note is explained when it is a tone of its beat's
 * chord, a non-harmonic tone of a kind Kennan names (nhtKind), an anticipation, or a note held or
 * struck again over the beat that resolves by step (a suspension).
 */
export function impliedHarmony(
  key: Key,
  G: { grid: number; beat: (p: number) => number },
  notes: readonly MelodyNote[],
  total: number,
  pins?: readonly (string | null)[],
): { names: string[]; unexplained: number[] } {
  const vocab = FLORID_VOCAB[key.mode];
  const nbeats = Math.ceil(total / G.grid);
  const ps = notes.map((x) => x.pitch);
  const P = (i: number) => ps[i] as Pitch;
  const sounding: [number, boolean][][] = [];
  for (let b = 0; b < nbeats; b++) {
    const t0 = b * G.grid;
    const t1 = (b + 1) * G.grid;
    sounding.push(
      notes.filter((x) => x.onset < t1 && x.onset + x.dur > t0).map((x) => [x.index, x.onset < t0]),
    );
  }
  const beatOf = notes.map((x) => G.beat(x.onset));
  const cands: number[][] = [];
  for (let b = 0; b < nbeats; b++) {
    let cs = vocab
      .map((_, i) => i)
      .filter((i) => {
        const c = vocab[i] as Chord;
        return !(c.seventh && !(sounding[b] ?? []).some(([j]) => roleOf(c, key, P(j)) === "7"));
      });
    const pin = pins?.[b];
    if (pin) {
      const only = cs.filter((i) => (vocab[i] as Chord).name === pin);
      if (only.length) cs = only;
    }
    cands.push(cs);
  }
  type Win = Map<number, Chord>;
  const ct = (i: number, chords: Win): boolean => {
    const c = chords.get(beatOf[i] as number);
    return c === undefined ? true : roleOf(c, key, P(i)) !== null;
  };
  const explained = (b: number, chords: Win, nht?: number[]): number[] => {
    const bad: number[] = [];
    const c = chords.get(b) as Chord;
    for (const [i, held] of sounding[b] ?? []) {
      if (roleOf(c, key, P(i))) continue;
      const x = notes[i] as MelodyNote;
      if (
        held ||
        (i > 0 && midi(P(i - 1)) === midi(P(i)) && beatOf[i] === b && x.onset === b * G.grid)
      ) {
        // a suspension: held (or struck again) into the beat, then down by step (the leading
        // tone up) to a tone of this beat's chord
        const j = i + 1;
        if (
          j < notes.length &&
          beatOf[j] === b &&
          step(P(i), P(j)) &&
          roleOf(c, key, P(j)) &&
          (midi(P(j)) < midi(P(i)) || isLeadingTone(key, P(i)))
        ) {
          nht?.push(i);
          continue;
        }
        if (held) {
          bad.push(i);
          continue;
        }
      }
      const lo = Math.max(0, i - 2);
      const hi = Math.min(notes.length, i + 3);
      const seq: [Pitch, boolean][] = [];
      for (let y = lo; y < hi; y++) seq.push([P(y), ct(y, chords)]);
      if (nhtKind(seq, i - lo)) {
        nht?.push(i);
        continue;
      }
      const j = i + 1;
      if (j < notes.length && midi(P(j)) === midi(P(i)) && beatOf[j] === b + 1 && ct(j, chords)) {
        nht?.push(i);
        continue; // an anticipation (p.42)
      }
      bad.push(i);
    }
    return bad;
  };
  const cost = (b: number, chords: Win): number => {
    const nht: number[] = [];
    const bad = explained(b, chords, nht);
    const c = chords.get(b) as Chord;
    let extra = 0;
    for (const i of nht) {
      const x = notes[i] as MelodyNote;
      extra += (x.onset % G.grid === 0 ? 0.8 : 0) + (x.dur >= G.grid ? 0.8 : 0);
    }
    return bad.length * WARNING_WEIGHT + 0.6 * nht.length + extra + c.pref + (c.seventh ? 1.0 : 0);
  };
  // states: (chord b-1, chord b) -> (cost, path); -1 stands for none
  let states = new Map<string, { a: number; c: number; cost: number; path: number[] }>();
  for (const c of cands[0] ?? []) states.set(`-1,${c}`, { a: -1, c, cost: 0, path: [c] });
  for (let b = 1; b <= nbeats; b++) {
    const next = new Map<string, { a: number; c: number; cost: number; path: number[] }>();
    for (const s of states.values()) {
      for (const d of b < nbeats ? (cands[b] as number[]) : [-1]) {
        const win: Win = new Map();
        win.set(b - 1, vocab[s.c] as Chord);
        if (s.a >= 0) win.set(b - 2, vocab[s.a] as Chord);
        if (d >= 0) win.set(b, vocab[d] as Chord);
        let tc = s.cost + cost(b - 1, win);
        if (d >= 0 && (vocab[d] as Chord).name !== (vocab[s.c] as Chord).name) tc += 0.2;
        const k = `${s.c},${d}`;
        const old = next.get(k);
        if (old === undefined || tc < old.cost - 1e-9)
          next.set(k, { a: s.c, c: d, cost: tc, path: d >= 0 ? [...s.path, d] : s.path });
      }
    }
    states = next;
  }
  let best: number[] = [];
  let bestCost = Infinity;
  for (const s of states.values())
    if (s.cost < bestCost) {
      bestCost = s.cost;
      best = s.path;
    }
  const chords: Win = new Map(best.map((c, b) => [b, vocab[c] as Chord]));
  const bad = new Set<number>();
  for (let b = 0; b < nbeats; b++) for (const i of explained(b, chords)) bad.add(i);
  return {
    names: best.map((c) => {
      const ch = vocab[c] as Chord;
      return ch.name + (ch.seventh ? "7" : "");
    }),
    unexplained: [...bad].sort((x, y) => x - y),
  };
}
