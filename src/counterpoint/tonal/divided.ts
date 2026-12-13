/**
 * Kennan's rhythmic activity divided between the voices (docs/rulebook-tonal-divided.md).
 * Mirrors tools/tnd_reference.py exactly, because the differential test compares the two.
 *
 * The exercise gives a clean 1:1 setting (the basis) and a pulse of 2, 3 or 4 notes a beat; the
 * student rewrites both voices on that grid. Each beat keeps the basis's chord (D.HARMONY) and
 * its basis notes (TND.BASIS); every other note is a chord tone or one of 2:1's non-harmonic
 * tones, and the rhythm keeps the pulse going between the voices.
 */
import { classify, interval, melodic, motion } from "../../music/intervals";
import { practiceCases } from "./practice";
import { dia, midi, pitchName, type Pitch } from "../../music/pitch";
import type { Severity } from "../types";
import { roleOf, type Reading } from "./harmony";
import { FLORID_VOCAB, nhtKind } from "./florid";
import {
  figure,
  resolutionOf,
  taskFindings,
  type FoundSuspension,
  type SuspensionRaw,
  type SuspensionTask,
} from "./suspension";
import { degreeOf, inKey, isLeadingTone, isTonic, type Key } from "./key";
import { analyseTonal, leapCase, type SeverityOf, type Strength } from "./rules";

const step = (a: Pitch, b: Pitch): boolean =>
  Math.abs(dia(a) - dia(b)) === 1 && midi(a) !== midi(b);
const dir = (a: Pitch, b: Pitch): number => Math.sign(midi(b) - midi(a));
const leap = (a: Pitch, b: Pitch): boolean => !step(a, b) && midi(a) !== midi(b);

/** A note of a voice on the pulse grid: it sounds from pulse `start` to `end` (exclusive). */
export interface PulseNote {
  pitch: Pitch;
  start: number;
  end: number;
}

export type VoiceName = "upper" | "lower";

export interface DividedInput {
  key: Key;
  /** Per beat of the basis (T.METRE). */
  strength: readonly Strength[];
  /** Notes per beat: 2, 3 or 4. */
  pulse: number;
  basisUpper: readonly Pitch[];
  basisLower: readonly Pitch[];
  upper: readonly PulseNote[];
  lower: readonly PulseNote[];
  /** Which basis voice is the cantus (D.HARMONY reads the basis as 1:1 does). Default upper. */
  cantus?: VoiceName;
  /** The pulse each voice's first note may start at (after an opening rest). */
  opening?: { upper: number; lower: number };
  fragment: boolean;
  /** A suspension exercise (rulebook-tonal-suspensions.md §3): its checks, and no rhythm rules. */
  task?: SuspensionTask;
}

export interface DividedFinding {
  rule: string;
  severity: Severity;
  /** 1-based beat. */
  beat: number;
  case?: string;
  detail: string;
  /** The voice the finding is about, where it is about one. */
  voice?: VoiceName;
}

export interface DividedResult {
  findings: DividedFinding[];
  /** The suspensions found, with their figures. */
  suspensions: FoundSuspension[];
  /** The basis's reading per beat (D.HARMONY), or null where the basis has none. */
  reading: (Reading | null)[];
}

/** Parses a voice written one token per pulse ("C4", "-" held, "r" opening rest). */
export function parsePulseVoice(
  s: string,
  n: number,
  pulse: number,
  parse: (t: string) => Pitch,
): { notes: PulseNote[]; opening: number } {
  const toks = s.split(/\s+/).filter((t) => t !== "" && t !== "|");
  if (toks.length !== (n - 1) * pulse + 1)
    throw new RangeError(`a voice needs ${(n - 1) * pulse + 1} pulses, has ${toks.length}`);
  const notes: PulseNote[] = [];
  let opening = 0;
  toks.forEach((tok, t) => {
    if (tok === "r") {
      if (notes.length > 0 || t >= pulse) throw new RangeError("a rest only at the opening");
      opening = t + 1;
    } else if (tok === "-") {
      const last = notes[notes.length - 1];
      if (!last) throw new RangeError("a held pulse with nothing to hold");
      last.end = t + 1;
    } else notes.push({ pitch: parse(tok), start: t, end: t + 1 });
  });
  return { notes, opening };
}

type Perfect = "5" | "8" | null;
const perf = (lo: Pitch, hi: Pitch): Perfect => {
  const iv = interval(lo, hi);
  if (iv.quality !== "P") return null;
  return iv.simple === 5 ? "5" : iv.simple === 1 || iv.simple === 8 ? "8" : null;
};

export function analyseDivided(inp: DividedInput, sev: SeverityOf): DividedResult {
  const practice = <X extends { rule: string; severity: Severity; beat: number; detail: string }>(
    fs: X[],
  ): X[] =>
    practiceCases(fs, sev, inp.basisUpper.length, (b, name) => {
      const p = inp.basisLower[b - 1];
      return !!p && pitchName(p) === name;
    });
  const { key, pulse: p, basisUpper, basisLower } = inp;
  const n = basisUpper.length;
  const total = (n - 1) * p + 1;
  const F: DividedFinding[] = [];
  const add = (rule: string, beat: number, detail = "", kase?: string, voice?: VoiceName) => {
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
  const voices: Record<VoiceName, readonly PulseNote[]> = {
    upper: inp.upper,
    lower: inp.lower,
  };
  const basis: Record<VoiceName, readonly Pitch[]> = { upper: basisUpper, lower: basisLower };

  // D.HARMONY: the basis's chords, read as 1:1 reads them
  const base = analyseTonal(
    {
      key,
      strength: inp.strength,
      cf: inp.cantus === "lower" ? basisLower : basisUpper,
      cpt: inp.cantus === "lower" ? basisUpper : basisLower,
      cfPosition: inp.cantus ?? "upper",
      fragment: inp.fragment,
      pins: [],
    },
    sev,
  );
  const rd: (Reading | null)[] = base.reading ?? basisUpper.map(() => null);
  const beatOf = (t: number) => Math.min(Math.floor(t / p), n - 1);
  const role = (i: number, x: Pitch) => {
    const r = rd[i];
    return r ? roleOf(r.chord, key, x) : null;
  };
  const sounding = (v: VoiceName, t: number) =>
    voices[v].find((nt) => nt.start <= t && t < nt.end) ?? null;

  // ---- TND.BASIS: each beat keeps its basis notes: the bass as its first chord tone -------
  for (const v of ["upper", "lower"] as const) {
    const notes = voices[v];
    for (let i = 0; i < n; i++) {
      if (!rd[i]) continue;
      const lo = i * p;
      const hi = i < n - 1 ? (i + 1) * p : total;
      const inside = notes.filter((nt) => nt.start < hi && nt.end > lo);
      const cts = inside.filter((nt) => role(i, nt.pitch) !== null);
      const want = basis[v][i] as Pitch;
      // the upper voice may hold another chord tone first (p.72 Ex.24)
      if (v === "upper" && cts.some((nt) => midi(nt.pitch) === midi(want))) continue;
      const first = cts[0];
      if (!first || midi(first.pitch) !== midi(want))
        add(
          "TND.BASIS",
          i + 1,
          `${v}: ${first ? pitchName(first.pitch) : "no chord tone"} for ${pitchName(want)}`,
          undefined,
          v,
        );
    }
  }

  const found: FoundSuspension[] = [];
  // ---- each voice as a line ------------------------------------------------------------------
  for (const v of ["upper", "lower"] as const) {
    const notes = voices[v];
    const bass = v === "lower";
    for (let k = 0; k + 1 < notes.length; k++) {
      const a = notes[k] as PulseNote;
      const b = notes[k + 1] as PulseNote;
      const i = beatOf(b.start) + 1;
      if (midi(a.pitch) === midi(b.pitch)) {
        add("TN.MEL.REPEAT", i, pitchName(b.pitch), undefined, v); // p.38
        continue;
      }
      const iv = melodic(a.pitch, b.pitch);
      const c = leapCase(a.pitch, b.pitch);
      if (c)
        add(
          "TN.MEL.INTERVAL",
          i,
          `${iv.quality}${iv.size} ${iv.direction > 0 ? "up" : "down"}`,
          c,
          v,
        );
      if (key.mode === "minor") {
        const [dg, diff] = degreeOf(key, a.pitch);
        const ia = beatOf(a.start) + 1;
        if (dg === 5 && diff === 1 && iv.direction < 0)
          add("TN.MINOR.SIX_SEVEN", ia, `raised 6th ${pitchName(a.pitch)} falls`, undefined, v);
        if (dg === 6 && diff === 0 && iv.direction > 0)
          add("TN.MINOR.SIX_SEVEN", ia, `lowered 7th ${pitchName(a.pitch)} rises`, undefined, v);
      }
    }
    for (const nt of notes)
      if (!inKey(key, nt.pitch))
        add("TN.KEY.CHROMATIC", beatOf(nt.start) + 1, pitchName(nt.pitch), undefined, v);
    for (let k = 0; k + 2 < notes.length; k++) {
      const [na, nb, nc] = notes.slice(k, k + 3) as [PulseNote, PulseNote, PulseNote];
      const [a, b, c] = [na.pitch, nb.pitch, nc.pitch];
      const i2 = beatOf(nc.start) + 1;
      const names = `${pitchName(a)} ${pitchName(b)} ${pitchName(c)}`;
      const short = nb.end - nb.start < p; // a rule of fast values (p.61)
      if (short && step(a, b) && leap(b, c) && dir(a, b) === dir(b, c))
        add("TN2.MEL.STEP_LEAP", i2, names, nc.start % p === 0 ? "into-beat" : "within-beat", v);
      if (leap(a, b) && leap(b, c) && dir(a, b) === dir(b, c)) {
        if (Math.abs(midi(b) - midi(a)) >= 8 && Math.abs(midi(c) - midi(b)) >= 8)
          add("TN2.MEL.LEAPS", i2, "two large leaps one way", undefined, v);
        else if (
          !FLORID_VOCAB[key.mode].some((ch) => [a, b, c].every((x) => roleOf(ch, key, x) !== null))
        )
          add("TN2.MEL.LEAPS", i2, `${names} outline no chord`, undefined, v);
      }
      if (Math.abs(midi(b) - midi(a)) >= 8 && dir(b, c) === dir(a, b))
        add("TN2.MEL.LEAP_TURN", i2, names, undefined, v);
    }

    // ---- chord tones and non-harmonic tones ----------------------------------------------
    const ctAt = (nt: PulseNote): boolean => {
      const i = beatOf(nt.start);
      if (role(i, nt.pitch) !== null) return true;
      // an anticipation: held into the next beat, where it is a chord tone (p.71)
      const j = nt.end > nt.start ? beatOf(nt.end - 1) : i;
      return j > i && role(j, nt.pitch) !== null;
    };
    const seq = notes.map((nt) => [nt.pitch, ctAt(nt)] as const);
    notes.forEach((nt, k) => {
      if ((seq[k] as readonly [Pitch, boolean])[1]) return;
      if (!rd[beatOf(nt.start)]) return;
      if (nhtKind(seq, k) === null)
        add("TN2.NHT.UNRESOLVED", beatOf(nt.start) + 1, pitchName(nt.pitch), undefined, v);
    });
    // held over a beat: a chord tone of the new beat, or a suspension (pp.67-68)
    notes.forEach((nt, k) => {
      const i0 = beatOf(nt.start);
      const i1 = beatOf(nt.end - 1);
      for (let b = i0 + 1; b <= i1; b++) {
        if (b * p === nt.start || !rd[b]) continue;
        if (role(b, nt.pitch) !== null) continue;
        const hi = b < n - 1 ? (b + 1) * p : total;
        const later = notes.slice(k + 1).filter((x) => x.start < hi);
        const res = resolutionOf(nt, later, (x) => role(b, x.pitch) !== null);
        if (res === null) {
          add("TND.TIE.UNUSABLE", b + 1, pitchName(nt.pitch), undefined, v);
          continue;
        }
        const nxt = res.note;
        // figures against the other voice as it sounds when the suspension begins (p.71)
        const other = voices[v === "upper" ? "lower" : "upper"];
        const o = other.find((x) => x.start <= b * p && b * p < x.end);
        if (o)
          found.push({
            voice: v,
            beat: b + 1,
            figure:
              v === "upper"
                ? figure(o.pitch, nt.pitch, o.pitch, nxt.pitch)
                : figure(nt.pitch, o.pitch, nxt.pitch, o.pitch),
            up: dir(nt.pitch, nxt.pitch) > 0,
            delayed: res.delayed,
            held: nt,
            resolution: nxt,
            moves: other.some((x) => b * p < x.start && x.start <= nxt.start),
          });
        if (dir(nt.pitch, nxt.pitch) > 0) {
          const lt = isLeadingTone(key, nt.pitch) && isTonic(key, nxt.pitch);
          if (bass) add("TN4.RETARDATION", b + 1, pitchName(nt.pitch), "bass", v);
          else if (!lt) add("TN4.RETARDATION", b + 1, pitchName(nt.pitch), "upper", v);
        }
      }
    });
    // a tie into a longer value (p.78)
    for (const nt of notes) {
      if (nt.start % p === 0) continue;
      const boundary = (Math.floor(nt.start / p) + 1) * p;
      if (nt.end > boundary && nt.end - boundary > boundary - nt.start)
        add("TND.TIE.LONGER", beatOf(boundary) + 1, pitchName(nt.pitch), undefined, v);
    }
    // short-long: a note of one pulse on the beat, then one of three or more (p.77)
    for (let k = 0; k + 1 < notes.length; k++) {
      const a = notes[k] as PulseNote;
      const b = notes[k + 1] as PulseNote;
      if (
        a.start % p === 0 &&
        a.end - a.start === 1 &&
        b.start === a.end &&
        b.end - b.start >= 3 &&
        beatOf(b.start) < n - 1
      )
        add(
          "TND.RHYTHM.SNAP",
          beatOf(a.start) + 1,
          `${pitchName(a.pitch)} ${pitchName(b.pitch)}`,
          undefined,
          v,
        );
    }
  }

  // ---- verticals ---------------------------------------------------------------------------
  const attacks = [...new Set([...inp.upper, ...inp.lower].map((nt) => nt.start))].sort(
    (a, b) => a - b,
  );
  const verts: [number, PulseNote, PulseNote][] = [];
  for (const t of attacks) {
    const u = sounding("upper", t);
    const l = sounding("lower", t);
    if (u && l) verts.push([t, u, l]);
  }
  for (const [t, u, l] of verts) {
    const i = beatOf(t);
    if (midi(l.pitch) > midi(u.pitch)) add("TN.CROSSING", i + 1); // p.38
    if (
      rd[i] &&
      classify(interval(l.pitch, u.pitch)) === "dissonant" &&
      role(i, u.pitch) === null &&
      role(i, l.pitch) === null
    )
      add("TND.NHT.CLASH", i + 1, `${pitchName(l.pitch)}-${pitchName(u.pitch)}`);
  }
  for (let k = 0; k + 1 < verts.length; k++) {
    const [, u1, l1] = verts[k] as [number, PulseNote, PulseNote];
    const [t2, u2, l2] = verts[k + 1] as [number, PulseNote, PulseNote];
    const i = beatOf(t2);
    const a = perf(l1.pitch, u1.pitch);
    const b = perf(l2.pitch, u2.pitch);
    const moved = midi(u1.pitch) !== midi(u2.pitch) && midi(l1.pitch) !== midi(l2.pitch);
    const m = motion(l1.pitch, u1.pitch, l2.pitch, u2.pitch);
    if (a && a === b && moved && (m === "parallel" || m === "contrary"))
      add("TND.PARALLEL", i + 1, a === "5" ? "fifths" : "octaves"); // p.48, p.73
    if (b && t2 % p === 0 && m === "similar") {
      const ok = b === "8" && step(u1.pitch, u2.pitch) && !step(l1.pitch, l2.pitch);
      if (!ok)
        add("TN2.PERFECT.DIRECT", i + 1, `similar motion into a ${b === "5" ? "fifth" : "octave"}`);
    }
  }

  // ---- the pulse (p.77) ----------------------------------------------------------------------
  const starts = new Set(attacks);
  const opening = Math.max(inp.opening?.upper ?? 0, inp.opening?.lower ?? 0);
  const gaps: number[][] = [];
  let run: number[] = [];
  for (let t = opening; t < (n - 1) * p; t++) {
    if (starts.has(t)) {
      if (run.length) gaps.push(run);
      run = [];
    } else run.push(t);
  }
  if (run.length) gaps.push(run);
  for (const g of gaps)
    add(
      "TND.PULSE.GAP",
      beatOf(g[0] as number) + 1,
      `${g.length} pulse${g.length > 1 ? "s" : ""} without a note`,
      g.length > 1 ? "long" : "brief",
    );

  // ---- the division (Workbook p.29; p.77) --------------------------------------------------
  const moving: [boolean, boolean][] = [];
  for (let i = 0; i < n - 1; i++) {
    const count = (v: VoiceName) =>
      voices[v].filter((nt) => i * p <= nt.start && nt.start < (i + 1) * p).length;
    moving.push([count("upper") > 1, count("lower") > 1]);
  }
  if (!inp.fragment && n > 2 && (moving.every((m) => !m[0]) || moving.every((m) => !m[1])))
    add("TND.UNDIVIDED", 1, "one voice carries all the motion");
  // "the alternation must not occur with mathematical regularity" (p.77)
  const mover = moving.map((m) => (m[0] !== m[1] ? (m[0] ? "upper" : "lower") : null));
  let i = 0;
  while (i + 3 < mover.length) {
    let j = i + 1;
    while (
      j < mover.length &&
      mover[j] !== null &&
      mover[j - 1] !== null &&
      mover[j] !== mover[j - 1]
    )
      j++;
    if (mover[i] !== null && j - i >= 4) {
      add("TND.ALTERNATION", i + 1, `beats ${i + 1}-${j}`);
      i = j;
    } else i++;
  }
  if (inp.task) {
    const task = inp.task;
    const kept = F.filter((f) => !TASK_DROPS.has(f.rule));
    F.length = 0;
    F.push(...kept);
    const notTies: SuspensionRaw[] = [];
    for (const v of ["upper", "lower"] as const)
      for (const nt of voices[v]) {
        const i = beatOf(nt.start);
        const want = basis[v][i];
        if (want && midi(nt.pitch) !== midi(want))
          notTies.push({
            rule: "SU.NOT_A_TIE",
            beat: i + 1,
            voice: v,
            detail: `${pitchName(nt.pitch)} for ${pitchName(want)}`,
          });
      }
    for (const r of taskFindings(found, task, notTies, inp.fragment))
      add(r.rule, r.beat, r.detail, undefined, r.voice as VoiceName | undefined);
    for (const x of found)
      if (x.moves)
        add("SU.MOVES", x.beat, `${x.voice} ${x.figure}`, undefined, x.voice as VoiceName); // p.71
  }
  return { findings: practice(F), reading: rd, suspensions: found };
}

/** A suspension exercise keeps the 1:1 rhythm where it has no tie: no rhythm rules. */
const TASK_DROPS = new Set([
  "TND.PULSE.GAP",
  "TND.ALTERNATION",
  "TND.RHYTHM.SNAP",
  "TND.UNDIVIDED",
]);

/** Kennan's divided-activity rules by id, with the cases a profile must give a severity. */
export const DIVIDED_RULES: Readonly<Record<string, readonly string[] | null>> = {
  "TND.BASIS": null,
  "TND.TIE.UNUSABLE": null,
  "TND.NHT.CLASH": null,
  "TND.PARALLEL": null,
  "TND.PULSE.GAP": ["brief", "long"],
  "TND.RHYTHM.SNAP": null,
  "TND.TIE.LONGER": null,
  "TND.ALTERNATION": null,
  "TND.UNDIVIDED": null,
};

/** The severities of docs/rulebook-tonal-divided.md (and tools/tnd_reference.py). */
export const DIVIDED_SEVERITIES: Readonly<
  Record<string, Severity | Readonly<Record<string, Severity>>>
> = {
  "TND.BASIS": "error",
  "TND.TIE.UNUSABLE": "error",
  "TND.NHT.CLASH": "warning",
  "TND.PARALLEL": "error",
  "TND.PULSE.GAP": { brief: "suggestion", long: "warning" },
  "TND.RHYTHM.SNAP": "warning",
  "TND.TIE.LONGER": "warning",
  "TND.ALTERNATION": "suggestion",
  "TND.UNDIVIDED": "suggestion",
};
