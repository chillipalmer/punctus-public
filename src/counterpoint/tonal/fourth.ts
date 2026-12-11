/**
 * Kennan's fourth species: syncopation (docs/rulebook-tonal-fourth.md). Mirrors
 * tools/tn4_reference.py exactly, because the differential test compares the two.
 *
 * The cantus has one note per beat. The counterpoint is 1:1 shifted by half a beat: it rests for
 * the first half beat, then each note enters half-way through a beat and is tied over into the
 * next; the note entering on the second-last beat lasts half a beat, and the last note falls on
 * the last beat. So the input is the n entering notes; beat i (0 < i < n-1) holds the tied note
 * (the previous one held over) and the offbeat note. Each beat implies one chord, read from its
 * 1:1 basis (F4.BASIS): the offbeat note when it is a consonant chord tone, else the tied note.
 */
import { classify, interval, melodic, motion, type Interval } from "../../music/intervals";
import { practiceCases } from "./practice";
import { dia, midi, pitchName, type Pitch } from "../../music/pitch";
import type { Severity } from "../types";
import { matchesPin, roleOf, TONIC, transPref, type Role } from "./harmony";
import { FLORID_VOCAB, type BeatReading } from "./florid";
import { degreeOf, inKey, isLeadingTone, isTonic, type Key } from "./key";
import { harmonyAt, leapCase, type SeverityOf, type Strength } from "./rules";

const DOMINANTS = new Set(["V", "vii°"]);
const RESOLVED_HERE = new Set(["TN.LT.RESOLUTION", "TN.SEVENTH.RESOLUTION"]);

const step = (a: Pitch, b: Pitch): boolean =>
  Math.abs(dia(a) - dia(b)) === 1 && midi(a) !== midi(b);
const dir = (a: Pitch, b: Pitch): number => Math.sign(midi(b) - midi(a));
const leap = (a: Pitch, b: Pitch): boolean => !step(a, b) && midi(a) !== midi(b);

/** The counterpoint notes of each beat: [a0], [a0, a1], ..., [a(n-3), a(n-2)], [z]. */
export function syncBeats<T>(cpt: readonly T[], n: number, prefix = false): T[][] {
  if (cpt.length === 0) return [];
  if (prefix) return [[cpt[0] as T], ...cpt.slice(1).map((p, k) => [cpt[k] as T, p])];
  const out: T[][] = [[cpt[0] as T]];
  for (let i = 1; i < n - 1; i++) out.push([cpt[i - 1] as T, cpt[i] as T]);
  if (n > 1) out.push([cpt[n - 1] as T]);
  return out;
}

/** F4.READING: 2:1's readings, the principal vertical being the 1:1 basis (F4.BASIS). */
export function syncReadings(
  key: Key,
  cf: Pitch,
  notes: readonly Pitch[],
  cfPosition: "lower" | "upper",
  last: boolean,
): BeatReading[] {
  const out: BeatReading[] = [];
  for (const ch of FLORID_VOCAB[key.mode]) {
    const rc = roleOf(ch, key, cf);
    if (rc === null) continue;
    const tones = notes.map((p) => roleOf(ch, key, p));
    if (ch.seventh && !tones.includes("7") && rc !== "7") continue;
    let principal: number | null = null;
    for (let j = notes.length - 1; j >= 0; j--) {
      if (tones[j] === null) continue;
      const iv = interval(cf, notes[j] as Pitch);
      const tritone =
        (iv.simple === 4 || iv.simple === 5) && (iv.quality === "A" || iv.quality === "d");
      if (classify(iv) === "dissonant" && !(tritone && ch.seventh)) continue;
      principal = j;
      break;
    }
    if (principal === null) continue;
    const rp = tones[principal] as Role;
    const [rb, ru] = cfPosition === "lower" ? [rc, rp] : [rp, rc];
    let pref = ch.pref + 0.6 * tones.filter((t) => t === null).length;
    if (rb === "3") pref += 0.3;
    if (rb === "5") pref += 1.0;
    if (rb === "3" && ru === "3") pref += 1.0;
    if (ch.seventh) pref += 1.0;
    if (ch.name.startsWith("vii") && rb === "R") pref += 2.0;
    if (last && tones[0] === null) continue;
    out.push({ reading: { chord: ch, bass: rb, upper: ru, pref }, principal, tones });
  }
  return out;
}

export interface SyncInput {
  key: Key;
  /** Per cantus beat (T.METRE). */
  strength: readonly Strength[];
  cf: readonly Pitch[];
  /** The entering notes (null: not written yet): n of them for n cantus notes. */
  cpt: readonly (Pitch | null)[];
  cfPosition: "lower" | "upper";
  fragment: boolean;
  pins: readonly (string | null)[];
  /** The first notes of an exercise, as entered (for the solver): no closing rules. */
  prefix?: boolean;
  /** Only the line and the verticals, no harmony (for the solver). */
  lineOnly?: boolean;
}

export interface SyncFinding {
  rule: string;
  severity: Severity;
  /** 1-based cantus note. */
  beat: number;
  case?: string;
  detail: string;
}

export interface SyncResult {
  findings: SyncFinding[];
  /** The reading per beat (null: no chord), or null when some note is missing. */
  reading: (BeatReading | null)[] | null;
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

/** Kennan's fourth-species rules, and the reading they were judged against. */
export function analyseSync(inp: SyncInput, sev: SeverityOf): SyncResult {
  const practice = <X extends { rule: string; severity: Severity; beat: number; detail: string }>(
    fs: X[],
  ): X[] =>
    practiceCases(fs, sev, inp.cf.length, (b, name) => {
      const c = inp.cf[b - 1];
      const same = !!c && pitchName(c) === name;
      return inp.cfPosition === "lower" ? same : !same;
    });
  const { key, cfPosition, pins, cpt } = inp;
  const prefix = inp.prefix ?? false;
  const cf = prefix ? inp.cf.slice(0, cpt.length) : inp.cf;
  const n = cf.length;
  const F: SyncFinding[] = [];
  const add = (rule: string, beat: number, detail = "", kase?: string) => {
    const s = sev(rule, kase);
    if (s) F.push({ rule, severity: s, beat, detail, ...(kase ? { case: kase } : {}) });
  };
  const C = (i: number) => cf[i] as Pitch;
  const vertical = (i: number, p: Pitch) => interval(C(i), p);

  // ---- the counterpoint as a line of entering notes (1:1's line rules, p.38) -------------
  for (let i = 0; i + 1 < cpt.length; i++) {
    const p = cpt[i];
    const q = cpt[i + 1];
    if (!p || !q) continue;
    if (midi(p) === midi(q)) {
      if (!(i + 1 === n - 1 && !prefix)) add("TN.MEL.REPEAT", i + 2, pitchName(p));
      continue;
    }
    const iv = melodic(p, q);
    const c = leapCase(p, q);
    if (c)
      add(
        "TN.MEL.INTERVAL",
        i + 2,
        `${iv.quality}${iv.size} ${iv.direction > 0 ? "up" : "down"}`,
        c,
      );
    if (key.mode === "minor") {
      const [dg, diff] = degreeOf(key, p);
      if (dg === 5 && diff === 1 && iv.direction < 0)
        add("TN.MINOR.SIX_SEVEN", i + 1, `raised 6th ${pitchName(p)} falls`);
      if (dg === 6 && diff === 0 && iv.direction > 0)
        add("TN.MINOR.SIX_SEVEN", i + 1, `lowered 7th ${pitchName(p)} rises`);
    }
  }
  cpt.forEach((p, i) => {
    if (p && !inKey(key, p)) add("TN.KEY.CHROMATIC", i + 1, pitchName(p));
  });
  for (let k = 0; k + 2 < cpt.length; k++) {
    const a = cpt[k];
    const b = cpt[k + 1];
    const c = cpt[k + 2];
    if (!a || !b || !c) continue;
    const names = `${pitchName(a)} ${pitchName(b)} ${pitchName(c)}`;
    if (leap(a, b) && leap(b, c) && dir(a, b) === dir(b, c)) {
      if (Math.abs(midi(b) - midi(a)) >= 8 && Math.abs(midi(c) - midi(b)) >= 8)
        add("TN2.MEL.LEAPS", k + 3, "two large leaps one way");
      else if (
        !FLORID_VOCAB[key.mode].some((ch) => [a, b, c].every((x) => roleOf(ch, key, x) !== null))
      )
        add("TN2.MEL.LEAPS", k + 3, `${names} outline no chord`);
    }
    if (Math.abs(midi(b) - midi(a)) >= 8 && dir(b, c) === dir(a, b))
      add("TN2.MEL.LEAP_TURN", k + 3, names);
  }

  // ---- verticals (p.38 direction 2) ----------------------------------------------------
  const beats = syncBeats(cpt, n, prefix);
  beats.forEach((b, i) => {
    for (const p of b) {
      if (!p) continue;
      const [lo, hi] = cfPosition === "lower" ? [C(i), p] : [p, C(i)];
      if (midi(lo) > midi(hi)) {
        add("TN.CROSSING", i + 1);
        break;
      }
    }
    const last = b[b.length - 1];
    if (last) {
      const iv = vertical(i, last);
      if (iv.semis > 24) add("TN.SPACING.WIDE", i + 1, `${iv.quality}${iv.size}`);
    }
  });

  // ---- the harmony layer -----------------------------------------------------------------
  const have = cpt.length === (prefix ? cpt.length : n) && cpt.every((p) => p !== null);
  if (!have || n === 0 || inp.lineOnly) return { findings: practice(F), reading: null };
  const full = beats as Pitch[][];
  const cands = cf.map((c, i) => {
    let rs = syncReadings(key, c, full[i] as Pitch[], cfPosition, i === n - 1 && !prefix);
    const pin = pins[i];
    if (pin) {
      const keep = rs.filter((r) => matchesPin(r.reading, pin));
      if (keep.length) rs = keep;
      else add("TN.HARM.PIN", i + 1, `${pin} does not fit`);
    }
    return rs.length ? rs : [null];
  });
  const ctx: Ctx = {
    inp,
    cf,
    beats: full,
    n,
    prefix,
    fragment: prefix || inp.fragment,
    sev,
    lower: cf.slice(),
    upper: cf.slice(),
  };
  const path = bestPath(ctx, cands);
  for (let i = 0; i < (prefix ? n - 1 : n); i++)
    for (const f of beatRules(ctx, path, i))
      F.push({
        rule: f.rule,
        severity: f.severity,
        beat: i + 1,
        detail: f.detail,
        ...(f.case ? { case: f.case } : {}),
      });
  return { findings: practice(F), reading: path };
}

interface Ctx {
  inp: SyncInput;
  cf: readonly Pitch[];
  beats: readonly (readonly Pitch[])[];
  n: number;
  prefix: boolean;
  fragment: boolean;
  sev: SeverityOf;
  lower: Pitch[];
  upper: Pitch[];
}

interface BeatFinding {
  rule: string;
  severity: Severity;
  detail: string;
  case?: string;
}

/** F4.BASIS: beat x's vertical in the 1:1 basis, as [lower, upper]. */
function basis(ctx: Ctx, path: readonly (BeatReading | null)[], x: number): [Pitch, Pitch] {
  const r = path[x] ?? null;
  const b = ctx.beats[x] as Pitch[];
  const p = b[r !== null ? r.principal : b.length - 1] as Pitch;
  const c = ctx.cf[x] as Pitch;
  return ctx.inp.cfPosition === "lower" ? [c, p] : [p, c];
}

/** The findings of beat i, given the readings in `path`. */
function beatRules(ctx: Ctx, path: readonly (BeatReading | null)[], i: number): BeatFinding[] {
  const { inp, cf, n, sev, beats } = ctx;
  const { key, cfPosition } = inp;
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
  const { lower, upper } = ctx;
  for (let x = Math.max(0, i - 1); x < Math.min(n, i + 2); x++) {
    const r = path[x] ?? null;
    const b = beats[x] as Pitch[];
    const p = b[r !== null ? r.principal : 0] as Pitch;
    const c = cf[x] as Pitch;
    lower[x] = cfPosition === "lower" ? c : p;
    upper[x] = cfPosition === "lower" ? p : c;
  }
  const hctx = {
    key,
    strength: inp.strength,
    cf,
    cpt: [],
    cfPosition,
    fragment: ctx.fragment,
    pins: [],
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
    if (!RESOLVED_HERE.has(f.rule)) out.push(f);
  const vertical = (x: number, p: Pitch) => interval(cf[x] as Pitch, p);

  // ---- syncopated parallels (p.73 Ex.26): fifths or octaves in the 1:1 basis -------------
  if (i > 0 && midi(cf[i - 1] as Pitch) !== midi(cf[i] as Pitch)) {
    const [lo1, hi1] = basis(ctx, path, i - 1);
    const [lo2, hi2] = basis(ctx, path, i);
    const iv1 = interval(lo1, hi1);
    const iv2 = interval(lo2, hi2);
    const a = perf(iv1);
    const b = perf(iv2);
    const m = motion(lo1, hi1, lo2, hi2);
    if (a && a === b && (m === "parallel" || m === "contrary"))
      push("TN4.PARALLEL", `${a === "5" ? "fifths" : "octaves"} in the 1:1 basis`);
    if (iv1.simple === 5 && iv1.quality === "d" && iv2.simple === 5 && iv2.quality === "P")
      push("TN.PERFECT.DIM_TO_PERFECT", "in the 1:1 basis");
  }
  if (cur === null) return out;
  const b = beats[i] as Pitch[];
  const c = cf[i] as Pitch;

  // ---- the leading tone is never doubled (p.24, p.37) --------------------------------------
  b.forEach((p, j) => {
    if (cur.tones[j] !== null && isLeadingTone(key, p) && isLeadingTone(key, c))
      push("TN.VERT.DOUBLED_LT", pitchName(p));
  });

  // ---- the tied note: chord tone, suspension or retardation (pp.67-73) ---------------------
  if (b.length === 2) {
    const [t, a] = b as [Pitch, Pitch];
    const sIv = vertical(i, t);
    const rIv = vertical(i, a);
    if (step(t, a) && dir(t, a) < 0 && cur.tones[1] !== null) {
      if (rIv.size === 1 && sIv.size === 2) push("TN4.SUSP.AVOIDED", "2-1");
      else if (rIv.simple === 5 && rIv.quality === "P" && sIv.simple === 4)
        push("TN4.SUSP.FOUR_FIVE", "4-5");
      else if (rIv.simple === 8 && sIv.simple === 2 && sIv.quality === "m" && sIv.size > 8)
        push("TN4.SUSP.MINOR_NINTH", "minor 9-8");
    }
    if (cur.tones[0] === null) {
      if (!step(t, a) || cur.tones[1] === null)
        push("TN4.TIE.UNUSABLE", `${pitchName(t)} is neither a chord tone nor resolves by step`);
      else if (dir(t, a) > 0) {
        if (cfPosition === "upper")
          push("TN4.RETARDATION", `${pitchName(t)} rises to ${pitchName(a)} in the bass`, "bass");
        else if (classify(sIv) === "dissonant" && !(isLeadingTone(key, t) && isTonic(key, a)))
          push("TN4.RETARDATION", `${pitchName(t)} rises to ${pitchName(a)}`, "upper");
      }
    }
    if (cur.tones[0] === "7" && cur.reading.chord.seventh) {
      const iv = melodic(t, a);
      if (!(iv.direction < 0 && iv.size === 2))
        push("TN.SEVENTH.RESOLUTION", `${pitchName(t)} to ${pitchName(a)}`);
    }
  }

  // ---- the offbeat note: chord tone or anticipation (p.71) --------------------------------
  const j = b.length - 1;
  if (i < n - 1 && cur.tones[j] === null) {
    const a = b[j] as Pitch;
    const head = (beats[i + 1] as Pitch[])[0] as Pitch;
    if (nxt === null || nxt.tones[0] === null || midi(head) !== midi(a)) {
      const rIv = vertical(i, a);
      const t = b[0] as Pitch;
      if (b.length === 2 && step(t, a) && dir(t, a) < 0 && rIv.simple === 4 && rIv.quality === "P")
        push("TN4.SUSP.AVOIDED", `${vertical(i, t).simple}-4`);
      else
        push("TN4.OFFBEAT.UNUSABLE", `${pitchName(a)} is neither a chord tone nor an anticipation`);
    } else if (i > 0 && prev !== null && prev.tones[prev.tones.length - 1] === null)
      push("TN4.ANTICIPATION.CHAIN", "anticipations on successive beats");
  }

  // ---- the leading tone and the seventh resolve (pp.13-14, p.21) ---------------------------
  if (nxt !== null) {
    const tonic = TONIC[key.mode];
    for (const voice of ["cf", "cp"] as const) {
      let p: Pitch;
      let q: Pitch;
      let role: Role | null;
      let tiedSeventh = false;
      if (voice === "cf") {
        p = c;
        q = cf[i + 1] as Pitch;
        role = roleOf(cur.reading.chord, key, c);
      } else {
        let jj = -1;
        cur.tones.forEach((t, x) => {
          if (t !== null) jj = x;
        });
        p = b[jj] as Pitch;
        role = cur.tones[jj] ?? null;
        const nb = beats[i + 1] as Pitch[];
        if (jj < b.length - 1) q = b[jj + 1] as Pitch;
        else if (nb.length === 2 && nxt.tones[0] === null) q = nb[1] as Pitch;
        else q = nb.length === 1 ? (nb[0] as Pitch) : (nb[0] as Pitch);
        tiedSeventh = b.length === 2 && jj === 0 && role === "7";
      }
      if (role === null || tiedSeventh) continue;
      const rise = midi(q) - midi(p);
      if (
        DOMINANTS.has(cur.reading.chord.name) &&
        [tonic, "vi", "VI"].includes(nxt.reading.chord.name) &&
        isLeadingTone(key, p) &&
        !(isTonic(key, q) && rise > 0 && rise <= 2)
      )
        push("TN.LT.RESOLUTION", `${pitchName(p)} to ${pitchName(q)}`);
      if (cur.reading.chord.seventh && role === "7") {
        const iv = melodic(p, q);
        if (!(iv.direction < 0 && iv.size === 2))
          push("TN.SEVENTH.RESOLUTION", `${pitchName(p)} to ${pitchName(q)}`);
      }
    }
  }
  return out;
}

const WEIGHT: Readonly<Record<Severity, number>> = {
  error: 1e6,
  warning: 1e4,
  suggestion: 1e2,
  info: 1,
};

/** Viterbi over pairs of beat readings, as tools/tn4_reference.py best_path does. */
function bestPath(
  ctx: Ctx,
  cands: readonly (readonly (BeatReading | null)[])[],
): (BeatReading | null)[] {
  const n = cands.length;
  const score = (window: Map<number, BeatReading | null>, i: number) => {
    const path: (BeatReading | null)[] = Array.from({ length: n }, () => null);
    for (const [x, r] of window) path[x] = r;
    return beatRules(ctx, path, i).reduce((s, f) => s + WEIGHT[f.severity], 0);
  };
  type State = {
    a: BeatReading | null;
    b: BeatReading | null;
    cost: number;
    path: (BeatReading | null)[];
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
    const bIndex = new Map<BeatReading | null, number>();
    (cands[i - 1] ?? []).forEach((c, k) => bIndex.set(c, k));
    for (const s of states.values()) {
      const row: readonly (BeatReading | null)[] = i < n ? (cands[i] ?? []) : [null];
      row.forEach((c, k) => {
        const window = new Map<number, BeatReading | null>();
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

/** Kennan's fourth-species rules by id, with the cases a profile must give a severity. */
export const SYNC_RULES: Readonly<Record<string, readonly string[] | null>> = {
  "TN4.TIE.UNUSABLE": null,
  "TN4.OFFBEAT.UNUSABLE": null,
  "TN4.SUSP.AVOIDED": null,
  "TN4.SUSP.FOUR_FIVE": null,
  "TN4.SUSP.MINOR_NINTH": null,
  "TN4.RETARDATION": ["bass", "upper"],
  "TN4.ANTICIPATION.CHAIN": null,
  "TN4.PARALLEL": null,
  // the score model only: a note struck on the beat instead of tied over (F4.SHAPE)
  "TN4.TIE.BROKEN": null,
};

/** The severities of docs/rulebook-tonal-fourth.md (and tools/tn4_reference.py). */
export const SYNC_SEVERITIES: Readonly<
  Record<string, Severity | Readonly<Record<string, Severity>>>
> = {
  "TN4.TIE.UNUSABLE": "error",
  "TN4.OFFBEAT.UNUSABLE": "error",
  "TN4.SUSP.AVOIDED": "error",
  "TN4.SUSP.FOUR_FIVE": "warning",
  "TN4.SUSP.MINOR_NINTH": "suggestion",
  "TN4.RETARDATION": { bass: "warning", upper: "suggestion" },
  "TN4.ANTICIPATION.CHAIN": "suggestion",
  "TN4.PARALLEL": "error",
  "TN4.TIE.BROKEN": "error",
};
