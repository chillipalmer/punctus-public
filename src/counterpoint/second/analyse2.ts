/**
 * Second-species (2:1) analysis (rulebook-second-species.md), and its ternary 3:1 variant
 * (rulebook §8: three half notes against a dotted whole, `beats` = 3). A line-by-line port of
 * tools/ss_reference.py's `analyse2`, which is the executable twin of the rulebook; the two must
 * report the same findings on every input (second.test.ts runs the fixtures and a random
 * differential comparison). Bars are 0-based inside and 1-based in findings.
 */
import {
  classify,
  classifyOver,
  floorAt,
  type Floor,
  interval,
  intervalName,
  melodic,
  motion,
  perfectClass,
  type Interval,
} from "../../music/intervals";
import {
  dia,
  midi,
  parsePitch,
  pitch,
  STEPS,
  stepIndex,
  type Pitch,
  type Step,
} from "../../music/pitch";
import { tonicChordOpen } from "../rules/cadence";
import { acceptedOutline, dimLeapReturns, flatMixed, sixthDownSeverity } from "../rules/melody";
import { keyRaised } from "../rules/mode";
import { CADENTIAL_RAISE, name } from "../rules/util";
import type { Severity } from "../types";
import { DEFAULT_PARAMS2, type Params2, type Sev } from "./params";

/** The tonic's pitch class. */
export const tonicPcOf = (final: Step): number => midi(parsePitch(`${final}4`)) % 12;

/**
 * changing_notes (Prout §237): in 3:1, the second and third notes of a bar (x, y) lie a step
 * either side of the next downbeat z, a third apart; x is reached by step from the downbeat w and
 * leaps on to y in the same direction; y returns to z by step. sounding[k] is x or y. Mirrors
 * changing_figure() in tools/ss_reference.py.
 */
function changingFigure(sounding: readonly Ev2[], k: number): boolean {
  const e = sounding[k] as Ev2;
  const i = e.beat === 1 ? k : e.beat === 2 ? k - 1 : -1;
  if (i < 1 || i + 2 >= sounding.length) return false;
  const [w, x, y, z] = [i - 1, i, i + 1, i + 2].map((j) => sounding[j] as Ev2) as [
    Ev2,
    Ev2,
    Ev2,
    Ev2,
  ];
  if (!w.pitch || !x.pitch || !y.pitch || !z.pitch) return false;
  if (w.beat !== 0 || x.beat !== 1 || y.beat !== 2 || z.beat !== 0) return false;
  const a = melodic(w.pitch, x.pitch);
  const b = melodic(x.pitch, y.pitch);
  const c = melodic(y.pitch, z.pitch);
  const lo = Math.min(midi(x.pitch), midi(y.pitch));
  const hi = Math.max(midi(x.pitch), midi(y.pitch));
  return (
    a.size === 2 &&
    b.size === 3 &&
    c.size === 2 &&
    a.direction === b.direction &&
    c.direction === -b.direction &&
    lo < midi(z.pitch) &&
    midi(z.pitch) < hi
  );
}

/** One position of the counterpoint: a half note, a whole note or the opening rest. */
export interface Ev2 {
  bar: number;
  /** 0 = downbeat (or a whole note), 1 = weak beat, 2 = the third half note in 3:1. */
  beat: 0 | 1 | 2;
  /** Null: a rest, or a note not yet entered. */
  pitch: Pitch | null;
  rest: boolean;
  whole: boolean;
}

/** A bar's tokens, as in the fixtures: "r" rest, "_" or "?" not yet entered, else a pitch. */
export type BarTokens = readonly string[];

export interface Finding2 {
  rule: string;
  severity: Severity;
  /** 1-based, inclusive. */
  bars: readonly [number, number];
  detail: string;
  /** The counterpoint notes the finding is about, in time order (none for bar-level rules). */
  events: Ev2[];
}

type Add = (
  rule: string,
  sev: Sev,
  bars: readonly number[],
  detail?: string,
  events?: readonly (Ev2 | null | undefined)[],
) => void;

export interface Analysis2 {
  findings: Finding2[];
  deferred: Set<string>;
}

export const parseBars = (s: string): string[][] =>
  s.split("|").map((b) => b.trim().split(/\s+/).filter(Boolean));

const EMPTY = new Set(["_", "?"]);

export function eventsFrom(bars: readonly BarTokens[], beats: 2 | 3 = 2): Ev2[] {
  const evs: Ev2[] = [];
  bars.forEach((toks, i) => {
    if (toks.length === 1) {
      const t = toks[0] as string;
      evs.push({
        bar: i,
        beat: 0,
        pitch: EMPTY.has(t) || t === "r" ? null : parsePitch(t),
        rest: false,
        whole: true,
      });
    } else {
      toks.slice(0, beats).forEach((t, beat) => {
        const rest = t === "r";
        evs.push({
          bar: i,
          beat: beat as 0 | 1 | 2,
          pitch: rest || EMPTY.has(t) ? null : parsePitch(t),
          rest,
          whole: false,
        });
      });
    }
  });
  return evs;
}

const ivName = intervalName;

/** Is the natural note a fifth from the cantus note a perfect fifth? (mi contra fa, Fux p.46) */
export function fifthAvailable(cf: Pitch, cfPosition: "lower" | "upper"): boolean {
  const i = stepIndex(cf.step);
  const j = cfPosition === "lower" ? (i + 4) % 7 : (((i - 4) % 7) + 7) % 7;
  const octave =
    cf.octave +
    (cfPosition === "lower" && j < i ? 1 : 0) -
    (cfPosition === "upper" && j > i ? 1 : 0);
  const other = pitch(STEPS[j] as Step, 0, octave);
  const [lo, up] = cfPosition === "lower" ? [cf, other] : [other, cf];
  const iv = interval(lo, up);
  return iv.quality === "P" && iv.simple === 5;
}

const same = (p: Pitch, q: Pitch) => midi(p) === midi(q) && dia(p) === dia(q);

export function analyse2(
  final: Step,
  cf: readonly (Pitch | null)[],
  bars: readonly BarTokens[],
  cfPosition: "lower" | "upper",
  fragment = false,
  params: Params2 = DEFAULT_PARAMS2,
  beats: 2 | 3 = 2,
  floor: Floor | null = null,
): Analysis2 {
  const F: Finding2[] = [];
  const deferred = new Set<string>();
  const n = cf.length;
  const evs = eventsFrom(bars, beats);
  const ternary = beats === 3;
  const halves = ternary ? "three half notes" : "two half notes";

  const add: Add = (rule, sev, barList, detail = "", events = []) => {
    if (sev === "off") return;
    const b = barList.map((x) => x + 1);
    F.push({
      rule,
      severity: sev,
      bars: [b[0] as number, b[b.length - 1] as number],
      detail,
      events: events.filter((x): x is Ev2 => Boolean(x && x.pitch)),
    });
  };
  const lowUp = (e: Ev2): [Pitch, Pitch] => {
    const c = cf[e.bar] as Pitch;
    const p = e.pitch as Pitch;
    return cfPosition === "lower" ? [c, p] : [p, c];
  };
  const ivOf = (e: Ev2): Interval | null => {
    if (e.pitch === null || !cf[e.bar]) return null;
    const [lo, up] = lowUp(e);
    return interval(lo, up);
  };

  /** classify(), reckoned from the third voice where there is one (three voices). */
  const vclass = (e: { bar: number; beat: number; pitch: Pitch | null }, iv: Interval) =>
    floor
      ? classifyOver(
          iv,
          cf[e.bar] as Pitch,
          e.pitch as Pitch,
          floorAt(floor, e.bar, e.beat * 4),
          floor.tritone,
        )
      : classify(iv);

  const complete = !fragment && evs.every((e) => e.pitch !== null || e.rest) && bars.length === n;

  // ---- rhythm and texture ------------------------------------------------
  bars.forEach((toks, i) => {
    const last = i === n - 1 && !fragment;
    if (last) {
      if (toks.length !== 1)
        add("CP2.RHYTHM.LAST_BAR", "error", [i], "the last bar holds one note");
      return;
    }
    if (
      toks.slice(1).includes("r") ||
      (toks.includes("r") && i > 0) ||
      (toks.length === 1 && toks[0] === "r")
    )
      add("CP2.RHYTHM.REST", "error", [i], "only the first half of the first bar may be a rest");
    if (toks.length === 1) {
      const kind = i === n - 2 ? "penultimate" : i === n - 3 ? "antepenultimate" : null;
      if (fragment || kind === null || !params.whole_note_bars.includes(kind))
        add("CP2.RHYTHM.WHOLE_NOTE", "error", [i], `${halves} expected`);
    } else if (toks.length !== beats)
      add("CP2.RHYTHM.WHOLE_NOTE", "error", [i], `${halves} expected`);
  });

  const sounding = evs.filter((e) => !e.rest);

  // ---- verticals ----------------------------------------------------------
  sounding.forEach((e, k) => {
    const iv = ivOf(e);
    if (!iv) return;
    const p = e.pitch as Pitch;
    const diss = vclass(e, iv) === "dissonant";
    if (diss && e.beat === 0)
      add("CP2.VERT.DOWNBEAT_DISSONANCE", "error", [e.bar], ivName(iv), [e]);
    if (diss && e.beat >= 1 && ternary && !params.ternary_dissonant_beats.includes(e.beat + 1))
      add(
        "CP2.TERNARY.DISSONANT_BEAT",
        "error",
        [e.bar],
        `${ivName(iv)} on the ${e.beat === 1 ? "middle" : "last"} note of the bar`,
        [e],
      );
    else if (diss && e.beat >= 1) {
      const prev = k > 0 ? sounding[k - 1] : undefined;
      const nxt = sounding[k + 1];
      if (!prev || prev.pitch === null || !nxt || nxt.pitch === null) {
        if (prev && prev.pitch !== null && melodic(prev.pitch, p).size !== 2)
          add("CP2.VERT.WEAK_DISSONANCE", "error", [e.bar], `${ivName(iv)} approached by skip`, [
            prev,
            e,
          ]);
        else deferred.add("CP2.VERT.WEAK_DISSONANCE");
      } else {
        const a = melodic(prev.pitch, p);
        const b = melodic(p, nxt.pitch);
        const nbOk =
          params.dissonant_neighbour === "both" ||
          (params.dissonant_neighbour === "lower" && a.direction < 0);
        if (ternary && params.changing_notes && changingFigure(sounding, k)) {
          // Prout's changing notes (§237)
        } else if (
          params.passing_leap_third &&
          !ternary &&
          cfPosition === "lower" &&
          a.size === 2 &&
          b.size === 3 &&
          a.direction !== b.direction &&
          melodic(prev.pitch, nxt.pitch).size === 2
        ) {
          // Prout §§165-166
        } else if (a.size !== 2 || b.size !== 2)
          add(
            "CP2.VERT.WEAK_DISSONANCE",
            "error",
            [e.bar],
            `${ivName(iv)} approached or left by skip`,
            [prev, e, nxt],
          );
        else if (a.direction !== b.direction && !nbOk)
          add("CP2.VERT.WEAK_DISSONANCE", "error", [e.bar], `${ivName(iv)} is a neighbour note`, [
            prev,
            e,
            nxt,
          ]);
      }
    }
    if (iv.size === 1 && e.beat === 0 && (fragment || (e.bar > 0 && e.bar < n - 1)))
      add("CP2.VERT.UNISON_DOWNBEAT", "error", [e.bar], "", [e]);
    if (params.spacing_max_twelfth !== "off" && iv.semis > 19)
      add("CP1.SPACING.TWELFTH", params.spacing_max_twelfth, [e.bar], ivName(iv), [e]);
    if (iv.semis > params.spacing_warn_semis)
      add("CP1.SPACING.WIDE", "warning", [e.bar], ivName(iv), [e]);
  });

  // ---- weak-beat unisons (Jeppesen pp.116-117; S&S p.41) --------------------
  sounding.forEach((e, k) => {
    const iv = ivOf(e);
    // an opening unison after the rest is a beginning, not a weak-beat unison
    if (!iv || iv.size !== 1 || e.beat === 0 || k === 0) return;
    const p = e.pitch as Pitch;
    const prev = sounding[k - 1];
    const nxt = sounding[k + 1];
    if (!nxt || nxt.pitch === null) {
      deferred.add("CP2.UNISON.WEAK_EXIT");
      return;
    }
    const out = melodic(p, nxt.pitch);
    if (out.size >= 3)
      add(
        "CP2.UNISON.WEAK_EXIT",
        params.weak_unison_skip,
        [e.bar, nxt.bar],
        `left by a skip of a ${ivName(out)}`,
        [prev, e, nxt],
      );
    else if (prev && prev.pitch !== null) {
      const inn = melodic(prev.pitch, p);
      if (inn.direction === out.direction && inn.direction !== 0)
        add(
          "CP2.UNISON.WEAK_EXIT",
          params.weak_unison_exit,
          [e.bar, nxt.bar],
          "left by step in the same direction",
          [prev, e, nxt],
        );
    }
  });

  // ---- moves between successive notes -------------------------------------
  let similarMoves = 0;
  let totalMoves = 0;
  for (let k = 0; k + 1 < sounding.length; k++) {
    const e = sounding[k] as Ev2;
    const f = sounding[k + 1] as Ev2;
    if (e.pitch === null || f.pitch === null || !cf[e.bar] || !cf[f.bar]) continue;
    if (f.bar === e.bar) continue; // the cantus holds: oblique motion, nothing to judge
    const [lo1, up1] = lowUp(e);
    const [lo2, up2] = lowUp(f);
    const a = interval(lo1, up1);
    const b = interval(lo2, up2);
    const mo = motion(lo1, up1, lo2, up2);
    totalMoves++;
    const direct = mo === "similar" || mo === "parallel";
    if (direct) similarMoves++;
    const pcB = perfectClass(b);
    if (pcB && direct) {
      const kind = (perfectClass(a) === pcB ? "parallel" : "direct") + pcB;
      add("CP1.PERFECT.SIMILAR", "error", [e.bar, f.bar], `${kind}: ${ivName(a)}->${ivName(b)}`, [
        e,
        f,
      ]);
    }
    if (
      pcB &&
      mo === "contrary" &&
      perfectClass(a) === pcB &&
      params.consecutive_perfect_contrary !== "off"
    )
      add(
        "CP1.PERFECT.CONSECUTIVE_CONTRARY",
        params.consecutive_perfect_contrary,
        [e.bar, f.bar],
        "",
        [e, f],
      );
    const c = melodic(e.pitch, f.pitch);
    const cfm = melodic(cf[e.bar] as Pitch, cf[f.bar] as Pitch);
    if (
      c.size >= 3 &&
      cfm.size >= 3 &&
      c.direction === cfm.direction &&
      c.direction !== 0 &&
      [c, cfm].some(
        (x) => x.semis > params.simultaneous_leap_max_semis && !(x.size === 8 && x.quality === "P"),
      )
    )
      add("CP1.LEAP.SIMULTANEOUS", "warning", [e.bar, f.bar], "", [e, f]);
    if ((pcB === "1" || pcB === "8") && mo === "contrary" && a.semis > b.semis) {
      if (c.size >= 3) add("CP1.PERFECT.LEAP_INTO_OCTAVE", "error", [e.bar, f.bar], "", [e, f]);
      else if (cfm.size >= 3)
        add("CP1.PERFECT.LEAP_INTO_OCTAVE", "info", [e.bar, f.bar], "cantus", [e, f]);
    }
    const finalPair = f.bar === n - 1 && !fragment;
    if (b.simple === 8 && b.size > 1 && a.size === b.size + 2 && mo === "contrary" && !finalPair) {
      const u = melodic(up1, up2);
      const l = melodic(lo1, lo2);
      if (u.size === 2 && u.direction < 0 && l.size === 2 && l.direction > 0)
        add("CP1.BATTUTA", "info", [e.bar, f.bar], "", [e, f]);
    }
    for (const [x, y] of [
      [lo1, up2],
      [up1, lo2],
    ] as const) {
      if (x.step === y.step && x.alter !== y.alter)
        add("CP1.CROSS_RELATION.CHROMATIC", "error", [e.bar, f.bar], `${name(x)}/${name(y)}`, [
          e,
          f,
        ]);
      else {
        const xi = interval(x, y);
        if (
          (xi.simple === 4 || xi.simple === 5) &&
          (xi.quality === "A" || xi.quality === "d") &&
          !(xi.simple === 5 && xi.quality === "A")
        )
          add("CP1.CROSS_RELATION.TRITONE", "info", [e.bar, f.bar], `${name(x)}/${name(y)}`, [
            e,
            f,
          ]);
      }
    }
    // overlap without crossing (S&S p.19)
    const [l1, u1, l2, u2] = [lo1, up1, lo2, up2].map(midi) as [number, number, number, number];
    if (params.overlap !== "off" && l1 <= u1 && l2 <= u2 && l1 !== u1 && (l2 > u1 || u2 < l1))
      add("CP1.OVERLAP", params.overlap, [e.bar, f.bar], "", [e, f]);
  }

  // ---- downbeat to downbeat (Fux pp.42-44; Jeppesen p.117; S&S pp.41-42) ----
  const down = new Map<number, Ev2>();
  const weak = new Map<number, Ev2>(); // the last weak-beat note of each bar
  const inner = new Map<number, Ev2[]>(); // every note of each bar, in order
  for (const e of sounding) {
    (e.beat === 0 ? down : weak).set(e.bar, e);
    inner.set(e.bar, [...(inner.get(e.bar) ?? []), e]);
  }
  for (let i = 0; i + 1 < n; i++) {
    const e = down.get(i);
    const f = down.get(i + 1);
    if (!e || !f || e.pitch === null || f.pitch === null || !cf[i] || !cf[i + 1]) continue;
    const [lo1, up1] = lowUp(e);
    const [lo2, up2] = lowUp(f);
    const a = interval(lo1, up1);
    const b = interval(lo2, up2);
    const pcB = perfectClass(b);
    if (!pcB) continue;
    const mo = motion(lo1, up1, lo2, up2);
    if (mo !== "similar" && mo !== "parallel") continue;
    const w = weak.get(i);
    const barNotes = inner.get(i) ?? [];
    if (w && barNotes.some((x) => x.pitch === null)) {
      deferred.add("CP2.PERFECT.ACCENTED");
      continue;
    }
    if (!w) continue; // whole-note bar: the first-species rule already judged it
    // the move into the second downbeat is already judged by CP1.PERFECT.SIMILAR
    const [wl, wu] = lowUp(w);
    const wm = motion(wl, wu, lo2, up2);
    if (wm === "similar" || wm === "parallel") continue;
    // a skip of a fourth or more inside the bar saves them (Fux pp.43-44); in 3:1 either of the
    // bar's two moves counts [I, rulebook §8]
    let leap = 0;
    for (let x = 0; x + 1 < barNotes.length; x++)
      leap = Math.max(
        leap,
        melodic((barNotes[x] as Ev2).pitch as Pitch, (barNotes[x + 1] as Ev2).pitch as Pitch).size,
      );
    if (params.accented_save_leap && leap >= params.accented_save_leap) continue;
    // S&S pp.41-42 (Ex.2-7): the second perfect approached by step in contrary motion and
    // continued by step in the same direction
    if (params.accented_save_step && perfectClass(a) === pcB && w.pitch !== null) {
      const k = sounding.indexOf(f);
      const nx = sounding[k + 1] ?? null;
      const into = melodic(w.pitch, f.pitch);
      if (into.size === 2 && wm === "contrary") {
        if (!nx || nx.pitch === null) {
          if (fragment || nx) {
            deferred.add("CP2.PERFECT.ACCENTED");
            continue;
          }
        } else {
          const on = melodic(f.pitch, nx.pitch);
          if (on.size === 2 && on.direction === into.direction) continue;
        }
      }
    }
    if (perfectClass(a) === pcB)
      add(
        "CP2.PERFECT.ACCENTED",
        params.accented_perfects,
        [i, i + 1],
        `${ivName(a)} -> ${ivName(b)}`,
        [e, w, f],
      );
    else
      add(
        "CP2.PERFECT.ACCENTED_DIRECT",
        params.accented_direct,
        [i, i + 1],
        `${ivName(a)} -> ${ivName(b)}`,
        [e, w, f],
      );
  }

  // ---- weak beat to weak beat (option) -------------------------------------
  if (params.afterbeat_perfects !== "off") {
    for (let i = 0; i + 1 < n; i++) {
      const e = weak.get(i);
      const f = weak.get(i + 1);
      if (!e || !f || e.pitch === null || f.pitch === null) continue;
      const a = ivOf(e);
      const b = ivOf(f);
      if (!a || !b) continue;
      const pc = perfectClass(a);
      if (pc && pc === perfectClass(b)) {
        const [lo1, up1] = lowUp(e);
        const [lo2, up2] = lowUp(f);
        const mo = motion(lo1, up1, lo2, up2);
        if (mo === "similar" || mo === "parallel")
          add("CP2.PERFECT.AFTERBEAT", params.afterbeat_perfects, [i, i + 1], "", [e, f]);
      }
    }
  }

  // ---- same interval on too many downbeats (S&S p.41) ----------------------
  if (params.downbeat_same_run_severity !== "off") {
    let run = 0;
    let prev: number | null = null;
    for (let i = 0; i < n; i++) {
      const e = down.get(i);
      const v = e ? ivOf(e) : null;
      const key = v ? v.simple : null;
      run = key !== null && key === prev ? run + 1 : key !== null ? 1 : 0;
      prev = key;
      if (run === params.downbeat_same_run + 1)
        add(
          "CP2.DOWNBEAT.SAME_RUN",
          params.downbeat_same_run_severity,
          [i - run + 1, i],
          "",
          Array.from({ length: run }, (_, x) => down.get(i - run + 1 + x)),
        );
    }
  }

  // ---- the counterpoint as a melody ---------------------------------------
  const notes = sounding.map((e) => [e.bar, e.pitch] as const); // a null pitch breaks adjacency
  melodicRules(notes, sounding, n, complete, params, add);

  if (params.repeat === "inherit") {
    let reps = 0;
    for (let k = 0; k + 1 < notes.length; k++) {
      const [, p] = notes[k] as readonly [number, Pitch | null];
      const [j, q] = notes[k + 1] as readonly [number, Pitch | null];
      if (!p || !q) continue;
      if (same(p, q)) {
        reps++;
        const before = k > 0 ? (notes[k - 1] as readonly [number, Pitch | null]) : null;
        if (before && before[1] && midi(before[1]) === midi(p))
          add("MEL.REPEAT.TRIPLE", "error", [before[0], j], "", [
            sounding[k - 1],
            sounding[k],
            sounding[k + 1],
          ]);
      }
    }
    if (reps > params.max_repetitions_total) add("MEL.REPEAT.COUNT", "warning", [0, n - 1]);
  } else {
    for (let k = 0; k + 1 < notes.length; k++) {
      const [i, p] = notes[k] as readonly [number, Pitch | null];
      const [j, q] = notes[k + 1] as readonly [number, Pitch | null];
      if (p && q && same(p, q))
        add("CP2.MEL.REPEAT", params.repeat, [i, j], `${name(p)} repeated`, [
          sounding[k],
          sounding[k + 1],
        ]);
    }
  }

  // leap from weak beat across the bar line, then no change of direction (S&S p.43, p.46)
  if (params.leap_across_bar !== "off") {
    for (let k = 0; k + 2 < sounding.length; k++) {
      const [e, f, g] = [sounding[k], sounding[k + 1], sounding[k + 2]] as [Ev2, Ev2, Ev2];
      if (e.beat !== beats - 1 || f.bar !== e.bar + 1 || !e.pitch || !f.pitch || !g.pitch) continue;
      const a = melodic(e.pitch, f.pitch);
      const b = melodic(f.pitch, g.pitch);
      if (a.size >= 3 && b.direction === a.direction)
        add("CP2.MEL.LEAP_ACROSS_BAR", params.leap_across_bar, [e.bar, g.bar], "", [e, f, g]);
    }
  }

  const mids = notes.map(([, p]) => (p ? midi(p) : 0));
  if (complete) {
    if (totalMoves && similarMoves / totalMoves > params.similar_share_suggest)
      add("CP1.MOTION.SIMILAR_SHARE", "suggestion", [0, n - 1]);
    const topM = Math.max(...mids);
    const cfM = cf.map((p) => midi(p as Pitch));
    const at = (notes[mids.indexOf(topM)] as readonly [number, Pitch | null])[0];
    if (at === cfM.indexOf(Math.max(...cfM)))
      add("CP1.CLIMAX.COINCIDENT", "suggestion", [at], "", [sounding[mids.indexOf(topM)]]);
    let run = 0;
    for (let i = 0; i < n; i++) {
      const e = down.get(i) ?? weak.get(i);
      let crossed = false;
      if (e && e.pitch) {
        const [lo, up] = lowUp(e);
        crossed = midi(lo) > midi(up);
      }
      run = crossed ? run + 1 : 0;
      if (run === params.crossing_suggest_bars + 1)
        add("CP1.CROSSING.EXTENDED", "suggestion", [i - run + 1, i]);
    }
  }

  // ---- mode membership --------------------------------------------------------
  const pens = sounding.filter((e) => e.bar === n - 2);
  const lastPen = pens.length ? (pens[pens.length - 1] as Ev2) : null;
  const raise = CADENTIAL_RAISE[final];
  for (const e of sounding) {
    const p = e.pitch;
    if (!p || p.alter === 0) continue;
    if (p.step === "B" && p.alter === -1) continue;
    const cadential = raise !== undefined && p.step === raise && p.alter === 1;
    if (cadential && e === lastPen && !fragment) continue;
    if (params.key_raised_degrees && keyRaised(p, midi(p) % 12, tonicPcOf(final))) continue;
    if (p.alter === 1 && "CFG".includes(p.step))
      add("CP1.MODE.FICTA_NONCADENTIAL", "warning", [e.bar], name(p), [e]);
    else add("CP1.MODE.CHROMATIC", "error", [e.bar], name(p), [e]);
  }

  if (fragment) return { findings: F, deferred };

  // ---- opening, cadence and close ---------------------------------------------
  const first = sounding[0];
  if (first && first.pitch && cf[0]) {
    const iv = ivOf(first) as Interval;
    const allowed = cfPosition === "lower" ? ["1", "5", "8"] : ["1", "8"];
    if (
      !allowed.includes(perfectClass(iv) ?? "") &&
      !(params.open_tonic_chord && tonicChordOpen(lowUp(first)[0], iv, tonicPcOf(final)))
    )
      add("CP2.OPEN.INTERVAL", "error", [0], ivName(iv), [first]);
  } else deferred.add("CP2.OPEN.INTERVAL");
  const fin = down.get(n - 1);
  // the masters' Phrygian close on a fifth (phrygian_fifth_close; Jeppesen p.112 rule 2)
  const finIv = fin && fin.pitch ? (ivOf(fin) as Interval) : null;
  const phr =
    params.phrygian_fifth_close &&
    final === "E" &&
    cfPosition === "lower" &&
    finIv !== null &&
    finIv.quality === "P" &&
    finIv.simple === 5;
  if (fin && fin.pitch) {
    const iv = ivOf(fin) as Interval;
    if (!phr && !(params.closing_classes as readonly string[]).includes(perfectClass(iv) ?? ""))
      add("CP1.CLOSE.INTERVAL", "error", [n - 1], ivName(iv), [fin]);
  } else deferred.add("CP1.CLOSE.INTERVAL");
  if (lastPen && lastPen.pitch && fin && fin.pitch) {
    const pen = ivOf(lastPen) as Interval;
    const [q, s] = phr ? ["M", 3] : cfPosition === "lower" ? ["M", 6] : ["m", 3];
    // the unraised quality is accepted where the raise is optional (gran-lectures)
    const unraised = cfPosition === "lower" ? "m" : "M";
    const okQ = pen.quality === q || (params.leading_tone !== "error" && pen.quality === unraised);
    if (!(okQ && pen.simple === s))
      add("CP1.CAD.PENULT_INTERVAL", "error", [n - 2], ivName(pen), [lastPen]);
    if (melodic(lastPen.pitch, fin.pitch).size !== 2)
      add("CP1.CAD.APPROACH", "error", [n - 2, n - 1], "", [lastPen, fin]);
    if (raise !== undefined && lastPen.pitch.step === raise && lastPen.pitch.alter === 0)
      add(
        "CP1.CAD.LEADING_TONE",
        params.leading_tone,
        [n - 2],
        `${name(lastPen.pitch)} should be raised`,
        [lastPen],
      );
  } else
    for (const r of ["CP1.CAD.PENULT_INTERVAL", "CP1.CAD.APPROACH", "CP1.CAD.LEADING_TONE"])
      deferred.add(r);
  // a fifth on the first half of the penultimate bar, where the fifth is diatonic (Fux p.42, p.46)
  const pd = down.get(n - 2);
  const pw = weak.get(n - 2);
  const cfPen = cf[n - 2];
  // no source gives a ternary cadence formula, so it is not applied in 3:1 [I, rulebook §8]
  if (!ternary && pd && pw && pd.pitch && cfPen) {
    const iv = ivOf(pd) as Interval;
    if (perfectClass(iv) !== "5" && fifthAvailable(cfPen, cfPosition))
      add(
        "CP2.CAD.PENULT_FIFTH",
        params.penult_fifth,
        [n - 2],
        `${ivName(iv)} where a fifth was available`,
        [pd],
      );
  }
  const ltPc = (((midi(parsePitch(`${final}4`)) - 1) % 12) + 12) % 12;
  if (lastPen && lastPen.pitch && midi(lastPen.pitch) % 12 === ltPc) {
    const k = sounding.indexOf(lastPen);
    const before = k > 0 ? (sounding[k - 1] as Ev2) : null;
    // the skip inside the penultimate bar (fifth, then third or sixth) is Fux's own formula; 3:1
    // has no such formula, so every skip up into the leading tone is judged [I, rulebook §8]
    if (before && before.pitch && (ternary || before.bar !== lastPen.bar)) {
      const l = melodic(before.pitch, lastPen.pitch);
      if (l.size >= 3 && l.direction > 0)
        add("MEL.LEADING_TONE.SKIP_UP", params.lt_skip_up, [before.bar, n - 2], "", [
          before,
          lastPen,
        ]);
    }
  }
  if (complete) {
    const topM = Math.max(...mids);
    if (topM % 12 === ltPc)
      add(
        "MEL.CLIMAX.LEADING_TONE",
        "warning",
        [(notes[mids.indexOf(topM)] as readonly [number, Pitch | null])[0]],
        "",
        [sounding[mids.indexOf(topM)]],
      );
  } else
    for (const r of [
      "MEL.CLIMAX.LEADING_TONE",
      "MEL.RANGE.AMBITUS",
      "MEL.CLIMAX.REPEATED",
      "CP1.MOTION.SIMILAR_SHARE",
      "MEL.STEPWISE.SHARE",
      "CP1.CLIMAX.COINCIDENT",
      "CP1.CROSSING.EXTENDED",
    ])
      deferred.add(r);
  return { findings: F, deferred };
}

type Note = readonly [number, Pitch | null];

/** The parameters the melodic rules read. */
export type MelodicParams = Pick<
  Params2,
  | "leap_recovery_min_semis"
  | "mel_leap_severity"
  | "double_leap_strict"
  | "leap_share_suggest"
  | "flat_mixed"
  | "flat_mixed_window"
  | "outline_dissonant"
  | "ambitus_warn_semis"
  | "ambitus_error_semis"
  | "dim_leap_return"
  | "minor_sixth_down"
  | "major_sixth_down"
  | "major_sixth_up"
>;

/**
 * The first-species melodic rules (rulebook §3.5) applied to a line of shorter notes: half notes
 * here, quarters in third species (tools/ss_reference.py `melodic_rules`). `evs[k]` is the event
 * of `notes[k]`, passed back to `add` so a finding can point at its notes.
 */
export function melodicRules<E>(
  notes: readonly Note[],
  evs: readonly E[],
  n: number,
  complete: boolean,
  params: MelodicParams,
  add: (
    rule: string,
    sev: Sev,
    bars: readonly number[],
    detail?: string,
    events?: readonly (E | null | undefined)[],
  ) => void,
) {
  const ev = (...ks: number[]) => ks.map((k) => evs[k]);
  const p_ = (k: number) => (notes[k] as Note)[1];
  const b_ = (k: number) => (notes[k] as Note)[0];
  const adjacent = (k: number) => p_(k) !== null && p_(k + 1) !== null;

  for (let k = 0; k + 1 < notes.length; k++) {
    if (!adjacent(k)) continue;
    const [i, p] = [b_(k), p_(k) as Pitch];
    const [j, q] = [b_(k + 1), p_(k + 1) as Pitch];
    const iv = melodic(p, q);
    const d = iv.direction;
    let ok =
      ((iv.quality === "M" || iv.quality === "m") &&
        (iv.simple === 2 || iv.simple === 3) &&
        iv.size <= 3) ||
      (iv.quality === "P" && [1, 4, 5, 8].includes(iv.size)) ||
      (intervalName(iv) === "m6" && d > 0);
    if (iv.size === 1 && iv.quality !== "P") ok = false;
    // Prout §19: a diminished leap whose next note lies within it (dim_leap_return)
    if (
      !ok &&
      params.dim_leap_return &&
      dimLeapReturns(p, q, k + 2 < notes.length ? p_(k + 2) : null)
    )
      ok = true;
    // Q56: Fux leaps down a minor sixth in his second-, third- and fourth-species figures
    // (Figs.41, 42, 57, 75); species 2-5 set this per profile, first species keeps the error
    // The masters (S&S's own settings, Mozart, Kirnberger) leap up a major sixth: major_sixth_up
    // sets it per profile (rule-profile-comparison.md §10)
    const sev: Sev =
      !ok && d < 0 && (intervalName(iv) === "m6" || intervalName(iv) === "M6")
        ? (sixthDownSeverity(intervalName(iv), d, params) ?? "error")
        : !ok && intervalName(iv) === "M6" && d > 0
          ? params.major_sixth_up
          : "error";
    if (!ok && sev !== "off")
      add(
        "MEL.INTERVAL.FORBIDDEN",
        sev,
        [i, j],
        `${intervalName(iv)} ${d > 0 ? "up" : "down"}`,
        ev(k, k + 1),
      );
    const r = k + 2 < notes.length ? p_(k + 2) : null;
    if (iv.semis > params.leap_recovery_min_semis && r) {
      const d2 = melodic(q, r).direction;
      if ((d2 === d || d2 === 0) && !(d2 === d && acceptedOutline(p, q, r)))
        add("MEL.LEAP.RECOVERY", params.mel_leap_severity, [i, b_(k + 2)], "", ev(k, k + 1, k + 2));
    }
    if (r) {
      const iv2 = melodic(q, r);
      if (iv.size >= 3 && iv2.size >= 3 && d === iv2.direction && d !== 0) {
        if (!acceptedOutline(p, q, r))
          add(
            "MEL.LEAP.CONSECUTIVE_SAME_DIR",
            params.mel_leap_severity,
            [i, b_(k + 2)],
            "",
            ev(k, k + 1, k + 2),
          );
        else {
          const s = k + 3 < notes.length ? p_(k + 3) : null;
          if (s && melodic(r, s).direction === d)
            add(
              "MEL.LEAP.OUTLINE_NO_TURN",
              params.mel_leap_severity,
              [i, b_(k + 3)],
              "",
              ev(k, k + 1, k + 2, k + 3),
            );
          if (params.double_leap_strict !== "off" && !(iv.size === 3 && iv2.size === 3))
            add(
              "MEL.LEAP.CONSECUTIVE_STRICT",
              params.double_leap_strict,
              [i, b_(k + 2)],
              "",
              ev(k, k + 1, k + 2),
            );
        }
      }
    }
  }
  let run = 0;
  for (let k = 0; k + 1 < notes.length; k++) {
    const isSkip = adjacent(k) && melodic(p_(k) as Pitch, p_(k + 1) as Pitch).size >= 3;
    run = isSkip ? run + 1 : 0;
    if (run === 3)
      add(
        "MEL.LEAP.RUN",
        "suggestion",
        [b_(k - 2), b_(k + 1)],
        "three skips in a row",
        ev(k - 2, k - 1, k, k + 1),
      );
  }
  const moves: [Pitch, Pitch][] = [];
  for (let k = 0; k + 1 < notes.length; k++)
    if (adjacent(k)) moves.push([p_(k) as Pitch, p_(k + 1) as Pitch]);
  const leaps = moves.filter(([a, b]) => melodic(a, b).size >= 3).length;
  if (complete && moves.length && leaps / moves.length > params.leap_share_suggest)
    add("MEL.STEPWISE.SHARE", "suggestion", [0, n - 1]);

  // B-flat and B-natural close together in one line (Q11) [P]; the window counts notes
  if (params.flat_mixed !== "off")
    for (const [k, j] of flatMixed(
      notes.map(([, p], x) => [x, p] as const),
      params.flat_mixed_window,
    ))
      add(
        "MEL.FLAT.MIXED",
        params.flat_mixed,
        [b_(k), b_(j)],
        `${name(p_(k) as Pitch)} and ${name(p_(j) as Pitch)}`,
        ev(k, j),
      );

  // stepwise tritone outline not continued (Mann n.9 p.35)
  let k = 0;
  while (k < notes.length - 1) {
    const start = k;
    if (!adjacent(k)) {
      k++;
      continue;
    }
    const d0 = melodic(p_(k) as Pitch, p_(k + 1) as Pitch).direction;
    while (k < notes.length - 1 && adjacent(k)) {
      const m = melodic(p_(k) as Pitch, p_(k + 1) as Pitch);
      if (m.size !== 2 || m.direction !== d0) break;
      k++;
    }
    if (k > start) {
      const ov = interval(p_(start) as Pitch, p_(k) as Pitch);
      if ((ov.simple === 4 || ov.simple === 5) && (ov.quality === "A" || ov.quality === "d"))
        add(
          "MEL.OUTLINE.TRITONE",
          "warning",
          [b_(start), b_(k)],
          "",
          ev(...Array.from({ length: k - start + 1 }, (_, x) => start + x)),
        );
    } else k++;
  }

  // dissonant outline between turning points (S&S pp.7-8; Gauldin 16c p.19)
  if (params.outline_dissonant !== "off") {
    const seq: [number, Pitch, number][] = [];
    for (let k = 0; k < notes.length; k++) {
      const [bar, p] = notes[k] as Note;
      if (!p) break;
      const lastP = seq[seq.length - 1];
      if (!lastP || midi(p) !== midi(lastP[1])) seq.push([bar, p, k]);
    }
    const at = (x: number) => seq[x] as [number, Pitch, number];
    const up = (x: number) => (midi(at(x + 1)[1]) > midi(at(x)[1]) ? 1 : -1);
    let x = 0;
    while (x < seq.length - 1) {
      const start = x;
      const d0 = up(x);
      let hasSkip = false;
      while (x < seq.length - 1 && up(x) === d0) {
        if (melodic(at(x)[1], at(x + 1)[1]).size >= 3) hasSkip = true;
        x++;
      }
      const [sb, sp] = at(start);
      const [eb, ep] = at(x);
      // a run that ends on the final is the cadential approach (rulebook §3.5)
      const endsOnFinal = complete && x === seq.length - 1 && eb === n - 1;
      if (hasSkip && x - start >= 2 && !endsOnFinal) {
        const ov = d0 > 0 ? interval(sp, ep) : interval(ep, sp);
        const bad =
          ((ov.simple === 2 || ov.simple === 7) && ov.size > 1) ||
          ((ov.quality === "A" || ov.quality === "d") && !(ov.simple === 5 && ov.quality === "d"));
        if (bad)
          add(
            "MEL.OUTLINE.DISSONANT",
            params.outline_dissonant,
            [sb, eb],
            intervalName(ov),
            seq.slice(start, x + 1).map((q) => evs[q[2]]),
          );
      }
    }
  }

  if (complete) {
    const mids = notes.map(([, p]) => midi(p as Pitch));
    const amb = Math.max(...mids) - Math.min(...mids);
    if (amb > params.ambitus_error_semis) add("MEL.RANGE.AMBITUS", "error", [0, n - 1]);
    else if (amb > params.ambitus_warn_semis) add("MEL.RANGE.AMBITUS", "warning", [0, n - 1]);
    const topM = Math.max(...mids);
    if (mids.filter((m) => m === topM).length > 1)
      add("MEL.CLIMAX.REPEATED", "suggestion", [0, n - 1]);
  }
}
