/**
 * Modulating 1:1 exercises (docs/rulebook-tonal-modulation.md): every beat is read in one key of
 * the exercise's key plan, in order, and the reading moves on through a pivot (a chord diatonic
 * in both keys, "I=IV") or directly (TN.MOD.PIVOT). Each key reached is confirmed by a cadence
 * (TN.MOD.CADENCE) and by a note the key before lacks (TN.MOD.CONFIRM). Everything else is
 * rules.ts with chromatic=true, judged in each beat's key. Mirrors tools/tnm_reference.py
 * exactly, ties included, because the differential test compares the two.
 */
import { melodic } from "../../music/intervals";
import { midi, pitchName, type Pitch } from "../../music/pitch";
import type { Severity } from "../types";
import {
  label,
  matchesPin,
  readings,
  TONIC,
  transPref,
  VOCAB,
  type Chord,
  type Reading,
} from "./harmony";
import { degreeOf, inKey, type Key } from "./key";
import { practiceCases } from "./practice";
import {
  analyseTonal,
  chromaticSemitone,
  crossRelations,
  harmonyAt,
  isStrong,
  verticalFindings,
  type SeverityOf,
  type TonalFinding,
  type TonalInput,
} from "./rules";

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const WEIGHT: Readonly<Record<Severity, number>> = {
  error: 1e6,
  warning: 1e4,
  suggestion: 1e2,
  info: 1,
};
/** Preference costs of the key reading (rulebook §2): below a suggestion, above chord preferences. */
const REGION_COST = 2.0;
const FOREIGN_COST = 20.0;

/** The rules judged per beat in that beat's key, not by the one-key pass. */
const KEYED = new Set([
  "TN.CHROM.SPELLING",
  "TN.VERT.DISSONANT",
  "TN.CHROM.UNEXPLAINED",
  "TN.HARM.NO_CHORD",
  "TN.VERT.DOUBLED_LT",
  "TN.VERT.OCTAVE",
  "TN.VERT.FIFTH",
  "TN.PERFECT.DIM_TO_PERFECT",
  "TN.CROSSING",
  "TN.MINOR.SIX_SEVEN",
  "TN.CROSS_RELATION",
  "TN.KEY.CHROMATIC",
]);

const mod12 = (x: number) => ((x % 12) + 12) % 12;

/** "C", "G", "a" (minor in lower case), "F♯": the key's short name, as in an analysis. */
export function keyShort(k: Key): string {
  const acc = k.alter === 1 ? "♯" : k.alter === -1 ? "♭" : "";
  return (k.mode === "major" ? k.tonic : k.tonic.toLowerCase()) + acc;
}

/** The key's pitch classes, the minor with its raised sixth and seventh (Workbook p.6). */
export function scalePcs(k: Key): Set<number> {
  const sc = k.mode === "major" ? MAJOR : MINOR;
  const out = new Set(sc.map((x) => mod12(k.pc + x)));
  if (k.mode === "minor") {
    out.add(mod12(k.pc + 9));
    out.add(mod12(k.pc + 11));
  }
  return out;
}

/** Sharps (+) or flats (−) in the key's signature. */
export function signature(k: Key): number {
  const letters = "CDEFGAB";
  const majorPc = k.mode === "major" ? k.pc : mod12(k.pc + 3);
  const letter =
    k.mode === "major" ? k.tonic : (letters[(letters.indexOf(k.tonic) + 2) % 7] as string);
  const base = ({ C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, F: -1 } as Record<string, number>)[
    letter
  ] as number;
  const naturalPc = [0, 2, 4, 5, 7, 9, 11][letters.indexOf(letter)] as number;
  const alter = mod12(majorPc - naturalPc + 6) - 6;
  return base + 7 * alter;
}

/** Kennan p.54, pp.138-139: signatures at most one sharp or flat apart. */
export const closelyRelated = (a: Key, b: Key): boolean =>
  Math.abs(signature(a) - signature(b)) <= 1 &&
  !(a.pc === b.pc && a.mode === b.mode && a.tonic === b.tonic);

export function chordPcs(key: Key, ch: Chord): string {
  const sc = key.mode === "major" ? MAJOR : MINOR;
  const pcs = ch.members.map(([, d, diff]) => mod12(key.pc + (sc[d] as number) + diff));
  const root = ch.members.find(([r]) => r === "R") as readonly [string, number, number];
  const rootPc = mod12(key.pc + (sc[root[1]] as number) + root[2]);
  return `${[...new Set(pcs)].sort((a, b) => a - b).join(",")}|${rootPc}`;
}

/** One reading of one beat: in key plan[region]; a pivot also has its reading in the next key. */
export interface KeyedReading {
  readonly region: number;
  readonly reading: Reading | null;
  readonly pivot: Reading | null;
}

const ahead = (c: KeyedReading) => c.region + (c.pivot ? 1 : 0);
const prefOf = (c: KeyedReading) => {
  if (c.reading === null) return 0;
  const p = c.pivot === null ? c.reading.pref : (c.reading.pref + c.pivot.pref) / 2;
  return p + REGION_COST * ahead(c);
};

/** "I=IV" for a pivot, else the reading's numeral; "?" without a reading. */
export const keyedLabel = (c: KeyedReading): string =>
  c.reading === null ? "?" : c.pivot ? `${label(c.reading)}=${label(c.pivot)}` : label(c.reading);

/** Does a pin fit? "X=Y" asks for a pivot; a plain pin matches either reading. */
export function fitsPin(pin: string, c: KeyedReading): boolean {
  const eq = pin.indexOf("=");
  if (eq >= 0)
    return (
      c.pivot !== null &&
      c.reading !== null &&
      matchesPin(c.reading, pin.slice(0, eq)) &&
      matchesPin(c.pivot, pin.slice(eq + 1))
    );
  return (
    (c.reading !== null && matchesPin(c.reading, pin)) ||
    (c.pivot !== null && matchesPin(c.pivot, pin))
  );
}

type Raw = { rule: string; detail: string; case?: string };
type Flags = readonly [boolean, boolean];

export interface ModulationInput extends Omit<TonalInput, "key"> {
  /** The key plan: the home key, then each key to reach in order. */
  plan: readonly Key[];
}

export interface ModulationResult {
  findings: TonalFinding[];
  /** The keyed reading per beat, or null until every beat is filled. */
  reading: KeyedReading[] | null;
}

/** The reading of the whole exercise and every finding (tnm_reference.analyse). */
export function analyseModulation(inp: ModulationInput, sev: SeverityOf): ModulationResult {
  const { plan, cf, cpt, cfPosition } = inp;
  const home = plan[0] as Key;
  const base = analyseTonal({ ...inp, key: home, chromatic: true, harmony: false }, (rule, k) =>
    KEYED.has(rule) ? null : sev(rule, k),
  );
  const F: TonalFinding[] = [...base.findings];
  const n = cf.length;
  const have = cf.map((p, i) => p !== null && cpt[i] !== null);
  const practice = (fs: TonalFinding[]) =>
    practiceCases(fs, sev, n, (b, name) => {
      const p = (cfPosition === "lower" ? cf : cpt)[b - 1];
      return !!p && pitchName(p) === name;
    });
  if (n === 0 || !have.every(Boolean)) return { findings: practice(F), reading: null };
  const m = new Reader(inp, sev);
  const { path, pinFindings } = m.best();
  F.push(...pinFindings);
  if (path === null) {
    const s = sev("TN.MOD.PLAN");
    if (s) F.push({ rule: "TN.MOD.PLAN", severity: s, beat: 1, detail: "" });
    return { findings: practice(F), reading: null };
  }
  F.push(...confirmedAnywhere(m, path, sev));
  return { findings: practice(F), reading: path };
}

/**
 * The findings of the reading, with Bach practice's test of a cadence (rulebook-bach-practice.md
 * §3b): a key left without Kennan's cadence, but where V, V7 or vii° reached its tonic in any
 * position on any beat, takes `TN.MOD.CADENCE` case "any_position". The reading stays Kennan's.
 */
function confirmedAnywhere(
  m: Reader,
  path: readonly KeyedReading[],
  sev: SeverityOf,
): TonalFinding[] {
  const found = m.replay(path);
  const C = "TN.MOD.CADENCE";
  const kase = sev(C, "any_position");
  if (kase === sev(C) || !found.some((f) => f.rule === C)) return found;
  const still = new Set(m.replay(path, true).flatMap((f) => (f.rule === C ? [f.beat] : [])));
  return found.flatMap((f) =>
    f.rule !== C || still.has(f.beat) ? [f] : kase ? [{ ...f, severity: kase }] : [],
  );
}

class Reader {
  readonly plan: readonly Key[];
  readonly n: number;
  readonly lower: readonly Pitch[];
  readonly upper: readonly Pitch[];
  readonly cfLower: boolean;
  readonly newPcs: Set<number>[];
  readonly local: Raw[][][];
  readonly inputs: TonalInput[];
  /** Any dominant reaching the tonic confirms a key, not only V-I in root position (replay). */
  private loose = false;
  private readonly viewCache = new Map<KeyedReading, Map<number, Reading | null>>();
  private readonly readingsCache = new Map<string, Reading[]>();

  constructor(
    readonly inp: ModulationInput,
    readonly sev: SeverityOf,
  ) {
    this.plan = inp.plan;
    this.n = inp.cf.length;
    this.cfLower = inp.cfPosition === "lower";
    const [lo, hi] = this.cfLower ? [inp.cf, inp.cpt] : [inp.cpt, inp.cf];
    this.lower = lo as readonly Pitch[];
    this.upper = hi as readonly Pitch[];
    this.newPcs = this.plan.map((k, r) => {
      if (r === 0) return new Set<number>();
      const prev = scalePcs(this.plan[r - 1] as Key);
      return new Set([...scalePcs(k)].filter((x) => !prev.has(x)));
    });
    this.inputs = this.plan.map((key) => ({
      ...inp,
      key,
      chromatic: true,
      fragment: false,
    }));
    this.local = this.plan.map((_, r) =>
      Array.from({ length: this.n }, (_, i) => this.localFindings(r, i)),
    );
  }

  readingsIn(r: number, j: number): Reading[] {
    const k = `${r},${j}`;
    let out = this.readingsCache.get(k);
    if (!out) {
      out = readings(this.plan[r] as Key, this.lower[j] as Pitch, this.upper[j] as Pitch, true);
      this.readingsCache.set(k, out);
    }
    return out;
  }

  push(out: Raw[], rule: string, detail = "", kase?: string) {
    if (this.sev(rule, kase) !== null) out.push({ rule, detail, ...(kase ? { case: kase } : {}) });
  }

  localFindings(r: number, i: number): Raw[] {
    const key = this.plan[r] as Key;
    const have = this.lower.map(() => true);
    const out: Raw[] = [];
    for (const f of verticalFindings(key, i, this.lower, this.upper, have, this.inp.strength, true))
      this.push(out, f.rule, f.detail ?? "");
    const cpt = this.cfLower ? this.upper : this.lower;
    if (i + 1 < this.n && key.mode === "minor") {
      const p = cpt[i] as Pitch;
      const q = cpt[i + 1] as Pitch;
      if (midi(p) !== midi(q) && !chromaticSemitone(p, q)) {
        const d = melodic(p, q).direction;
        const [dg, diff] = degreeOf(key, p);
        if (dg === 5 && diff === 1 && d < 0)
          this.push(out, "TN.MINOR.SIX_SEVEN", `raised 6th ${pitchName(p)} falls`);
        if (dg === 6 && diff === 0 && d > 0)
          this.push(out, "TN.MINOR.SIX_SEVEN", `lowered 7th ${pitchName(p)} rises`);
      }
    }
    const voices = [this.lower, this.upper].map((line) => line.map((p, j) => [j, j, p] as const));
    for (const [beat, detail] of crossRelations(key, voices))
      if (beat === i) this.push(out, "TN.CROSS_RELATION", detail);
    return out;
  }

  candidates(i: number): { cands: KeyedReading[]; pin: TonalFinding | null } {
    const R = this.plan.length;
    const out: KeyedReading[] = [];
    const per = this.plan.map((_, r) => this.readingsIn(r, i));
    for (let r = 0; r < R; r++) {
      const rs = per[r] as Reading[];
      if (rs.length) for (const x of rs) out.push({ region: r, reading: x, pivot: null });
      else out.push({ region: r, reading: null, pivot: null });
      if (r + 1 < R && i > 0 && i < this.n - 1) {
        const kr = this.plan[r] as Key;
        const kn = this.plan[r + 1] as Key;
        for (const a of rs) {
          if (!VOCAB[kr.mode].includes(a.chord)) continue;
          const pa = chordPcs(kr, a.chord);
          for (const b of per[r + 1] as Reading[])
            if (
              VOCAB[kn.mode].includes(b.chord) &&
              chordPcs(kn, b.chord) === pa &&
              b.chord.seventh === a.chord.seventh
            )
              out.push({ region: r, reading: a, pivot: b });
        }
      }
    }
    const pin = this.inp.pins[i];
    if (pin) {
      const keep = out.filter((c) => c.reading !== null && fitsPin(pin, c));
      if (keep.length) return { cands: keep, pin: null };
      const s = this.sev("TN.HARM.PIN");
      return {
        cands: out,
        pin: s
          ? {
              rule: "TN.HARM.PIN",
              severity: s,
              beat: i + 1,
              detail: `${pin} does not fit ${pitchName(this.lower[i] as Pitch)}-${pitchName(this.upper[i] as Pitch)}`,
            }
          : null,
      };
    }
    return { cands: out, pin: null };
  }

  /** Beat j's reading as heard in key plan[r] (null: no reading there). */
  view(c: KeyedReading | null, r: number, j: number): Reading | null {
    if (c === null || c.reading === null) return null;
    if (c.region === r) return c.reading;
    if (c.pivot !== null && c.region + 1 === r) return c.pivot;
    let byR = this.viewCache.get(c);
    if (!byR) {
      byR = new Map();
      this.viewCache.set(c, byR);
    }
    if (!byR.has(r)) {
      const own = c.pivot !== null && ahead(c) !== c.region ? c.pivot : c.reading;
      const target = chordPcs(this.plan[ahead(c)] as Key, own.chord);
      let best: Reading | null = null;
      for (const x of this.readingsIn(r, j))
        if (
          chordPcs(this.plan[r] as Key, x.chord) === target &&
          x.chord.seventh === own.chord.seventh &&
          (best === null || x.pref < best.pref)
        )
          best = x;
      byR.set(r, best);
    }
    return byR.get(r) ?? null;
  }

  localCost(c: KeyedReading, i: number): Raw[] {
    const mine = this.local[c.region]?.[i] as Raw[];
    if (c.pivot === null) return mine;
    // a pivot is diatonic in both keys: a finding counts only if both keys have it
    const both = new Set(mine.map((f) => f.rule));
    return (this.local[c.region + 1]?.[i] as Raw[]).filter((f) => both.has(f.rule));
  }

  foreign(c: KeyedReading, i: number): number {
    if (c.pivot !== null) return 0;
    const r = c.region;
    const R = this.plan.length;
    const pcs = new Set<number>();
    if (r + 1 < R) for (const x of this.newPcs[r + 1] as Set<number>) pcs.add(x);
    if (r > 0) {
      const mine = scalePcs(this.plan[r] as Key);
      for (const x of scalePcs(this.plan[r - 1] as Key)) if (!mine.has(x)) pcs.add(x);
    }
    let out = [this.lower[i], this.upper[i]].filter((p) => pcs.has(mod12(midi(p as Pitch)))).length;
    const key = this.plan[r] as Key;
    if (c.reading !== null && !VOCAB[key.mode].includes(c.reading.chord)) {
      for (const k of [r - 1, r + 1])
        if (
          k >= 0 &&
          k < R &&
          readings(this.plan[k] as Key, this.lower[i] as Pitch, this.upper[i] as Pitch).some((x) =>
            VOCAB[(this.plan[k] as Key).mode].includes(x.chord),
          )
        ) {
          out += 1;
          break;
        }
    }
    return out;
  }

  soundsNew(r: number, j: number): boolean {
    const s = this.newPcs[r] as Set<number>;
    return [this.lower[j], this.upper[j]].some((p) => s.has(mod12(midi(p as Pitch))));
  }

  cadence(r: number, x: Reading | null, y: Reading | null, j: number): boolean {
    if (this.loose)
      return (
        x !== null &&
        y !== null &&
        (x.chord.name === "V" || x.chord.name === "vii°") &&
        y.chord.name === TONIC[(this.plan[r] as Key).mode]
      );
    return (
      x !== null &&
      y !== null &&
      x.chord.name === "V" &&
      x.bass === "R" &&
      y.chord.name === TONIC[(this.plan[r] as Key).mode] &&
      y.bass === "R" &&
      isStrong(this.inp.strength[j])
    );
  }

  /** Findings of beat i-1 (b) and of the move b → c; null where the move is not allowed. */
  step(
    a: KeyedReading | null,
    b: KeyedReading,
    c: KeyedReading | null,
    i: number,
    flags: Flags,
  ): { f: (Raw & { beat: number })[]; flags: Flags } | null {
    const R = this.plan.length;
    const n = this.n;
    const out: (Raw & { beat: number })[] = [];
    const add = (rule: string, beat: number, detail: string) => {
      if (this.sev(rule) !== null) out.push({ rule, beat, detail });
    };
    const [cad, conf] = flags;
    if (c === null) {
      if (b.region !== R - 1 || b.pivot !== null) return null;
    } else {
      if (b.pivot !== null && c.region !== b.region + 1) return null;
      if (b.pivot === null && c.region !== b.region && c.region !== b.region + 1) return null;
    }
    const r0 = ahead(b);
    const prev = a !== null ? this.view(a, r0, i - 2) : null;
    const nxt = c !== null ? this.view(c, r0, i) : null;
    const cur = this.view(b, r0, i - 1);
    for (const f of harmonyAt(
      this.inputs[r0] as TonalInput,
      this.lower,
      this.upper,
      this.sev,
      i - 1,
      prev,
      cur,
      nxt,
    ))
      out.push({
        rule: f.rule,
        beat: i - 1,
        detail: f.detail,
        ...(f.case ? { case: f.case } : {}),
      });
    const name = (r: number) => keyShort(this.plan[r] as Key);
    if (c === null) {
      if (R > 1 && (this.newPcs[R - 1] as Set<number>).size && !conf)
        add("TN.MOD.CONFIRM", n - 1, `no note of ${name(R - 1)} outside ${name(R - 2)}`);
      return { f: out, flags };
    }
    if (c.region === b.region) {
      const r = c.region;
      const x = this.view(b, r, i - 1);
      const y = this.view(c, r, i);
      const newCad = r > 0 && r < R - 1 && !cad && this.cadence(r, x, y, i);
      const conf2 = conf || this.soundsNew(r, i);
      if (newCad && (this.newPcs[r] as Set<number>).size && !conf2)
        add("TN.MOD.CONFIRM", i, `no note of ${name(r)} outside ${name(r - 1)} before the cadence`);
      const cad2 = cad || newCad;
      if (c.pivot !== null && r > 0 && !cad2)
        add("TN.MOD.CADENCE", i, `${name(r)} is left without a cadence`);
      return { f: out, flags: [cad2, conf2] };
    }
    const r = c.region;
    if (b.pivot === null) {
      add("TN.MOD.PIVOT", i, `${name(r - 1)} to ${name(r)} with no chord in common`);
      if (r - 1 > 0 && !cad) add("TN.MOD.CADENCE", i, `${name(r - 1)} is left without a cadence`);
    }
    const x = this.view(b, r, i - 1);
    const y = this.view(c, r, i);
    const newCad = r > 0 && r < R - 1 && this.cadence(r, x, y, i);
    const conf2 = this.soundsNew(r, i);
    if (newCad && (this.newPcs[r] as Set<number>).size && !conf2)
      add("TN.MOD.CONFIRM", i, `no note of ${name(r)} outside ${name(r - 1)} before the cadence`);
    if (c.pivot !== null && !newCad && r > 0)
      add("TN.MOD.CADENCE", i, `${name(r)} is left without a cadence`);
    return { f: out, flags: [newCad, conf2] };
  }

  best(): { path: KeyedReading[] | null; pinFindings: TonalFinding[] } {
    const n = this.n;
    const cands: KeyedReading[][] = [];
    const pinFindings: TonalFinding[] = [];
    for (let i = 0; i < n; i++) {
      const { cands: cs, pin } = this.candidates(i);
      cands.push(cs);
      if (pin) pinFindings.push(pin);
    }
    const costOf = (fs: readonly { rule: string; case?: string }[]) =>
      fs.reduce((s, f) => s + WEIGHT[this.sev(f.rule, f.case) as Severity], 0);
    const own = (c: KeyedReading, i: number) =>
      prefOf(c) + FOREIGN_COST * this.foreign(c, i) + costOf(this.localCost(c, i));
    type State = {
      a: KeyedReading | null;
      b: KeyedReading;
      fl: Flags;
      cost: number;
      path: KeyedReading[];
    };
    const idx = (row: readonly KeyedReading[], c: KeyedReading | null) =>
      c === null ? "x" : String(row.indexOf(c));
    let states = new Map<string, State>();
    for (const c of cands[0] as KeyedReading[])
      if (c.region === 0 && c.pivot === null)
        states.set(`x,${idx(cands[0] as KeyedReading[], c)},00`, {
          a: null,
          b: c,
          fl: [false, false],
          cost: own(c, 0) + transPref(null, this.view(c, 0, 0)),
          path: [c],
        });
    for (let i = 1; i <= n; i++) {
      const next = new Map<string, State>();
      const prevRow = cands[i - 1] as KeyedReading[];
      const row: (KeyedReading | null)[] = i < n ? (cands[i] as KeyedReading[]) : [null];
      for (const s of states.values()) {
        for (const c of row) {
          const st = this.step(s.a, s.b, c, i, s.fl);
          if (st === null) continue;
          let total = s.cost + costOf(st.f);
          if (c !== null) {
            const rv = ahead(c);
            total += own(c, i) + transPref(this.view(s.b, rv, i - 1), this.view(c, rv, i));
          }
          const key = `${idx(prevRow, s.b)},${c === null ? "end" : idx(row as KeyedReading[], c)},${st.flags[0] ? 1 : 0}${st.flags[1] ? 1 : 0}`;
          const old = next.get(key);
          if (!old || total < old.cost - 1e-9)
            next.set(key, {
              a: s.b,
              b: c ?? s.b,
              fl: st.flags,
              cost: total,
              path: c !== null ? [...s.path, c] : s.path,
            });
        }
      }
      states = next;
    }
    let best: State | null = null;
    for (const s of states.values()) if (!best || s.cost < best.cost) best = s;
    return { path: best ? best.path : null, pinFindings };
  }

  /** The findings of a reading; `loose`: with Bach practice's test of a cadence. */
  replay(path: readonly KeyedReading[], loose = false): TonalFinding[] {
    this.loose = loose;
    const out: TonalFinding[] = [];
    const push = (f: Raw, beat: number) => {
      const s = this.sev(f.rule, f.case);
      if (s)
        out.push({
          rule: f.rule,
          severity: s,
          beat: beat + 1,
          detail: f.detail,
          ...(f.case ? { case: f.case } : {}),
        });
    };
    path.forEach((c, i) => {
      for (const f of this.localCost(c, i)) {
        if (f.rule === "TN.MINOR.SIX_SEVEN") {
          const rd = this.view(c, ahead(c), i);
          const key = this.plan[ahead(c)] as Key;
          if (rd !== null && !VOCAB[key.mode].includes(rd.chord)) continue;
        }
        push(f, i);
      }
    });
    let fl: Flags = [false, false];
    for (let i = 1; i <= this.n; i++) {
      const a = i >= 2 ? (path[i - 2] as KeyedReading) : null;
      const c = i < this.n ? (path[i] as KeyedReading) : null;
      const st = this.step(a, path[i - 1] as KeyedReading, c, i, fl);
      if (st === null) break;
      for (const f of st.f) push(f, f.beat);
      fl = st.flags;
    }
    this.loose = false;
    return out;
  }
}

/** Is the note in the key (re-exported for the library's checks). */
export { inKey };
