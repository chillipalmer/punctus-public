/**
 * Three-voice note-against-note on plain pitch lists (rulebook-three-voice.md). Mirrors
 * tools/t3_reference.py, ties included, because the differential test compares the two.
 *
 * Voices are the written parts upper, middle and lower; one of them is the cantus. The line
 * rules are the two-voice ones (the ordinary rule table, each added voice against the cantus);
 * the rules between voices are new here. Modal exercises follow Fux (Gradus Part II ch.1), tonal
 * ones Kennan (ch.11), whose chord is now read from three notes.
 */
import {
  classify,
  interval,
  intervalName,
  melodic,
  motion,
  perfectClass,
  type Interval,
} from "../../music/intervals";
import { midi, parsePitch, pitch, pitchName, type Pitch, type Step } from "../../music/pitch";
import type { AnalysisContext } from "../context";
import type { Params } from "../params";
import type { ResolvedProfile } from "../profiles";
import { RULES } from "../rules";
import { CADENTIAL_RAISE } from "../rules/util";
import type { Severity } from "../types";
import {
  bestReading,
  figureOf,
  parseLabel,
  roleOf,
  TONIC,
  VOCAB,
  type HarmonyFinding,
  type Reading,
  type Role,
} from "../tonal/harmony";
import { degreeOf, inKey, isLeadingTone, isTonic, type Key } from "../tonal/key";
import { freeLeadingTone, harmonyCases } from "../tonal/practice";
import { harmonyAt, leapCase, type SeverityOf, type Strength } from "../tonal/rules";
import { HARMONIC_BASS_OFF, rangesOf, type Params3, type Sev, type Voice3 } from "./params";

export const VOICES: readonly Voice3[] = ["upper", "middle", "lower"];
/** Every pair of voices, lower-indexed voice first as the reference checker lists them. */
export const PAIRS: readonly (readonly [Voice3, Voice3])[] = [
  ["middle", "upper"],
  ["lower", "upper"],
  ["lower", "middle"],
];
const ORDER: Record<Voice3, number> = { lower: 0, middle: 1, upper: 2 };

export type Lines = Readonly<Record<Voice3, readonly (Pitch | null)[]>>;

export interface Finding3 {
  rule: string;
  severity: Severity;
  /** 1-based bar (modal) or beat (tonal). */
  at: number;
  /** "", a voice ("middle") or a pair ("lower-upper"). */
  voices: string;
  detail: string;
  case?: string;
  /** A line rule's last bar, where it spans more than one. */
  end?: number;
  /** Species 2-5: a motion's first bar (1-based); `at` is the bar it arrives in. */
  from?: number;
  /** Species 2-5: the moving voice's notes the finding is about, as (bar, eighth in the bar). */
  marks?: readonly { bar: number; pos: number }[];
}

/** Voices sorted low to high by pitch; ties keep the written order lower, middle, upper. */
export function sounding(chord: Readonly<Record<Voice3, Pitch>>): [Voice3, Pitch][] {
  return VOICES.map((v) => [v, chord[v]] as [Voice3, Pitch]).sort(
    (a, b) => midi(a[1]) - midi(b[1]) || ORDER[a[0]] - ORDER[b[0]],
  );
}

/** "lower-upper", "middle-upper", "lower-middle". */
export const pairName = (a: Voice3, b: Voice3): string =>
  [a, b].sort((x, y) => VOICES.indexOf(y) - VOICES.indexOf(x)).join("-");

const name = (iv: Interval) => intervalName(iv);
const isTritone = (iv: Interval) =>
  (iv.simple === 4 || iv.simple === 5) && (iv.quality === "A" || iv.quality === "d");
const chordAt = (lines: Lines, i: number): Record<Voice3, Pitch> | null => {
  const u = lines.upper[i];
  const m = lines.middle[i];
  const l = lines.lower[i];
  return u && m && l ? { upper: u, middle: m, lower: l } : null;
};

type Add = (
  rule: string,
  sev: Sev | null,
  at: number,
  voices?: string,
  detail?: string,
  kase?: string,
  end?: number,
) => void;

function collector(): { F: Finding3[]; add: Add } {
  const F: Finding3[] = [];
  const add: Add = (rule, sev, at, voices = "", detail = "", kase, end) => {
    if (sev && sev !== "off")
      F.push({
        rule,
        severity: sev,
        at,
        voices,
        detail,
        ...(kase ? { case: kase } : {}),
        ...(end !== undefined && end > at ? { end } : {}),
      });
  };
  return { F, add };
}

/** Rules between successive verticals, for each pair of voices. */
function progressionRules(lines: Lines, n: number, p: Params3, add: Add, tonal: boolean) {
  for (let i = 0; i + 1 < n; i++) {
    const cur = chordAt(lines, i);
    const nxt = chordAt(lines, i + 1);
    if (!cur || !nxt) continue;
    const snd = sounding(nxt).map(([v]) => v);
    const outer = new Set([snd[0], snd[2]]);
    const upper = new Set([snd[1], snd[2]]);
    for (const [a, b] of PAIRS) {
      const [x1, y1, x2, y2] = [cur[a], cur[b], nxt[a], nxt[b]];
      const iv1 = interval(x1, y1);
      const iv2 = interval(x2, y2);
      const mo = motion(x1, y1, x2, y2);
      const pc1 = perfectClass(iv1);
      const pc2 = perfectClass(iv2);
      const pn = pairName(a, b);
      const isOuter = outer.has(a) && outer.has(b);
      const isUpper = upper.has(a) && upper.has(b);
      const dimFifth = iv2.simple === 5 && iv2.quality === "d" && isUpper && !tonal;
      if ((pc2 || dimFifth) && (mo === "similar" || mo === "parallel")) {
        if (pc2 && pc1 === pc2)
          add("T3.PERFECT.PARALLEL", "error", i + 1, pn, `${name(iv1)}->${name(iv2)}`);
        else if (dimFifth && iv1.simple === 5) {
          // P5 -> d5 by similar motion: not a hidden fifth
        } else if (tonal && iv1.simple === 5 && iv1.quality === "d") {
          // d5 -> P5: TN.PERFECT.DIM_TO_PERFECT judges it (Kennan p.158)
        } else {
          let sev: Sev = isOuter ? p.direct_outer : isUpper ? p.direct_upper : p.direct_inner;
          if (tonal && isOuter) {
            // Kennan p.21 Ex.4d: an octave reached with the upper voice by step and the lower by leap
            const yHigh = midi(y2) >= midi(x2);
            const [hiLine, hiNext] = yHigh ? [y1, y2] : [x1, x2];
            const [loLine, loNext] = yHigh ? [x1, x2] : [y1, y2];
            if (
              iv2.simple === 8 &&
              interval(hiLine, hiNext).size === 2 &&
              interval(loLine, loNext).size > 2
            )
              sev = "off";
          }
          if (i + 2 === n && p.direct_final_free && !tonal) sev = "off";
          const where = isOuter ? "outer" : isUpper ? "upper" : "inner";
          add("T3.PERFECT.DIRECT", sev, i + 1, pn, `${where} ${name(iv1)}->${name(iv2)}`);
        }
      }
      if (pc2 && pc1 === pc2 && mo === "contrary")
        add("T3.PERFECT.CONTRARY", p.perfect_contrary, i + 1, pn, `${name(iv1)}->${name(iv2)}`);
      // a chromatic cross relation between two voices (Fux p.39)
      for (const [s, t] of [
        [x1, y2],
        [y1, x2],
      ] as const)
        if (s.step === t.step && s.alter !== t.alter)
          add("T3.CROSS_RELATION", "error", i + 1, pn, `${pitchName(s)}/${pitchName(t)}`);
      // overlap: a voice passes where its neighbour just was (adjacent written voices only)
      if (p.overlap !== "off" && !(a === "lower" && b === "upper")) {
        if (
          midi(x1) < midi(y1) &&
          midi(x2) < midi(y2) &&
          (midi(x2) > midi(y1) || midi(y2) < midi(x1))
        )
          add("T3.OVERLAP", p.overlap, i + 1, pn);
      }
    }
  }
}

/** The progression rules alone, for the solver's look at two chords (solve.ts). */
export function progressionFindings(
  lines: Lines,
  n: number,
  p: Params3,
  tonal: boolean,
): Finding3[] {
  const { F, add } = collector();
  progressionRules(lines, n, p, add, tonal);
  return F;
}

function crossingRules(lines: Lines, n: number, p: Params3, add: Add) {
  if (p.crossing === "off") return;
  for (let i = 0; i < n; i++)
    for (const [a, b] of [
      ["middle", "upper"],
      ["lower", "middle"],
    ] as const) {
      const x = lines[a][i];
      const y = lines[b][i];
      if (x && y && midi(x) > midi(y)) add("T3.CROSSING", p.crossing, i + 1, pairName(a, b));
    }
}

function spacingRules(lines: Lines, n: number, p: Params3, add: Add) {
  if (p.upper_spacing === "off") return;
  let run = 0;
  for (let i = 0; i <= n; i++) {
    let wide = false;
    const c = i < n ? chordAt(lines, i) : null;
    if (c) {
      const s = sounding(c);
      wide = midi(s[2]?.[1] as Pitch) - midi(s[1]?.[1] as Pitch) > 12;
    }
    if (wide) run++;
    else {
      if (run > p.upper_spacing_beats)
        add("T3.SPACING.UPPER", p.upper_spacing, i - run + 1, "", `${run} in a row`);
      run = 0;
    }
  }
}

function rangeRules(lines: Lines, added: readonly Voice3[], p: Params3, add: Add) {
  if (p.range_sev === "off") return;
  for (const { voice, low, high } of rangesOf(p)) {
    if (!added.includes(voice)) continue;
    const lo = midi(parsePitch(low));
    const hi = midi(parsePitch(high));
    lines[voice].forEach((x, i) => {
      if (x && !(lo <= midi(x) && midi(x) <= hi))
        add("TN3.RANGE", p.range_sev, i + 1, voice, `${pitchName(x)} outside ${low}-${high}`);
    });
  }
}

// --------------------------------------------------------------------------
// The two-voice line rules, each added voice against the cantus
// --------------------------------------------------------------------------

interface LineFinding {
  rule: string;
  severity: Severity;
  bar: number;
  end: number;
  detail: string;
  case?: string;
}

/**
 * The two-voice rules of the ordinary table whose id starts with one of `prefixes`, on one added
 * voice and the cantus (fs_reference.analyse), with the profile's settings and `line` on top.
 */
export function lineFindings(
  final: Step,
  cf: readonly (Pitch | null)[],
  line: readonly (Pitch | null)[],
  cfPosition: "lower" | "upper",
  complete: boolean,
  profile: ResolvedProfile,
  lineParams: Partial<Params>,
  prefixes: readonly string[],
): LineFinding[] {
  const n = cf.length;
  const [lower, upper] = cfPosition === "lower" ? [cf, line] : [line, cf];
  const have = cf.map((x, i) => x !== null && line[i] !== null);
  const ctx = {
    kind: "counterpoint",
    n,
    final,
    cfPosition,
    fragment: !complete,
    complete,
    cf,
    cpt: line,
    lower,
    upper,
    have,
    ivs: have.map((h, i) => (h ? interval(lower[i] as Pitch, upper[i] as Pitch) : null)),
    line,
    notes: line.flatMap((x, i) => (x ? [[i, x] as const] : [])),
    ltPc: (((midi(pitch(final, 0, 4)) - 1) % 12) + 12) % 12,
    lessonConstraints: [],
  } as unknown as AnalysisContext;
  const params = { ...profile.params, ...lineParams } as Params;
  const out: LineFinding[] = [];
  for (const rule of RULES) {
    if (!prefixes.some((x) => rule.id.startsWith(x)) || rule.origin === "lesson") continue;
    const s = profile.rules[rule.id];
    if (!s?.enabled || !rule.scope.includes("counterpoint")) continue;
    if (rule.applies && !rule.applies(ctx)) continue;
    if (rule.deferred?.(ctx) != null) continue;
    for (const raw of rule.evaluate(ctx, params, profile.rules)) {
      let sev: string | undefined;
      if (raw.severity !== undefined) sev = raw.severity;
      else if (raw.case !== undefined) sev = s.cases?.[raw.case];
      else sev = s.severity;
      if (!sev || sev === "off") continue;
      out.push({
        rule: rule.id,
        severity: sev as Severity,
        bar: raw.bars[0],
        end: raw.bars[1],
        detail: String(raw.detail ?? ""),
        ...(raw.case === undefined ? {} : { case: raw.case }),
      });
    }
  }
  return out;
}

// --------------------------------------------------------------------------
// Modal (Fux)
// --------------------------------------------------------------------------

/** Between the upper voices the fourth is consonant (Kennan p.157; Fux p.71 counts from the bass). */
const dissonantUpper = (iv: Interval) => (iv.simple === 2 || iv.simple === 7) && iv.size !== 1;

/** Fux's harmonic triad (p.71), the sixth counted as equal to the fifth (Mann n.3 p.72). */
export function hasFullTriad(bass: Pitch, mid: Pitch, top: Pitch): boolean {
  const pcs = new Set([bass, mid, top].map((x) => ((midi(x) % 12) + 12) % 12));
  if (pcs.size < 3) return false;
  const sims = new Set([mid, top].map((x) => interval(bass, x).simple));
  return sims.has(3) && (sims.has(5) || sims.has(6));
}

/** One voice steps down to the final and the other up to it, from a third or a sixth. */
export function clausula(a1: Pitch, b1: Pitch, a2: Pitch, b2: Pitch, finalPc: number): boolean {
  const pc = (x: Pitch) => ((midi(x) % 12) + 12) % 12;
  if (pc(a2) !== finalPc || pc(b2) !== finalPc) return false;
  const da = midi(a2) - midi(a1);
  const db = midi(b2) - midi(b1);
  if (!(interval(a1, a2).size === 2 && interval(b1, b2).size === 2 && da * db < 0)) return false;
  const iv1 = interval(a1, b1);
  return (iv1.simple === 3 || iv1.simple === 6) && classify(iv1) === "imperfect";
}

export const LINE_KEEP_MODAL = ["MEL.", "CP1.MODE."];

/** Fux's three-voice first species. `profile` gives the two-voice line rules their settings. */
export function analyseModal3(
  final: Step,
  lines: Lines,
  cf: Voice3,
  p: Params3,
  profile: ResolvedProfile,
  fragment = false,
): Finding3[] {
  const { F, add } = collector();
  const n = lines[cf].length;
  const added = VOICES.filter((v) => v !== cf);
  const complete = VOICES.every((v) => lines[v].every((x) => x !== null)) && !fragment;
  const finalPc = ((midi(pitch(final, 0, 4)) % 12) + 12) % 12;

  // each added voice as a line: the two-voice melodic rules
  for (const v of added) {
    const found = lineFindings(
      final,
      lines[cf],
      lines[v],
      v !== "lower" ? "lower" : "upper",
      complete,
      profile,
      p.line,
      LINE_KEEP_MODAL,
    );
    for (const f of found) {
      let sev: Sev = f.severity;
      if (f.rule.startsWith("MEL.REPEAT")) {
        if (p.repeat === "off") continue;
        sev = p.repeat;
      }
      const relax = p.line_relax[f.rule];
      if (relax && sev !== "error") sev = relax;
      if (f.rule === "CP1.MODE.FICTA_NONCADENTIAL") {
        // musica ficta that avoids a tritone against another voice (Fux Figs.113-114 bar 11)
        const i = f.bar - 1;
        const x = lines[v][i] as Pitch;
        const nat = pitch(x.step, 0, x.octave);
        const others = VOICES.filter((o) => o !== v).flatMap((o) => {
          const y = lines[o][i];
          return y ? [y] : [];
        });
        if (others.some((o) => isTritone(interval(nat, o)))) continue;
        if (complete && f.bar === n) {
          // the raised third of the final chord (Fux pp.81-82): T3.CLOSE.MAJOR_THIRD judges it
          const c = chordAt(lines, n - 1) as Record<Voice3, Pitch>;
          const bass = sounding(c)[0]?.[1] as Pitch;
          if (interval(bass, lines[v][n - 1] as Pitch).simple === 3) continue;
        }
      }
      add(f.rule, sev, f.bar, v, f.detail, undefined, f.end);
    }
  }

  // verticals
  let full = 0;
  let interior = 0;
  for (let i = 0; i < n; i++) {
    const chord = chordAt(lines, i);
    if (!chord) continue;
    const s = sounding(chord);
    const [[bv, bass], [mv, mid], [tv, top]] = s as [
      [Voice3, Pitch],
      [Voice3, Pitch],
      [Voice3, Pitch],
    ];
    for (const [v, x] of [
      [mv, mid],
      [tv, top],
    ] as const) {
      const iv = interval(bass, x);
      if (classify(iv) === "dissonant")
        add("T3.VERT.DISSONANT", "error", i + 1, pairName(bv, v), name(iv));
    }
    const up = interval(mid, top);
    if (dissonantUpper(up)) add("T3.VERT.DISSONANT", "error", i + 1, pairName(mv, tv), name(up));
    else if (isTritone(up))
      add("T3.VERT.UPPER_TRITONE", p.upper_tritone, i + 1, pairName(mv, tv), name(up));
    if ((0 < i && i < n - 1) || fragment) {
      for (const [a, b] of PAIRS)
        if (midi(chord[a]) === midi(chord[b]))
          add("T3.VERT.UNISON", p.unison, i + 1, pairName(a, b));
      interior++;
      if (hasFullTriad(bass, mid, top)) full++;
    }
  }
  if (complete && interior && full / interior < p.triad_share)
    add("T3.TRIAD.SHARE", p.triad_share_sev, 1, "", `${full}/${interior} bars with the full triad`);
  progressionRules(lines, n, p, add, false);
  crossingRules(lines, n, p, add);
  if (fragment) return F;

  const pcOf = (x: Pitch) => ((midi(x) % 12) + 12) % 12;
  // the opening: the lowest voice sounds the final (Fux Figs.101-119)
  const first = chordAt(lines, 0);
  if (first) {
    const s = sounding(first);
    const [bv, bass] = s[0] as [Voice3, Pitch];
    if (pcOf(bass) !== finalPc) add("T3.OPEN.BASS", "error", 1, bv, pitchName(bass));
    for (const [v, x] of s.slice(1)) {
      const iv = interval(bass, x);
      if (![1, 3, 5, 8].includes(iv.simple))
        add("T3.OPEN.INTERVAL", "error", 1, pairName(bv, v), name(iv));
    }
  }
  // the close
  const last = chordAt(lines, n - 1);
  if (last) {
    const s = sounding(last);
    const [bv, bass] = s[0] as [Voice3, Pitch];
    if (pcOf(bass) !== finalPc) add("T3.CLOSE.BASS", "error", n, bv, pitchName(bass));
    for (const [v, x] of s.slice(1)) {
      const iv = interval(bass, x);
      if (iv.simple === 3 && iv.quality === "m")
        add("T3.CLOSE.MINOR_THIRD", "error", n, pairName(bv, v));
      else if (iv.simple === 3)
        add("T3.CLOSE.MAJOR_THIRD", p.close_major_third, n, pairName(bv, v));
      else if (perfectClass(iv) === null)
        add("T3.CLOSE.INTERVAL", "error", n, pairName(bv, v), name(iv));
    }
  }
  // the cadence: the two-voice clausula between some pair (Fux p.78)
  const pen = n >= 2 ? chordAt(lines, n - 2) : null;
  if (pen && last) {
    const found = PAIRS.some(([a, b]) => clausula(pen[a], pen[b], last[a], last[b], finalPc));
    if (!found)
      add("T3.CAD.CLAUSULA", "error", n - 1, "", "no pair of voices closes 2-1 against 7-1");
    const raise = CADENTIAL_RAISE[final];
    if (raise)
      for (const v of VOICES) {
        const x = pen[v];
        const y = last[v];
        if (pcOf(y) === finalPc && x.step === raise && x.alter === 0 && midi(y) > midi(x))
          add("T3.CAD.LEADING_TONE", p.leading_tone, n - 1, v, `${pitchName(x)} should be raised`);
      }
  }
  return F;
}

// --------------------------------------------------------------------------
// Tonal (Kennan): the harmony layer on three notes
// --------------------------------------------------------------------------

/** A reading of a three-note vertical; `roles` are the notes' roles from the lowest up. */
export interface Reading3 extends Reading {
  readonly roles: readonly Role[];
}

/** Against the lowest note every interval but a third, fifth, sixth or octave is dissonant;
 * between the upper notes the fourth is consonant (Kennan p.157). */
export function isDissonantPair(x: Pitch, y: Pitch, lowest: boolean): boolean {
  const iv = interval(x, y);
  if (lowest) return classify(iv) === "dissonant";
  return classify(iv) === "dissonant" && !(iv.simple === 4 && iv.quality === "P");
}

const TRIPLE_PAIRS: readonly (readonly [number, number, boolean])[] = [
  [0, 1, true],
  [0, 2, true],
  [1, 2, false],
];

/**
 * Every chord a three-note vertical can imply, notes sounding low to high. A dissonant pair is
 * allowed only where the chord explains it: the seventh of a seventh chord, or the tritone of a
 * diminished triad or of V7 (Kennan p.157 Ex.19-20, p.31). A fourth above the lowest note is
 * never essential (p.157).
 */
export function readings3(key: Key, notes: readonly Pitch[]): Reading3[] {
  const out: Reading3[] = [];
  for (const ch of VOCAB[key.mode]) {
    const roles = notes.map((x) => roleOf(ch, key, x));
    if (roles.some((r) => r === null)) continue;
    const rs = roles as Role[];
    if (ch.seventh && !rs.includes("7")) continue;
    let ok = true;
    for (const [a, b, low] of TRIPLE_PAIRS) {
      const x = notes[a] as Pitch;
      const y = notes[b] as Pitch;
      if (!isDissonantPair(x, y, low)) continue;
      const iv = interval(x, y);
      if (low && iv.simple === 4 && iv.quality === "P") ok = false;
      else if ((rs[a] === "7" || rs[b] === "7") && ch.seventh) {
        // the seventh of the chord
      } else if (isTritone(iv) && (ch.name.endsWith("°") || ch.seventh)) {
        // the tritone of a diminished triad or of V7
      } else ok = false;
    }
    if (!ok) continue;
    let pref = ch.pref;
    if (rs[0] === "3") pref += 0.3;
    if (rs[0] === "5" && !ch.seventh) pref += 1.0;
    if (ch.seventh && !rs.includes("3")) pref += 1.0;
    if (!rs.includes("3")) pref += 2.0;
    if (ch.name.endsWith("°") && rs[0] === "R") pref += 2.0;
    out.push({ chord: ch, bass: rs[0] as Role, upper: rs[rs.length - 1] as Role, pref, roles: rs });
  }
  return out;
}

const DOMINANTS = new Set(["V", "vii°"]);

interface Ctx3 {
  key: Key;
  strength: readonly Strength[];
  lower: readonly Pitch[];
  middle: readonly Pitch[];
  upper: readonly Pitch[];
  n: number;
  fragment: boolean;
}

/** Kennan Ex.18-19 (pp.156-157): which chord members are present, which doubled. */
function structureRules(ctx: Ctx3, i: number, cur: Reading3, p: Params3): [string, Sev, string][] {
  const out: [string, Sev, string][] = [];
  const roles = cur.roles;
  const lab = cur.chord.name + figureOf(cur.chord, cur.bass);
  const count = (r: Role) => roles.filter((x) => x === r).length;
  const n = ctx.n;
  const edge = (i === 0 || i === n - 1) && !ctx.fragment;
  if (cur.chord.seventh) {
    if (!roles.includes("3") && !roles.includes("5"))
      out.push(["TN3.SEVENTH.BARE", p.seventh_bare, lab]);
    else if (!roles.includes("3")) out.push(["TN3.SEVENTH.NO_THIRD", p.seventh_no_third, lab]);
    if (count("7") > 1) out.push(["TN3.SEVENTH.DOUBLED", p.seventh_doubled, lab]);
    return out;
  }
  if (!roles.includes("3")) {
    if (!(edge && count("R") === 3)) out.push(["TN3.CHORD.NO_THIRD", p.no_third, lab]);
    return out;
  }
  const { lower, upper, middle, key } = ctx;
  const contrarySteps =
    0 < i &&
    i < n - 1 &&
    [lower, upper].every(
      (l) =>
        interval(l[i - 1] as Pitch, l[i] as Pitch).size === 2 &&
        interval(l[i] as Pitch, l[i + 1] as Pitch).size === 2,
    ) &&
    motion(lower[i - 1] as Pitch, upper[i - 1] as Pitch, lower[i] as Pitch, upper[i] as Pitch) ===
      "contrary";
  if (!roles.includes("R") && count("5") === 2)
    out.push([
      "TN3.CHORD.DOUBLED_FIFTH",
      contrarySteps ? p.doubled_fifth_contrary : p.doubled_fifth,
      lab,
    ]);
  if (count("3") === 2) {
    const ltDoubled =
      [lower, middle, upper].some((l) => isLeadingTone(key, l[i] as Pitch)) &&
      DOMINANTS.has(cur.chord.name);
    if (!ltDoubled) {
      const secondary = ![TONIC[key.mode], "IV", "iv", "V"].includes(cur.chord.name);
      if (!(contrarySteps || secondary))
        out.push(["TN3.CHORD.DOUBLED_THIRD", p.doubled_third, lab]);
    }
  }
  return out;
}

function rules3At(
  ctx: Ctx3,
  sev: SeverityOf,
  p: Params3,
  i: number,
  prev: Reading3 | null,
  cur: Reading3 | null,
  nxt: Reading3 | null,
): HarmonyFinding[] {
  const out: HarmonyFinding[] = [];
  const push = (rule: string, s: Sev | null, detail: string) => {
    if (s && s !== "off") out.push({ rule, severity: s, detail });
  };
  if (cur !== null) for (const [r, s, d] of structureRules(ctx, i, cur, p)) push(r, s, d);
  const inp = {
    key: ctx.key,
    strength: ctx.strength,
    cf: [],
    cpt: [],
    cfPosition: "lower" as const,
    fragment: ctx.fragment,
    pins: [],
  };
  for (const f of harmonyAt(inp, ctx.lower, ctx.upper, sev, i, prev, cur, nxt))
    if (f.rule !== "TN.VERT.DOUBLED_THIRD") out.push(f); // judged on three notes instead
  // the middle voice: leading tone and seventh (harmonyAt looks at the outer voices only)
  if (cur !== null && nxt !== null && i < ctx.n - 1) {
    const { key } = ctx;
    const x = ctx.middle[i] as Pitch;
    const y = ctx.middle[i + 1] as Pitch;
    if (
      DOMINANTS.has(cur.chord.name) &&
      [TONIC[key.mode], "vi", "VI"].includes(nxt.chord.name) &&
      isLeadingTone(key, x)
    ) {
      const rise = midi(y) - midi(x);
      if (!(isTonic(key, y) && (rise === 1 || rise === 2))) {
        const fallsToFifth =
          i + 1 === ctx.n - 1 &&
          !ctx.fragment &&
          roleOf(nxt.chord, key, y) === "5" &&
          (midi(x) - midi(y) === 3 || midi(x) - midi(y) === 4);
        if (fallsToFifth)
          push("TN3.LT.INNER", p.lt_inner_falls, `${pitchName(x)} to ${pitchName(y)}`);
        else
          push("TN.LT.RESOLUTION", sev("TN.LT.RESOLUTION"), `${pitchName(x)} to ${pitchName(y)}`);
      }
    }
    if (cur.chord.seventh && roleOf(cur.chord, key, x) === "7") {
      const iv = melodic(x, y);
      if (!(iv.direction < 0 && iv.size === 2))
        push(
          "TN.SEVENTH.RESOLUTION",
          sev("TN.SEVENTH.RESOLUTION"),
          `${pitchName(x)} to ${pitchName(y)}`,
        );
    }
  }
  return out;
}

export interface Tonal3Input {
  key: Key;
  strength: readonly Strength[];
  lines: Lines;
  cf: Voice3;
  /** Pinned numerals per beat. */
  pins?: readonly (string | null)[];
  fragment?: boolean;
}

export interface Tonal3Result {
  findings: Finding3[];
  /** The reading per beat when every beat is filled, else null. */
  reading: (Reading3 | null)[] | null;
}

const LINE_KEEP_TONAL = ["MEL."];

/** Kennan's three-voice 1:1 (ch.11 pp.156-159). */
export function analyseTonal3(
  inp: Tonal3Input,
  p: Params3,
  profile: ResolvedProfile,
  sev: SeverityOf,
): Tonal3Result {
  const { key, lines, cf } = inp;
  const fragment = inp.fragment ?? false;
  const n = lines[cf].length;
  const { F, add } = collector();
  const added = VOICES.filter((v) => v !== cf);
  const complete = VOICES.every((v) => lines[v].every((x) => x !== null)) && !fragment;

  // lines
  for (const v of added) {
    const line = lines[v];
    for (const f of lineFindings(
      key.tonic,
      lines[cf],
      line,
      v !== "lower" ? "lower" : "upper",
      complete,
      profile,
      {},
      LINE_KEEP_TONAL,
    )) {
      // the harmonic bass (Kennan Ex.2 p.36, Ex.25 p.160) leaps more than the upper voices
      if (v === "lower" && p.harmonic_bass && HARMONIC_BASS_OFF.includes(f.rule)) continue;
      const relax = p.line_relax[f.rule];
      if (relax === "off") continue;
      add(f.rule, relax ?? f.severity, f.bar, v, f.detail, f.case, f.end);
    }
    const notes = line.flatMap((x, i) => (x ? [[i, x] as const] : []));
    for (let k = 0; k + 1 < notes.length; k++) {
      const [i, x] = notes[k] as readonly [number, Pitch];
      const [j, y] = notes[k + 1] as readonly [number, Pitch];
      if (j !== i + 1) continue;
      if (midi(x) === midi(y)) {
        if (v === "middle") add("TN3.MEL.REPEAT_MIDDLE", p.repeat_middle, i + 1, v);
        else add("TN.MEL.REPEAT", sev("TN.MEL.REPEAT"), i + 1, v);
        continue;
      }
      const iv = melodic(x, y);
      const c = leapCase(x, y);
      if (c)
        add(
          "TN.MEL.INTERVAL",
          sev("TN.MEL.INTERVAL", c),
          i + 1,
          v,
          `${name(iv)} ${iv.direction > 0 ? "up" : "down"}`,
          c,
        );
      if (key.mode === "minor") {
        const [dg, diff] = degreeOf(key, x);
        if (dg === 5 && diff === 1 && iv.direction < 0)
          add(
            "TN.MINOR.SIX_SEVEN",
            sev("TN.MINOR.SIX_SEVEN"),
            i + 1,
            v,
            `raised 6th ${pitchName(x)} falls`,
          );
        if (dg === 6 && diff === 0 && iv.direction > 0)
          add(
            "TN.MINOR.SIX_SEVEN",
            sev("TN.MINOR.SIX_SEVEN"),
            i + 1,
            v,
            `lowered 7th ${pitchName(x)} rises`,
          );
      }
    }
    for (const [i, x] of notes)
      if (!inKey(key, x)) add("TN.KEY.CHROMATIC", sev("TN.KEY.CHROMATIC"), i + 1, v, pitchName(x));
  }
  rangeRules(lines, added, p, add);

  // verticals
  const have = Array.from({ length: n }, (_, i) => chordAt(lines, i) !== null);
  const cands: (Reading3 | null)[][] = [];
  for (let i = 0; i < n; i++) {
    const chord = chordAt(lines, i);
    if (!chord) {
      cands.push([null]);
      continue;
    }
    const s = sounding(chord);
    const notes = s.map(([, x]) => x);
    let rs = readings3(key, notes);
    let dissonant = false;
    if (!rs.length) {
      // a dissonance no chord of the key explains (p.157; the fourth above the bass, p.32)
      for (const [a, b, low] of TRIPLE_PAIRS) {
        const [va, xa] = s[a] as [Voice3, Pitch];
        const [vb, xb] = s[b] as [Voice3, Pitch];
        if (isDissonantPair(xa, xb, low)) {
          const sv = sev("TN.VERT.DISSONANT");
          add("TN.VERT.DISSONANT", sv, i + 1, pairName(va, vb), name(interval(xa, xb)));
          if (sv) dissonant = true;
        }
      }
    }
    if (!rs.length && notes.every((x) => inKey(key, x)) && !dissonant)
      add("TN.HARM.NO_CHORD", sev("TN.HARM.NO_CHORD"), i + 1, "", notes.map(pitchName).join(" "));
    if (notes.filter((x) => isLeadingTone(key, x)).length > 1)
      add("TN.VERT.DOUBLED_LT", sev("TN.VERT.DOUBLED_LT"), i + 1);
    if (0 < i && i < n - 1)
      for (const [a, b] of PAIRS)
        if (midi(chord[a]) === midi(chord[b]))
          add("T3.VERT.UNISON", p.unison, i + 1, pairName(a, b));
    // d5 -> P5: acceptable between the upper voices only (p.158 Ex.21)
    const nx = i + 1 < n ? chordAt(lines, i + 1) : null;
    if (nx) {
      const lowest = s[0]?.[0] as Voice3;
      for (const [a, b] of PAIRS) {
        const x = interval(chord[a], chord[b]);
        const y = interval(nx[a], nx[b]);
        if (x.simple === 5 && x.quality === "d" && y.simple === 5 && y.quality === "P")
          if (lowest === a || lowest === b)
            add(
              "TN.PERFECT.DIM_TO_PERFECT",
              sev("TN.PERFECT.DIM_TO_PERFECT"),
              i + 1,
              pairName(a, b),
            );
      }
    }
    const pin = inp.pins?.[i] ?? null;
    if (pin && rs.length) {
      const parsed = parseLabel(pin);
      const keep = parsed
        ? rs.filter(
            (r) =>
              r.chord.name === parsed[0] &&
              (parsed[1] === null || figureOf(r.chord, r.bass) === parsed[1]),
          )
        : [];
      if (keep.length) rs = keep;
      else add("TN.HARM.PIN", sev("TN.HARM.PIN"), i + 1, "", `${pin} does not fit`);
    }
    cands.push(rs.length ? rs : [null]);
  }
  progressionRules(lines, n, p, add, true);
  crossingRules(lines, n, p, add);
  spacingRules(lines, n, p, add);

  // harmony: on the filled beats from the start
  let upto = n;
  while (upto > 0 && !have[upto - 1]) upto--;
  if (upto === 0 || !have.slice(0, upto).every(Boolean))
    return { findings: practice3(F, p, sev, lines, n), reading: null };
  const ctx: Ctx3 = {
    key,
    strength: inp.strength.slice(0, upto),
    lower: lines.lower.slice(0, upto) as Pitch[],
    middle: lines.middle.slice(0, upto) as Pitch[],
    upper: lines.upper.slice(0, upto) as Pitch[],
    n: upto,
    fragment: fragment || upto < n,
  };
  const at = (i: number, a: Reading | null, b: Reading | null, c: Reading | null) =>
    rules3At(ctx, sev, p, i, a as Reading3 | null, b as Reading3 | null, c as Reading3 | null);
  const path = bestReading(cands.slice(0, upto), at) as (Reading3 | null)[];
  for (let i = 0; i < upto; i++)
    for (const f of at(i, path[i - 1] ?? null, path[i] ?? null, path[i + 1] ?? null))
      add(f.rule, f.severity, i + 1, "", f.detail, f.case);
  return { findings: practice3(F, p, sev, lines, n), reading: upto === n ? path : null };
}

/**
 * Bach practice's two placed cases (docs/rulebook-bach-practice.md §5): a crossing on one beat
 * only (by the same pair) takes `crossing_brief`; the leading tone of a mid-phrase dominant in an
 * upper voice takes `TN.LT.RESOLUTION` case "inner". The harmony rules take their cases
 * (harmonyCases). Judged after the reading, which is Kennan's.
 */
function practice3(
  found: Finding3[],
  p: Params3,
  sev: SeverityOf,
  lines: Lines,
  n: number,
): Finding3[] {
  const F = harmonyCases(found, sev);
  const inner = sev("TN.LT.RESOLUTION", "inner");
  // "off" for the case alone (a student's rule change) reads as null while the rule is on
  const innerOff = inner === null && sev("TN.LT.RESOLUTION") !== null;
  const brief = p.crossing_brief;
  if (!brief && !inner && !innerOff) return F;
  const crossed = new Set(
    F.filter((f) => f.rule === "T3.CROSSING").map((f) => `${f.voices}@${f.at}`),
  );
  return F.flatMap((f): Finding3[] => {
    if (f.rule === "T3.CROSSING" && brief) {
      const long = crossed.has(`${f.voices}@${f.at - 1}`) || crossed.has(`${f.voices}@${f.at + 1}`);
      if (!long) return brief === "off" ? [] : [{ ...f, severity: brief }];
    }
    if (f.rule === "TN.LT.RESOLUTION" && (inner || innerOff)) {
      const low = lines.lower[f.at - 1];
      if (freeLeadingTone(f.at, f.detail, n, (_, name) => !!low && pitchName(low) === name))
        return inner ? [{ ...f, severity: inner }] : [];
    }
    return [f];
  });
}
