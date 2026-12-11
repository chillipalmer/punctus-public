/**
 * Third-species (4:1) analysis (rulebook-third-species.md). A line-by-line port of
 * tools/ts_reference.py's `analyse3`, which is the executable twin of the rulebook; the two must
 * report the same findings on every input (third.test.ts runs the fixtures and a random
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
  type MelodicInterval,
} from "../../music/intervals";
import { dia, midi, parsePitch, type Pitch, type Step } from "../../music/pitch";
import { acceptedOutline } from "../rules/melody";
import { tonicChordOpen } from "../rules/cadence";
import { keyRaised } from "../rules/mode";
import { CADENTIAL_RAISE, name } from "../rules/util";
import type { Severity } from "../types";
import { melodicRules, parseBars, type BarTokens, tonicPcOf } from "../second/analyse2";
import { DEFAULT_PARAMS3, type Params3, type Sev } from "./params";

export { parseBars };

/** One position of the counterpoint: a quarter, a half or a whole note, or an opening rest. */
export interface Ev3 {
  bar: number;
  /** The quarter within the bar it starts on: 0 = downbeat, 2 = third quarter. */
  beat: number;
  /** In quarters: 1, 2 or 4. */
  dur: number;
  /** Null: a rest, or a note not yet entered. */
  pitch: Pitch | null;
  rest: boolean;
}

export interface Finding3 {
  rule: string;
  severity: Severity;
  /** 1-based, inclusive. */
  bars: readonly [number, number];
  detail: string;
  /** The counterpoint notes the finding is about, in time order (none for bar-level rules). */
  events: Ev3[];
}

type Add = (
  rule: string,
  sev: Sev,
  bars: readonly number[],
  detail?: string,
  events?: readonly (Ev3 | null | undefined)[],
) => void;

export interface Analysis3 {
  findings: Finding3[];
  deferred: Set<string>;
}

const EMPTY = new Set(["_", "?"]);

export function eventsFrom(bars: readonly BarTokens[]): Ev3[] {
  const evs: Ev3[] = [];
  bars.forEach((toks, i) => {
    const dur = toks.length === 2 ? 2 : toks.length === 1 ? 4 : 1;
    toks.forEach((t, k) => {
      const rest = t === "r";
      evs.push({
        bar: i,
        beat: k * dur,
        dur,
        pitch: rest || EMPTY.has(t) ? null : parsePitch(t),
        rest,
      });
    });
  });
  return evs;
}

const ivName = intervalName;
const same = (p: Pitch, q: Pitch) => midi(p) === midi(q) && dia(p) === dia(q);

export function analyse3(
  final: Step,
  cf: readonly (Pitch | null)[],
  bars: readonly BarTokens[],
  cfPosition: "lower" | "upper",
  fragment = false,
  params: Params3 = DEFAULT_PARAMS3,
  floor: Floor | null = null,
): Analysis3 {
  const F: Finding3[] = [];
  const deferred = new Set<string>();
  const n = cf.length;
  const evs = eventsFrom(bars);

  const add: Add = (rule, sev, barList, detail = "", events = []) => {
    if (sev === "off") return;
    const b = barList.map((x) => x + 1);
    F.push({
      rule,
      severity: sev,
      bars: [b[0] as number, b[b.length - 1] as number],
      detail,
      events: events.filter((x): x is Ev3 => Boolean(x && x.pitch)),
    });
  };
  const lowUp = (e: Ev3): [Pitch, Pitch] => {
    const c = cf[e.bar] as Pitch;
    const p = e.pitch as Pitch;
    return cfPosition === "lower" ? [c, p] : [p, c];
  };
  const ivOf = (e: Ev3 | null | undefined): Interval | null => {
    if (!e || e.pitch === null || !cf[e.bar]) return null;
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
          floorAt(floor, e.bar, e.beat * 2),
          floor.tritone,
        )
      : classify(iv);
  const consonant = (e: Ev3 | null | undefined) => {
    const iv = ivOf(e);
    return iv !== null && !!e && vclass(e, iv) !== "dissonant";
  };
  const direct = (m: string) => m === "similar" || m === "parallel";

  const complete = !fragment && evs.every((e) => e.pitch !== null || e.rest) && bars.length === n;

  // ---- rhythm and texture ------------------------------------------------
  bars.forEach((toks, i) => {
    if (i === n - 1 && !fragment) {
      if (toks.length !== 1 || toks[0] === "r")
        add("CP3.RHYTHM.LAST_BAR", "error", [i], "the last bar holds one whole note");
      return;
    }
    let lead = 0;
    if (i === 0 && toks.length === 4) while (lead < 4 && toks[lead] === "r") lead++;
    if (toks.slice(lead).includes("r"))
      add("CP3.RHYTHM.REST", "error", [i], "a rest only in the opening quarters of the first bar");
    else if (lead > params.rest_quarters)
      add("CP3.RHYTHM.REST", "error", [i], `an opening rest of ${lead} quarters`);
    if (toks.length === 4) return;
    const shape = toks.length === 2 ? "halves" : toks.length === 1 ? "whole" : null;
    if (fragment || i !== n - 2 || shape === null || !params.penult_shapes.includes(shape))
      add("CP3.RHYTHM.BAR", "error", [i], "four quarter notes expected");
  });

  const sounding = evs.filter((e) => !e.rest);
  const openingRest = evs.some((e) => e.rest && e.bar === 0);

  /** Is sounding[k] the dissonance of a cambiata (descending, or ascending if up)?
   * True, false, or null (not decidable yet). */
  const cambiata = (k: number, up: boolean): boolean | null => {
    const e = sounding[k] as Ev3;
    if (k === 0 || k + 1 >= sounding.length) return false;
    const prev = sounding[k - 1] as Ev3;
    const n1 = sounding[k + 1] as Ev3;
    if (k + 2 >= sounding.length && !fragment) return false;
    const n2 = sounding[k + 2] ?? null;
    if (prev.pitch === null || n1.pitch === null) return null;
    const a = melodic(prev.pitch, e.pitch as Pitch);
    const b = melodic(e.pitch as Pitch, n1.pitch);
    const sign = up ? 1 : -1;
    if (!(a.size === 2 && a.direction === sign && b.size === 3 && b.direction === sign))
      return false;
    if (!consonant(prev) || !consonant(n1)) return false;
    if (!n2 || n2.pitch === null) return null;
    const c = melodic(n1.pitch, n2.pitch);
    return c.size === 2 && c.direction === -sign;
  };

  /** Is sounding[k] one of the two neighbours of a double neighbour (S&S pp.59-62)? The figure
   * fills one bar of quarters: the main tone on the downbeat, its upper and lower neighbours (in
   * either order) on the second and third quarters, and the main tone again on the fourth.
   * True, false, or null (not decidable yet). */
  const doubleNeighbour = (k: number): boolean | null => {
    const e = sounding[k] as Ev3;
    if (e.dur !== 1 || (e.beat !== 1 && e.beat !== 2)) return false;
    const q = evs.filter((x) => x.bar === e.bar);
    if (q.length !== 4 || q.some((x) => x.rest)) return false;
    const [q0, q1, q2, q3] = q as [Ev3, Ev3, Ev3, Ev3];
    if (q0.pitch === null || q1.pitch === null || q2.pitch === null) return null;
    const m1 = melodic(q0.pitch, q1.pitch);
    const m2 = melodic(q0.pitch, q2.pitch);
    if (!(m1.size === 2 && m2.size === 2 && m1.direction === -m2.direction)) return false;
    if (!consonant(q0)) return false;
    if (q3.pitch === null) return null;
    return same(q0.pitch, q3.pitch);
  };

  /** The masters' two passing dissonances in a row (double_passing): sounding[k + side] is the
   * other dissonance, and the run goes on by step in the same direction to a consonance at
   * sounding[k + 2 * side]. */
  const doublePassing = (k: number, side: 1 | -1): boolean => {
    const e = sounding[k] as Ev3;
    const x = sounding[k + side];
    const y = sounding[k + 2 * side];
    if (!params.double_passing || !x || !y || x.pitch === null || y.pitch === null) return false;
    if (!consonant(y)) return false;
    const i1 = melodic(e.pitch as Pitch, x.pitch);
    const i2 = melodic(x.pitch, y.pitch);
    return i1.size === 2 && i2.size === 2 && i1.direction === i2.direction;
  };

  // ---- verticals ----------------------------------------------------------
  sounding.forEach((e, k) => {
    const iv = ivOf(e);
    if (!iv) return;
    const p = e.pitch as Pitch;
    const diss = vclass(e, iv) === "dissonant";
    const prev = k > 0 ? (sounding[k - 1] as Ev3) : null;
    const nxt = sounding[k + 1] ?? null;
    if (diss && e.beat === 0)
      add("CP3.VERT.DOWNBEAT_DISSONANCE", "error", [e.bar], ivName(iv), [e]);
    else if (diss && e.beat === 2 && e.dur === 1) {
      // the third quarter (Fux pp.50–51; Jeppesen pp.123–124)
      if (!prev || prev.pitch === null || !nxt || nxt.pitch === null) {
        if (prev && prev.pitch !== null && melodic(prev.pitch, p).size !== 2)
          add("CP3.VERT.THIRD_BEAT", "error", [e.bar], `${ivName(iv)} approached by skip`, [
            prev,
            e,
          ]);
        else if (params.third_beat === "never")
          add("CP3.VERT.THIRD_BEAT", "error", [e.bar], `${ivName(iv)} on the third quarter`, [e]);
        else deferred.add("CP3.VERT.THIRD_BEAT");
      } else {
        const a = melodic(prev.pitch, p);
        const b = melodic(p, nxt.pitch);
        const passing = a.size === 2 && b.size === 2 && a.direction === b.direction;
        const kind = a.direction < 0 ? "lower" : "upper";
        // S&S p.59: a neighbour on the third quarter, used sparingly
        const neighbour =
          params.third_beat === "passing_or_neighbour" &&
          a.size === 2 &&
          b.size === 2 &&
          a.direction !== b.direction &&
          (params.dissonant_neighbour === "both" || params.dissonant_neighbour === kind);
        if (params.double_neighbour && doubleNeighbour(k)) {
          // allowed: one of the two neighbours of a double neighbour
        } else if (params.third_beat === "never")
          add("CP3.VERT.THIRD_BEAT", "error", [e.bar], `${ivName(iv)} on the third quarter`, [e]);
        else if (!passing && !neighbour)
          add("CP3.VERT.THIRD_BEAT", "error", [e.bar], `${ivName(iv)} is not a passing note`, [
            prev,
            e,
            nxt,
          ]);
        else if (!(
          (consonant(prev) || doublePassing(k, -1)) &&
          (consonant(nxt) || doublePassing(k, 1)) &&
          (consonant(prev) || consonant(nxt))
        ))
          add(
            "CP3.VERT.THIRD_BEAT",
            "error",
            [e.bar],
            `${ivName(iv)} without consonant neighbours`,
            [prev, e, nxt],
          );
      }
    } else if (diss) {
      // a weak quarter, or the second half of a penultimate bar of halves
      const neighboursOk = e.dur === 1 ? params.dissonant_neighbour : "none";
      if (!prev || prev.pitch === null || !nxt || nxt.pitch === null) {
        if (prev && prev.pitch !== null && melodic(prev.pitch, p).size !== 2)
          add("CP3.VERT.WEAK_DISSONANCE", "error", [e.bar], `${ivName(iv)} approached by skip`, [
            prev,
            e,
          ]);
        else deferred.add("CP3.VERT.WEAK_DISSONANCE");
        return;
      }
      const a = melodic(prev.pitch, p);
      const b = melodic(p, nxt.pitch);
      if (a.size === 2 && b.size === 2) {
        if (a.direction === b.direction) return; // passing note
        const kind = a.direction < 0 ? "lower" : "upper";
        if (neighboursOk === "both" || neighboursOk === kind) return;
        add(
          "CP3.VERT.WEAK_DISSONANCE",
          "error",
          [e.bar],
          `${ivName(iv)} is ${kind === "upper" ? "an upper" : "a lower"} neighbour note`,
          [prev, e, nxt],
        );
        return;
      }
      if (params.double_neighbour) {
        const dn = doubleNeighbour(k);
        if (dn) return;
        if (dn === null) {
          deferred.add("CP3.VERT.WEAK_DISSONANCE");
          return;
        }
      }
      const down = e.dur === 1 ? cambiata(k, false) : false;
      const up = e.dur === 1 ? cambiata(k, true) : false;
      if (down) return;
      if (up) {
        add(
          "CP3.CAMBIATA.UP",
          params.cambiata_up,
          [e.bar],
          `${name(prev.pitch)}-${name(p)}-${name(nxt.pitch)}`,
          [prev, e, nxt, sounding[k + 2]],
        );
        return;
      }
      if (down === null || up === null) {
        deferred.add("CP3.VERT.WEAK_DISSONANCE");
        return;
      }
      add(
        "CP3.VERT.WEAK_DISSONANCE",
        "error",
        [e.bar],
        `${ivName(iv)} approached or left by skip`,
        [prev, e, nxt],
      );
    }
    if (iv.size === 1 && e.beat === 0 && (fragment || (e.bar > 0 && e.bar < n - 1)))
      add("CP3.VERT.UNISON_DOWNBEAT", "error", [e.bar], "", [e]);
    if (params.spacing_max_twelfth !== "off" && iv.semis > 19)
      add("CP1.SPACING.TWELFTH", params.spacing_max_twelfth, [e.bar], ivName(iv), [e]);
    if (iv.semis > params.spacing_warn_semis)
      add("CP1.SPACING.WIDE", "warning", [e.bar], ivName(iv), [e]);
  });

  // The masters' cadence (cadence_lt_leap; Mozart in S&S p.70, Jeppesen p.126): the leading tone
  // comes on the next-to-last quarter of the penultimate bar, the line skips down a third and leaps
  // up a fourth to the final. The leading tone is then the cadential note.
  let ltEscape: Ev3 | null = null;
  let escape: Ev3 | null = null;
  if (params.cadence_lt_leap && !fragment) {
    const penQ = sounding.filter((e) => e.bar === n - 2);
    const finQ = sounding.find((e) => e.bar === n - 1);
    const lt = penQ[penQ.length - 2];
    const esc = penQ[penQ.length - 1];
    if (lt?.pitch && esc?.pitch && finQ?.pitch) {
      const a = melodic(lt.pitch, finQ.pitch);
      const b = melodic(lt.pitch, esc.pitch);
      const c = melodic(esc.pitch, finQ.pitch);
      if (
        a.size === 2 &&
        a.direction > 0 &&
        b.size === 3 &&
        b.direction < 0 &&
        c.size === 4 &&
        c.direction > 0
      ) {
        ltEscape = lt;
        escape = esc;
      }
    }
  }

  // ---- moves across the bar line (first-species motion rules) -------------
  let similarMoves = 0;
  let totalMoves = 0;
  for (let k = 0; k + 1 < sounding.length; k++) {
    const e = sounding[k] as Ev3;
    const f = sounding[k + 1] as Ev3;
    if (e.pitch === null || f.pitch === null || !cf[e.bar] || !cf[f.bar]) continue;
    if (f.bar === e.bar) continue; // the cantus holds: oblique motion, nothing to judge
    const [lo1, up1] = lowUp(e);
    const [lo2, up2] = lowUp(f);
    const a = interval(lo1, up1);
    const b = interval(lo2, up2);
    const mo = motion(lo1, up1, lo2, up2);
    totalMoves++;
    if (direct(mo)) similarMoves++;
    const pcB = perfectClass(b);
    if (pcB && direct(mo)) {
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
      if (c.size >= 3 && e === escape) {
        // the masters' cadence (cadence_lt_leap)
      } else if (c.size >= 3)
        add("CP1.PERFECT.LEAP_INTO_OCTAVE", "error", [e.bar, f.bar], "", [e, f]);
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
    const [l1, u1, l2, u2] = [lo1, up1, lo2, up2].map(midi) as [number, number, number, number];
    if (params.overlap !== "off" && l1 <= u1 && l2 <= u2 && l1 !== u1 && (l2 > u1 || u2 < l1))
      add("CP1.OVERLAP", params.overlap, [e.bar, f.bar], "", [e, f]);
  }

  // ---- the same perfect consonance with one or two notes between (S&S p.64) ----
  const at = new Map<string, Ev3>();
  const down = new Map<number, Ev3>();
  for (const e of sounding) {
    at.set(`${e.bar}:${e.beat}`, e);
    if (e.beat === 0) down.set(e.bar, e);
  }
  for (let i = 0; i + 1 < n; i++) {
    const f = down.get(i + 1);
    const b = ivOf(f);
    if (!f || !b || !perfectClass(b)) continue;
    const q2 = at.get(`${i}:1`);
    const q3 = at.get(`${i}:2`);
    const q4 = at.get(`${i}:3`);
    // not a bar of quarters: the first-species rules judge it
    if (!q2 || !q3 || !q4 || q3.dur !== 1) continue;
    const [lo2, up2] = lowUp(f);
    let hit = false;
    for (const [src, why] of [
      [q3, "third"],
      [q2, "second"],
    ] as const) {
      const a = ivOf(src);
      if (!a) {
        deferred.add("CP3.PERFECT.NEAR");
        continue;
      }
      if (perfectClass(a) !== perfectClass(b)) continue;
      const [lo1, up1] = lowUp(src);
      if (!direct(motion(lo1, up1, lo2, up2))) continue;
      if (why === "second") {
        if (q4.pitch === null) {
          deferred.add("CP3.PERFECT.NEAR");
          continue;
        }
        if (melodic(q4.pitch, f.pitch as Pitch).size < 3) continue; // not emphasised by a leap
      }
      if (!hit) {
        add(
          "CP3.PERFECT.NEAR",
          params.near_perfects,
          [i, i + 1],
          `${ivName(a)} on the ${why} quarter -> ${ivName(b)} on the next downbeat`,
          why === "second" ? [src, q3, q4, f] : [src, q4, f],
        );
        hit = true;
      }
    }
  }

  // ---- the same perfect consonance on too many downbeats (S&S pp.64–65) ----
  if (params.downbeat_perfect_run !== "off") {
    let run = 0;
    let prevPc: string | null = null;
    for (let i = 0; i < n; i++) {
      const v = ivOf(down.get(i));
      const pc = v ? perfectClass(v) : null;
      run = pc && pc === prevPc ? run + 1 : pc ? 1 : 0;
      prevPc = pc;
      if (run === 3)
        add(
          "CP3.PERFECT.DOWNBEAT_RUN",
          params.downbeat_perfect_run,
          [i - 2, i],
          `three downbeats on a ${pc}`,
          [down.get(i - 2), down.get(i - 1), down.get(i)],
        );
    }
  }

  // ---- the counterpoint as a melody ---------------------------------------
  const notes = sounding.map((e) => [e.bar, e.pitch] as const); // a null pitch breaks adjacency
  melodicRules(notes, sounding, n, complete, { ...params, double_leap_strict: "off" }, add);
  // Jeppesen p.119: no two skips in one direction in quarters, even when they outline a triad
  // (two skips that do not outline one are already MEL.LEAP.CONSECUTIVE_SAME_DIR).
  if (params.double_leap_strict !== "off")
    for (let k = 0; k + 2 < notes.length; k++) {
      const [p, q, r] = [notes[k]?.[1], notes[k + 1]?.[1], notes[k + 2]?.[1]];
      if (!p || !q || !r) continue;
      const a = melodic(p, q);
      const b = melodic(q, r);
      if (
        a.size >= 3 &&
        b.size >= 3 &&
        a.direction === b.direction &&
        a.direction !== 0 &&
        acceptedOutline(p, q, r)
      )
        add(
          "MEL.LEAP.CONSECUTIVE_STRICT",
          params.double_leap_strict,
          [(notes[k] as Note)[0], (notes[k + 2] as Note)[0]],
          `${name(p)}-${name(q)}-${name(r)}`,
          [sounding[k], sounding[k + 1], sounding[k + 2]],
        );
    }

  if (params.repeat === "inherit") {
    let reps = 0;
    for (let k = 0; k + 1 < notes.length; k++) {
      const [, p] = notes[k] as Note;
      const [j, q] = notes[k + 1] as Note;
      if (!p || !q) continue;
      if (same(p, q)) {
        reps++;
        const before = k > 0 ? (notes[k - 1] as Note) : null;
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
      const [i, p] = notes[k] as Note;
      const [j, q] = notes[k + 1] as Note;
      if (p && q && same(p, q))
        add("CP3.MEL.REPEAT", params.repeat, [i, j], `${name(p)} repeated`, [
          sounding[k],
          sounding[k + 1],
        ]);
    }
  }

  for (let k = 0; k + 1 < sounding.length; k++) {
    const e = sounding[k] as Ev3;
    const f = sounding[k + 1] as Ev3;
    if (e.pitch === null || f.pitch === null || e.dur !== 1) continue;
    const iv = melodic(e.pitch, f.pitch);
    // an upward skip from an accented quarter (Jeppesen p.120)
    if ((e.beat === 0 || e.beat === 2) && iv.size >= 3 && iv.direction > 0)
      add(
        "CP3.MEL.SKIP_UP_FROM_ACCENTED",
        params.skip_up_accented,
        [e.bar, f.bar],
        `${name(e.pitch)} up to ${name(f.pitch)}`,
        [e, f],
      );
    // a third down from a weak quarter, then a step up (Jeppesen p.121 n.)
    if (
      (e.beat === 1 || e.beat === 3) &&
      iv.size === 3 &&
      iv.direction < 0 &&
      params.weak_third_down !== "off"
    ) {
      const g = sounding[k + 2] ?? null;
      if (!g || g.pitch === null) {
        if (g || fragment) deferred.add("CP3.MEL.LOWER_THIRD_RECOVERY");
        continue;
      }
      const iv2 = melodic(f.pitch, g.pitch);
      if (!(iv2.size === 2 && iv2.direction > 0))
        add(
          "CP3.MEL.LOWER_THIRD_RECOVERY",
          params.weak_third_down,
          [e.bar, g.bar],
          `${name(e.pitch)}-${name(f.pitch)}-${name(g.pitch)}`,
          [e, f, g],
        );
    }
  }

  // a skip in the direction of a run of four or more stepwise notes (S&S p.65)
  if (params.leap_after_run !== "off")
    for (let k = 3; k + 1 < notes.length; k++) {
      const seg = notes.slice(k - 3, k + 2).map(([, p]) => p);
      if (seg.some((p) => p === null)) continue;
      const ps = seg as Pitch[];
      const moves = [0, 1, 2, 3].map((j) => melodic(ps[j] as Pitch, ps[j + 1] as Pitch));
      const [m0, , , m3] = moves as [MelodicInterval, unknown, unknown, MelodicInterval];
      const d = m0.direction;
      if (
        d !== 0 &&
        moves.slice(0, 3).every((m) => m.size === 2 && m.direction === d) &&
        m3.size >= 3 &&
        m3.direction === d
      )
        add(
          "CP3.MEL.LEAP_AFTER_RUN",
          params.leap_after_run,
          [(notes[k - 3] as Note)[0], (notes[k + 1] as Note)[0]],
          `${name(ps[0] as Pitch)}..${name(ps[3] as Pitch)} then ${name(ps[4] as Pitch)}`,
          sounding.slice(k - 3, k + 2),
        );
    }

  const mids = notes.map(([, p]) => (p ? midi(p) : 0));
  if (complete) {
    if (totalMoves && similarMoves / totalMoves > params.similar_share_suggest)
      add("CP1.MOTION.SIMILAR_SHARE", "suggestion", [0, n - 1]);
    const topM = Math.max(...mids);
    const cfM = cf.map((p) => midi(p as Pitch));
    const top = (notes[mids.indexOf(topM)] as Note)[0];
    if (top === cfM.indexOf(Math.max(...cfM)))
      add("CP1.CLIMAX.COINCIDENT", "suggestion", [top], "", [sounding[mids.indexOf(topM)]]);
    let run = 0;
    for (let i = 0; i < n; i++) {
      const e = down.get(i) ?? sounding.find((x) => x.bar === i);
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
  // the masters' cadence (cadence_lt_leap) makes the leading tone the cadential note
  const lastPen = ltEscape ?? (pens.length ? (pens[pens.length - 1] as Ev3) : null);
  const raise = CADENTIAL_RAISE[final];
  for (const e of sounding) {
    const p = e.pitch;
    if (!p || p.alter === 0) continue;
    if (p.step === "B" && p.alter === -1) continue;
    const cadential = raise !== undefined && p.step === raise && p.alter === 1;
    // the sharp on the last note of the penultimate bar, or earlier in that bar when the last
    // note is the same raised leading tone (S&S p.68)
    if (
      cadential &&
      !fragment &&
      e.bar === n - 2 &&
      lastPen?.pitch &&
      lastPen.pitch.step === p.step &&
      lastPen.pitch.alter === 1
    )
      continue;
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
    const imperfectOk =
      params.open_imperfect_after_rest && openingRest && classify(iv) === "imperfect";
    if (
      !allowed.includes(perfectClass(iv) ?? "") &&
      !imperfectOk &&
      !(params.open_tonic_chord && tonicChordOpen(lowUp(first)[0], iv, tonicPcOf(final)))
    )
      add("CP3.OPEN.INTERVAL", "error", [0], ivName(iv), [first]);
  } else deferred.add("CP3.OPEN.INTERVAL");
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
  const ltPc = (((midi(parsePitch(`${final}4`)) - 1) % 12) + 12) % 12;
  if (lastPen && lastPen.pitch && midi(lastPen.pitch) % 12 === ltPc) {
    const k = sounding.indexOf(lastPen);
    const before = k > 0 ? (sounding[k - 1] as Ev3) : null;
    if (before && before.pitch) {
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
      add("MEL.CLIMAX.LEADING_TONE", "warning", [(notes[mids.indexOf(topM)] as Note)[0]], "", [
        sounding[mids.indexOf(topM)],
      ]);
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
