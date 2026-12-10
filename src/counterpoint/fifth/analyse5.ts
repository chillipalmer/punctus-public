/**
 * Fifth-species (florid counterpoint) analysis (rulebook-fifth-species.md). A line-by-line port
 * of tools/s5_reference.py's `analyse5`, which is the executable twin of the rulebook; the two
 * must report the same findings on every input (fifth.test.ts runs the fixtures and a random
 * differential comparison). Bars are 0-based inside and 1-based in findings.
 *
 * Counterpoint tokens: "x/d", where x is a pitch, "r" (a rest), "~" (the previous note tied over)
 * or "_" (a note not yet entered), and d is the value: 1, 2, 2. (dotted half), 4 or 8. Positions
 * within the bar are counted in eighths, 0 to 7.
 */
import {
  classify,
  classifyOver,
  type Floor,
  interval,
  intervalName,
  melodic,
  motion,
  perfectClass,
  type Interval,
} from "../../music/intervals";
import { dia, midi, parsePitch, type Pitch, type Step } from "../../music/pitch";
import { bassDominantClose, tonicChordOpen } from "../rules/cadence";
import { keyRaised } from "../rules/mode";
import { CADENTIAL_RAISE, name } from "../rules/util";
import type { Severity } from "../types";
import { melodicRules, tonicPcOf } from "../second/analyse2";
import { ltUp, suspForm } from "../fourth/analyse4";
import { DEFAULT_PARAMS5, type Params5, type Sev } from "./params";

export type BarTokens5 = readonly string[];

/** One note, rest or empty slot of the counterpoint. */
export interface Ev5 {
  bar: number;
  /** Start within the bar, in eighths (0..7). */
  pos: number;
  /** Length in eighths: 1, 2, 4, 6 or 8 (3 for a dotted quarter, which is reported). */
  dur: number;
  /** Null: a rest, or a note not yet entered. */
  pitch: Pitch | null;
  rest: boolean;
  /** Held over from the previous note: no new attack. */
  tied: boolean;
  token: string;
}

export interface Finding5 {
  rule: string;
  severity: Severity;
  /** 1-based, inclusive. */
  bars: readonly [number, number];
  detail: string;
  /** The counterpoint notes the finding is about, in time order (none for bar-level rules). */
  events: Ev5[];
}

type Add = (
  rule: string,
  sev: Sev,
  bars: readonly number[],
  detail?: string,
  events?: readonly (Ev5 | null | undefined)[],
) => void;

export interface Analysis5 {
  findings: Finding5[];
  deferred: Set<string>;
}

export const DUR5: Readonly<Record<string, number>> = { "1": 8, "2.": 6, "2": 4, "4": 2, "8": 1 };
const VALUE_NAME: Readonly<Record<number, string>> = {
  8: "whole note",
  6: "dotted half",
  4: "half note",
  2: "quarter",
  1: "eighth",
};
const EMPTY = new Set(["_", "?"]);

export function parseBars5(s: string): string[][] {
  return s.split("|").map((b) => b.split(/\s+/).filter(Boolean));
}

/** The events of a line, and the tokens whose value is not a fifth-species value. */
export function eventsFrom5(bars: readonly BarTokens5[]): {
  evs: Ev5[];
  bad: [number, string][];
} {
  const evs: Ev5[] = [];
  const bad: [number, string][] = [];
  let prev: Ev5 | null = null;
  bars.forEach((toks, i) => {
    let pos = 0;
    for (const t of toks) {
      const slash = t.indexOf("/");
      const x = slash < 0 ? t : t.slice(0, slash);
      const d = slash < 0 ? "" : t.slice(slash + 1);
      let dur = DUR5[d];
      if (dur === undefined) {
        bad.push([i, t]);
        dur = d === "4." ? 3 : 2;
      }
      let e: Ev5;
      if (x === "~")
        e = {
          bar: i,
          pos,
          dur,
          pitch: prev && !prev.rest ? prev.pitch : null,
          rest: false,
          tied: true,
          token: t,
        };
      else if (x === "r") e = { bar: i, pos, dur, pitch: null, rest: true, tied: false, token: t };
      else
        e = {
          bar: i,
          pos,
          dur,
          pitch: EMPTY.has(x) ? null : parsePitch(x),
          rest: false,
          tied: false,
          token: t,
        };
      evs.push(e);
      prev = e;
      pos += dur;
    }
  });
  return { evs, bad };
}

const ivName = intervalName;
const same = (p: Pitch | null | undefined, q: Pitch | null | undefined) =>
  !!p && !!q && midi(p) === midi(q) && dia(p) === dia(q);
const ALTERED = new Set(["A", "d", "AA", "dd"]);
const fmt = (x: number) => String(Math.round(x * 1000) / 1000);

export function analyse5(
  final: Step,
  cf: readonly (Pitch | null)[],
  bars: readonly BarTokens5[],
  cfPosition: "lower" | "upper",
  fragment = false,
  params: Params5 = DEFAULT_PARAMS5,
  floor: Floor | null = null,
): Analysis5 {
  const F: Finding5[] = [];
  const deferred = new Set<string>();
  const n = cf.length;
  const { evs, bad } = eventsFrom5(bars);

  const add: Add = (rule, sev, barList, detail = "", events = []) => {
    if (sev === "off") return;
    const b = barList.map((x) => x + 1);
    F.push({
      rule,
      severity: sev,
      bars: [b[0] as number, b[b.length - 1] as number],
      detail,
      events: events.filter((x): x is Ev5 => Boolean(x && x.pitch)),
    });
  };
  const lowUp = (e: Ev5): [Pitch, Pitch] => {
    const c = cf[e.bar] as Pitch;
    const p = e.pitch as Pitch;
    return cfPosition === "lower" ? [c, p] : [p, c];
  };
  const ivOf = (e: Ev5 | null | undefined): Interval | null => {
    if (!e || e.pitch === null || e.bar >= n || !cf[e.bar]) return null;
    const [lo, up] = lowUp(e);
    return interval(lo, up);
  };
  /** classify(), reckoned from the third voice where there is one (three voices). */
  const vclass = (e: { bar: number; pitch: Pitch | null }, iv: Interval) =>
    floor
      ? classifyOver(iv, cf[e.bar] as Pitch, e.pitch as Pitch, floor.pitches[e.bar], floor.tritone)
      : classify(iv);
  const diss = (e: Ev5 | null | undefined) => {
    const iv = ivOf(e);
    return iv !== null && !!e && vclass(e, iv) === "dissonant";
  };
  const consonant = (e: Ev5 | null | undefined) => {
    const iv = ivOf(e);
    return iv !== null && !!e && vclass(e, iv) !== "dissonant";
  };
  const direct = (m: string) => m === "similar" || m === "parallel";

  const complete = !fragment && evs.every((e) => e.pitch !== null || e.rest) && bars.length === n;
  // each bar's events, and each event by bar and position, built once: the solver analyses a
  // line at every step of its search, so these lookups are its innermost loop
  const byBar: Ev5[][] = [];
  const at = new Map<number, Ev5>();
  for (const e of evs) {
    (byBar[e.bar] ??= []).push(e);
    at.set(e.bar * 1024 + e.pos, e);
  }
  const none: readonly Ev5[] = [];
  const inBar = (i: number): readonly Ev5[] => byBar[i] ?? none;
  const atp = (bar: number, pos: number) => at.get(bar * 1024 + pos);
  const index = new Map(evs.map((e, k) => [e, k] as const));
  const before = (e: Ev5) => {
    const k = index.get(e) as number;
    return k > 0 ? (evs[k - 1] as Ev5) : null;
  };
  const after = (e: Ev5) => {
    const k = index.get(e) as number;
    return k + 1 < evs.length ? (evs[k + 1] as Ev5) : null;
  };

  // ---- rhythm and texture ------------------------------------------------
  for (const [i, t] of bad)
    add(
      "CP5.RHYTHM.VALUE",
      "error",
      [i],
      `${t}: the values are whole, half, dotted half, quarter and eighth`,
    );
  bars.forEach((_toks, i) => {
    const bar = inBar(i);
    const total = bar.reduce((s, e) => s + e.dur, 0);
    if (i === n - 1 && !fragment) {
      const b0 = bar[0];
      if (bar.length !== 1 || !b0 || b0.dur !== 8 || b0.rest)
        add("CP5.RHYTHM.LAST_BAR", "error", [i], "the last bar holds one whole note", bar);
      else if (b0.tied)
        add("CP5.RHYTHM.LAST_BAR", "error", [i], "the final is struck, not tied over", bar);
      return;
    }
    if (total !== 8) add("CP5.RHYTHM.BAR", "error", [i], `the bar holds ${total} eighths, not 8`);
    let pairs = 0;
    // four eighths on the second half, counted as one group (four_eighths; Prout §§304-305)
    let quad = new Set<Ev5>();
    if (params.four_eighths) {
      const run = bar.filter((e) => !e.rest && e.dur === 1 && e.pos >= 4 && e.pos <= 7);
      if (run.length === 4) {
        quad = new Set(run);
        pairs++;
      }
    }
    for (const e of bar) {
      if (quad.has(e)) continue;
      if (e.rest) {
        if (!(i === 0 && e.pos === 0 && (e.dur === 4 || e.dur === 2)))
          add(
            "CP5.RHYTHM.REST",
            "error",
            [i],
            "only a half or quarter rest at the start of the first bar",
          );
        continue;
      }
      let why: string | null = null;
      if (e.dur === 8 && e.pos === 0)
        add("CP5.RHYTHM.WHOLE", params.whole, [i], "a whole note before the last bar", [e]);
      else if (e.dur === 6 && e.pos !== 0) why = "a dotted half begins a bar";
      else if (e.dur === 4 && e.pos !== 0 && e.pos !== 4)
        why = "a half note begins on the first or third quarter";
      else if ((e.dur === 2 || e.dur === 3) && e.pos % 2) why = "a quarter begins on a quarter";
      else if (e.dur === 1) {
        const nxt = after(e);
        const prv = before(e);
        if ((e.pos === 2 || e.pos === 6) && nxt && nxt.bar === i && nxt.dur === 1) pairs++;
        else if (
          (e.pos === 3 || e.pos === 7) &&
          prv &&
          prv.bar === i &&
          prv.dur === 1 &&
          prv.pos === e.pos - 1
        ) {
          /* the second eighth of a pair */
        } else why = "eighths come in pairs on the second or fourth quarter";
      }
      if (why) add("CP5.RHYTHM.PLACE", "error", [i], `${e.token}: ${why}`, [e]);
    }
    if (pairs > 1)
      add("CP5.EIGHTH.COUNT", params.eighth_count, [i], `${pairs} pairs of eighths in one bar`);
  });
  const ev0 = evs[0];
  if (!fragment && ev0 && !ev0.rest)
    add("CP5.RHYTHM.OPEN_REST", params.open_rest, [0], "begin after a rest", [ev0]);

  // ties: a half on the third quarter tied over the bar line into a half or a quarter
  for (const e of evs) {
    if (!e.tied) continue;
    const p = before(e);
    if (!p || p.rest) add("CP5.TIE.VALUE", "error", [e.bar], "nothing to tie from", [e]);
    else if (e.bar === n - 1 && !fragment) continue;
    else if (e.pos !== 0 || p.pos !== 4 || p.dur !== 4)
      add(
        "CP5.TIE.VALUE",
        "error",
        [e.bar],
        "only a half on the third quarter is tied, over the bar line",
        [p, e],
      );
    else if (e.dur !== 4 && e.dur !== 2)
      add(
        "CP5.TIE.VALUE",
        "error",
        [e.bar],
        `a half tied to a ${VALUE_NAME[e.dur] ?? "note"}: tie it to a half or a quarter`,
        [p, e],
      );
  }

  // two quarters, then a half that is not tied over
  for (let i = 0; i < bars.length; i++) {
    if (!fragment && i >= n - 2) continue;
    const e0 = atp(i, 0);
    const e2 = atp(i, 2);
    const e4 = atp(i, 4);
    if (!e0 || !e2 || !e4 || e0.rest || e0.tied) continue;
    if (e0.dur !== 2 || e2.dur > 2 || e4.dur !== 4 || e4.rest) continue;
    if (e0.pitch === null || e2.pitch === null || e4.pitch === null) {
      deferred.add("CP5.RHYTHM.SHORT_LONG");
      continue;
    }
    const nxt = after(e4);
    if (!nxt) {
      if (fragment) deferred.add("CP5.RHYTHM.SHORT_LONG");
      continue;
    }
    if (nxt.pitch === null && !nxt.tied && !nxt.rest) deferred.add("CP5.RHYTHM.SHORT_LONG");
    else if (!nxt.tied)
      add(
        "CP5.RHYTHM.SHORT_LONG",
        params.short_long,
        [i],
        "two quarters, then a half not tied over",
        [e0, e2, e4],
      );
  }

  // one value for too long; eighths count as quarters
  if (params.uniform_max) {
    const body = evs.filter((e) => !e.rest && (fragment || e.bar < n - 1));
    const val = (e: Ev5) => (e.dur === 1 ? 2 : e.dur);
    let k = 0;
    while (k < body.length) {
      const bk = body[k] as Ev5;
      if (bk.pitch === null) {
        deferred.add("CP5.RHYTHM.UNIFORM");
        k++;
        continue;
      }
      const v = val(bk);
      let j = k;
      let length = 0;
      while (j < body.length && (body[j] as Ev5).pitch !== null && val(body[j] as Ev5) === v) {
        length += (body[j] as Ev5).dur;
        j++;
      }
      if (length > params.uniform_max && v !== 8)
        add(
          "CP5.RHYTHM.UNIFORM",
          params.uniform,
          [bk.bar, (body[j - 1] as Ev5).bar],
          `${fmt(length / 8)} bars of ${VALUE_NAME[v] ?? "note"}s`,
        );
      k = j;
    }
  }

  // the same mixed rhythm in two bars in a row
  const pattern = (i: number) =>
    inBar(i)
      .map((e) => `${e.pos},${e.dur},${e.tied},${e.rest}`)
      .join(";");
  const lastBody = bars.length - (fragment ? 0 : 1);
  for (let i = 0; i < lastBody - 1; i++) {
    if ([...inBar(i), ...inBar(i + 1)].some((e) => e.pitch === null && !e.rest)) continue;
    if (pattern(i) === pattern(i + 1) && new Set(inBar(i).map((e) => e.dur)).size > 1)
      add("CP5.RHYTHM.REPEAT", params.rhythm_repeat, [i, i + 1], "the same rhythm twice in a row");
  }

  const sounding = evs.filter((e) => !e.rest);
  const attacks = sounding.filter((e) => !e.tied);
  const sIndex = new Map(sounding.map((e, k) => [e, k] as const));
  const sPrev = (e: Ev5) => {
    const k = sIndex.get(e) as number;
    return k > 0 ? (sounding[k - 1] as Ev5) : null;
  };
  const sNext = (e: Ev5) => {
    const k = sIndex.get(e) as number;
    return k + 1 < sounding.length ? (sounding[k + 1] as Ev5) : null;
  };
  /** An unaccented quarter approached by step from above and struck again by the next note. */
  const anticipation = (e: Ev5) => {
    if (e.dur !== 2 || (e.pos !== 2 && e.pos !== 6) || e.tied) return false;
    const p = sPrev(e);
    const q = sNext(e);
    if (!p || !q || p.pitch === null || e.pitch === null || q.tied) return false;
    const iv = melodic(p.pitch, e.pitch);
    return iv.size === 2 && iv.direction < 0 && same(e.pitch, q.pitch);
  };
  /** Could e still be an anticipation, once the empty note before it is entered? */
  const anticipationOpen = (e: Ev5) => {
    if (e.dur !== 2 || (e.pos !== 2 && e.pos !== 6) || e.tied) return false;
    const p = sPrev(e);
    const q = sNext(e);
    return !!p && !!q && p.pitch === null && e.pitch !== null && !q.tied && same(e.pitch, q.pitch);
  };

  // ---- eighths ----
  for (const e of sounding) {
    if (e.dur !== 1 || e.pitch === null) continue;
    const p = sPrev(e);
    const q = sNext(e);
    const first = e.pos === 2 || e.pos === 6;
    if (first && p && p.pitch !== null && melodic(p.pitch, e.pitch).size > 2)
      add("CP5.EIGHTH.MOTION", params.eighth_leap_in, [e.bar], `a leap into ${name(e.pitch)}`, [
        p,
        e,
      ]);
    if (q && q.pitch !== null) {
      const iv = melodic(e.pitch, q.pitch);
      if (iv.size !== 2)
        add(
          "CP5.EIGHTH.MOTION",
          "error",
          [e.bar],
          `${name(e.pitch)} to ${name(q.pitch)}: an eighth moves on by step`,
          [e, q],
        );
      else if (first && iv.direction > 0) {
        const r = sNext(q);
        if (r && r.pitch !== null && melodic(q.pitch, r.pitch).direction < 0)
          add(
            "CP5.EIGHTH.MOTION",
            params.eighth_upper_neighbour,
            [e.bar],
            `${name(e.pitch)}-${name(q.pitch)}-${name(r.pitch)}: the upper eighth turns back`,
            [e, q, r],
          );
      }
    }
  }

  // ---- suspensions (tied dissonances on the downbeat) ---------------------
  const judged = new Set<Ev5>();
  const forms = new Map<number, string>();
  const suspensions = new Map<number, [Ev5 | null, Ev5]>();
  for (const e of evs) {
    if (!e.tied || e.pos !== 0 || e.pitch === null || e.bar >= n || !cf[e.bar] || !diss(e))
      continue;
    if (!fragment && e.bar === n - 1) continue;
    const prep = before(e);
    if (prep && diss(prep)) continue; // reported on the preparation
    let res = atp(e.bar, 4) ?? null;
    const decor = inBar(e.bar).filter((x) => x.pos > e.pos && x.pos < 4);
    if (!res || res.pitch === null || decor.some((x) => x.pitch === null)) {
      deferred.add("CP5.SUSP.RESOLUTION");
      continue;
    }
    judged.add(res);
    for (const x of decor) judged.add(x);
    const iv = ivOf(e) as Interval;
    const step = melodic(e.pitch, res.pitch as Pitch);
    if (step.size === 2 && step.direction < 0 && !diss(res)) {
      for (const x of decor)
        if (x.dur >= 2 && diss(x))
          add(
            "CP5.SUSP.DECORATION",
            "error",
            [e.bar],
            `${name(x.pitch as Pitch)} (${ivName(ivOf(x) as Interval)}): a decorating quarter must be consonant`,
            [e, x, res],
          );
      const d0 = decor[0];
      if (d0) {
        const l = melodic(e.pitch, d0.pitch as Pitch);
        if (l.size > 2 && l.direction > 0)
          add(
            "CP5.SUSP.DECORATION",
            params.decoration_leap_up,
            [e.bar],
            `${name(e.pitch)} leaps up to ${name(d0.pitch as Pitch)}`,
            [e, d0, res],
          );
      }
    } else if (ltUp(e.pitch, res.pitch as Pitch, final, params.lt_suspension_up) && !diss(res)) {
      forms.set(e.bar, "LT"); // the leading tone rising to the tonic (Prout §298)
      suspensions.set(e.bar, [prep, res]);
      continue;
    } else {
      const d0 = decor[0] ?? null;
      const m0 = d0 ? melodic(e.pitch, d0.pitch as Pitch) : null;
      const early =
        d0 !== null &&
        m0 !== null &&
        // a quarter, or (Q58, Fux Fig.85) the first of two eighths, on the second quarter
        (d0.dur === 2 || d0.dur === 1) &&
        m0.size === 2 &&
        m0.direction < 0 &&
        !diss(d0);
      if (early && d0) {
        add(
          "CP5.SUSP.EARLY_RESOLUTION",
          params.early_resolution,
          [e.bar],
          `${ivName(iv)} resolves on the second quarter`,
          [prep, e, d0],
        );
        judged.delete(res); // the note on the third quarter is judged as any other
        res = d0;
      } else {
        let why: string;
        if (diss(res) && step.size === 2 && step.direction < 0)
          why = `to a dissonance (${ivName(ivOf(res) as Interval)})`;
        else why = step.direction > 0 ? "up" : step.size > 2 ? "by skip" : "not at all";
        add(
          "CP5.SUSP.RESOLUTION",
          "error",
          [e.bar],
          `${ivName(iv)} resolves ${why}; it must step down to a consonance`,
          [prep, e, res],
        );
        continue;
      }
    }
    const form = suspForm(e.pitch, cf[e.bar] as Pitch);
    forms.set(e.bar, form);
    suspensions.set(e.bar, [prep, res]);
    const sev = (
      {
        "9-8": params.susp_9_8,
        "2-1": params.susp_2_1,
        "4-5": params.susp_4_5,
        "7-8": params.susp_7_8,
      } as Record<string, Sev>
    )[form];
    if (sev) add("CP4.SUSP.KIND", sev, [e.bar], `a ${form} suspension`, [prep, e, res]);
    if (ALTERED.has(iv.quality))
      add("CP4.SUSP.ALTERED", params.susp_altered, [e.bar], `${ivName(iv)} (${form})`, [
        prep,
        e,
        res,
      ]);
  }

  for (const [i, [prep, res]] of suspensions) {
    const a = ivOf(prep);
    const b = ivOf(res);
    if (!(a && b && perfectClass(a) && perfectClass(a) === perfectClass(b))) continue;
    // Q57: fifths around a 4-5 suspension below, as Fux writes them (Fig.76)
    const sev: Sev =
      perfectClass(a) === "5" && forms.get(i) === "4-5" ? params.suspended_fifths_4_5 : "error";
    if (sev !== "off")
      add(
        "CP4.PERFECT.SUSPENDED",
        sev,
        [i - 1, i],
        `${ivName(a)}, then ${ivName(b)}: the dissonance does not separate them`,
        [prep, res],
      );
  }

  // ---- other dissonances ----------------------------------------------------
  /** Is e the dissonance of a cambiata? true, false or null (not decidable yet). */
  const cambiata = (e: Ev5, up: boolean): boolean | null => {
    const prev = sPrev(e);
    const n1 = sNext(e);
    if (e.dur !== 2 || !prev || !n1) return false;
    if (prev.pitch === null || n1.pitch === null) return null;
    const a = melodic(prev.pitch, e.pitch as Pitch);
    const b = melodic(e.pitch as Pitch, n1.pitch);
    const sign = up ? 1 : -1;
    if (!(a.size === 2 && a.direction === sign && b.size === 3 && b.direction === sign))
      return false;
    if (!consonant(prev) || !consonant(n1)) return false;
    const n2 = sNext(n1);
    if (!n2) return fragment ? null : false;
    if (n2.pitch === null) return null;
    const c = melodic(n1.pitch, n2.pitch);
    return c.size === 2 && c.direction === -sign;
  };

  for (const e of sounding) {
    if (e.tied || judged.has(e) || e.pitch === null) continue;
    const iv = ivOf(e);
    if (!iv || vclass(e, iv) !== "dissonant") continue;
    if (e.pos === 0) {
      if (!fragment && e.bar === n - 1) continue;
      // the note before it is not entered yet: it may still be tied over into this one
      if (sPrev(e)?.pitch === null) {
        deferred.add("CP5.VERT.DOWNBEAT_DISSONANCE");
        continue;
      }
      add(
        "CP5.VERT.DOWNBEAT_DISSONANCE",
        "error",
        [e.bar],
        `${ivName(iv)} struck, not tied over from a consonance`,
        [e],
      );
      continue;
    }
    const prev = sPrev(e);
    const nxt = sNext(e);
    if (nxt && nxt.tied) {
      add(
        "CP5.VERT.WEAK_DISSONANCE",
        "error",
        [e.bar],
        `${ivName(iv)} tied over: a suspension is prepared by a consonance`,
        [e, nxt],
      );
      continue;
    }
    if (!prev || prev.pitch === null) {
      deferred.add("CP5.VERT.WEAK_DISSONANCE");
      continue;
    }
    const a = melodic(prev.pitch, e.pitch);
    if (e.dur === 1) {
      if (a.size !== 2 && (e.pos === 2 || e.pos === 6))
        add(
          "CP5.VERT.WEAK_DISSONANCE",
          "error",
          [e.bar],
          `${ivName(iv)} on an eighth approached by skip`,
          [prev, e],
        );
      continue;
    }
    if (!nxt || nxt.pitch === null) {
      if (a.size !== 2)
        add("CP5.VERT.WEAK_DISSONANCE", "error", [e.bar], `${ivName(iv)} approached by skip`, [
          prev,
          e,
        ]);
      else deferred.add("CP5.VERT.WEAK_DISSONANCE");
      continue;
    }
    const b = melodic(e.pitch, nxt.pitch);
    const passing = a.size === 2 && b.size === 2 && a.direction === b.direction;
    if (e.dur >= 4) {
      if (!passing) {
        const why =
          a.size !== 2
            ? "approached by skip"
            : b.size !== 2
              ? "left by skip"
              : "a neighbour note, not a passing note";
        add("CP5.VERT.WEAK_DISSONANCE", "error", [e.bar], `${ivName(iv)} on a half ${why}`, [
          prev,
          e,
          nxt,
        ]);
      } else if (prev.dur <= 2)
        add(
          "CP5.VERT.WEAK_DISSONANCE",
          params.half_after_quarter,
          [e.bar],
          `${ivName(iv)} on a half after a quarter`,
          [prev, e, nxt],
        );
      continue;
    }
    if (e.pos === 4) {
      let ok: boolean;
      let why: string;
      if (params.third_quarter === "after_half_descending") {
        ok = passing && a.direction < 0 && prev.pos === 0 && prev.dur === 4 && prev.bar === e.bar;
        why = "only a descending passing note after an accented half";
      } else if (params.third_quarter === "passing_or_neighbour") {
        // S&S p.59 (third species, which governs quarters, p.105): a neighbour too, sparingly
        const kind = a.direction < 0 ? "lower" : "upper";
        const neighbour =
          a.size === 2 &&
          b.size === 2 &&
          a.direction !== b.direction &&
          (params.dissonant_neighbour === "both" || params.dissonant_neighbour === kind);
        ok = (passing || neighbour) && consonant(prev) && consonant(nxt);
        why = "only a passing or neighbour note between consonances";
      } else {
        ok = passing && consonant(prev) && consonant(nxt);
        why = "only a passing note between consonances";
      }
      // the masters' neighbour after an accented half (third_quarter_neighbour; Zarlino)
      if (
        !ok &&
        params.third_quarter_neighbour &&
        a.size === 2 &&
        b.size === 2 &&
        a.direction !== b.direction &&
        prev.pos === 0 &&
        prev.dur === 4 &&
        prev.bar === e.bar &&
        consonant(prev) &&
        consonant(nxt)
      )
        ok = true;
      if (!ok)
        add(
          "CP5.VERT.THIRD_QUARTER",
          "error",
          [e.bar],
          `${ivName(iv)} on the third quarter: ${why}`,
          [prev, e, nxt],
        );
      continue;
    }
    if (passing || anticipation(e)) continue;
    if (a.size === 2 && b.size === 2) {
      const kind = a.direction < 0 ? "lower" : "upper";
      const allowed = params.dissonant_neighbour;
      if (allowed === "lower_or_upper_before_long" && (kind === "lower" || nxt.dur >= 4)) continue;
      if (allowed === "lower" && kind === "lower") continue;
      if (allowed === "both") continue;
      add(
        "CP5.VERT.WEAK_DISSONANCE",
        "error",
        [e.bar],
        `${ivName(iv)} is ${kind === "upper" ? "an upper" : "a lower"} neighbour note`,
        [prev, e, nxt],
      );
      continue;
    }
    const downC = cambiata(e, false);
    const upC = cambiata(e, true);
    if (downC) continue;
    if (upC) {
      add(
        "CP3.CAMBIATA.UP",
        params.cambiata_up,
        [e.bar],
        `${name(prev.pitch)}-${name(e.pitch)}-${name(nxt.pitch)}`,
        [prev, e, nxt],
      );
      continue;
    }
    if (downC === null || upC === null) {
      deferred.add("CP5.VERT.WEAK_DISSONANCE");
      continue;
    }
    add("CP5.VERT.WEAK_DISSONANCE", "error", [e.bar], `${ivName(iv)} approached or left by skip`, [
      prev,
      e,
      nxt,
    ]);
  }

  // unisons and spacing
  for (const e of sounding) {
    const iv = ivOf(e);
    if (!iv) continue;
    if (iv.size === 1 && !e.tied) {
      if (e.pos === 0 && (fragment || (e.bar > 0 && e.bar < n - 1)))
        add("CP5.VERT.UNISON", "error", [e.bar], "a unison struck on the downbeat", [e]);
      else if (e.pos !== 0) {
        const q = sNext(e);
        if (q && q.pitch !== null && !q.tied && melodic(e.pitch as Pitch, q.pitch).size > 2)
          add("CP5.VERT.UNISON", params.unison_exit, [e.bar], "a unison left by skip", [e, q]);
      }
    }
    if (params.spacing_max_twelfth !== "off" && iv.semis > 19)
      add("CP1.SPACING.TWELFTH", params.spacing_max_twelfth, [e.bar], ivName(iv), [e]);
    if (iv.semis > params.spacing_warn_semis)
      add("CP1.SPACING.WIDE", "warning", [e.bar], ivName(iv), [e]);
  }

  // ---- moves across the bar line where the counterpoint is struck ---------------
  for (const f of attacks) {
    if (f.pos !== 0 || f.bar === 0 || f.pitch === null || f.bar >= n) continue;
    const e = sPrev(f);
    if (!e || e.pitch === null || e.bar !== f.bar - 1 || !cf[e.bar] || !cf[f.bar]) continue;
    const [lo1, up1] = lowUp(e);
    const [lo2, up2] = lowUp(f);
    const a = interval(lo1, up1);
    const b = interval(lo2, up2);
    const mo = motion(lo1, up1, lo2, up2);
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
        `${ivName(a)}->${ivName(b)}`,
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
    const bassV =
      params.cadence_bass_dominant &&
      !fragment &&
      f.bar === n - 1 &&
      cfPosition === "upper" &&
      bassDominantClose(e.pitch as Pitch, f.pitch as Pitch, tonicPcOf(final));
    if (
      (pcB === "1" || pcB === "8") &&
      mo === "contrary" &&
      a.semis > b.semis &&
      c.size >= 3 &&
      !bassV
    )
      add("CP1.PERFECT.LEAP_INTO_OCTAVE", "error", [e.bar, f.bar], `cpt skips ${ivName(c)}`, [
        e,
        f,
      ]);
  }

  // cross relations at every change of cantus note
  for (let i = 0; i + 1 < Math.min(bars.length, n); i++) {
    const bi = inBar(i);
    const e = bi[bi.length - 1];
    const f = inBar(i + 1)[0];
    if (!e || !f || e.pitch === null || f.pitch === null || !cf[i] || !cf[i + 1]) continue;
    const [lo1, up1] = lowUp(e);
    const [lo2, up2] = lowUp(f);
    for (const [x, y] of [
      [lo1, up2],
      [up1, lo2],
    ] as const)
      if (x.step === y.step && x.alter !== y.alter)
        add("CP1.CROSS_RELATION.CHROMATIC", "error", [i, i + 1], `${name(x)}/${name(y)}`, [e, f]);
  }

  // ---- perfect consonances close together -----------------------------------
  for (let i = 0; i + 1 < Math.min(bars.length, n); i++) {
    const p = atp(i, 4);
    const t = atp(i + 1, 0);
    const q = atp(i + 1, 2);
    if (!p || !t || !q || p.dur !== 4 || !t.tied || t.dur !== 2 || q.tied || q.dur !== 2) continue;
    if (t.pitch === null) continue;
    const a = ivOf(p);
    const b = ivOf(q);
    if (!a || !b || !perfectClass(a) || perfectClass(a) !== perfectClass(b)) continue;
    if (melodic(t.pitch, q.pitch as Pitch).size > 2)
      add(
        "CP5.PERFECT.AFTERBEAT",
        params.afterbeat_perfects,
        [i, i + 1],
        `${ivName(a)}, then ${ivName(b)} after a leap, one quarter between`,
        [p, t, q],
      );
  }

  for (let i = 0; i + 1 < Math.min(bars.length, n); i++) {
    const f = atp(i + 1, 0);
    if (!f || f.tied || f.rest || f.pitch === null || !cf[i + 1]) continue;
    const b = ivOf(f) as Interval;
    const pcB = perfectClass(b);
    if (!pcB) continue;
    const [lo2, up2] = lowUp(f);
    const d0 = atp(i, 0);
    const h = atp(i, 4);
    if (
      d0 &&
      h &&
      d0.dur === 4 &&
      h.dur === 4 &&
      d0.pitch !== null &&
      h.pitch !== null &&
      perfectClass(ivOf(d0) as Interval) === pcB
    ) {
      const [lo1, up1] = lowUp(d0);
      if (direct(motion(lo1, up1, lo2, up2))) {
        if (pcB === "1" || pcB === "8")
          add(
            "CP5.PERFECT.ACCENTED",
            params.accented_octaves,
            [i, i + 1],
            `${ivName(ivOf(d0) as Interval)} and ${ivName(b)} with only a half between`,
            [d0, h, f],
          );
        else if (melodic(h.pitch, f.pitch).size > 2)
          add(
            "CP5.PERFECT.ACCENTED",
            params.accented_fifths,
            [i, i + 1],
            `${ivName(ivOf(d0) as Interval)} and ${ivName(b)}, the second reached by a leap`,
            [d0, h, f],
          );
      }
    }
    const last = sPrev(f);
    for (const [src, why] of [
      [atp(i, 4), "third"],
      [atp(i, 2), "second"],
    ] as const) {
      if (!src || src.dur !== 2 || src.tied || src.pitch === null) continue;
      const a = ivOf(src);
      if (!a || perfectClass(a) !== pcB) continue;
      const [lo1, up1] = lowUp(src);
      if (!direct(motion(lo1, up1, lo2, up2))) continue;
      if (
        why === "second" &&
        (!last || last.pitch === null || melodic(last.pitch, f.pitch).size < 3)
      )
        continue;
      add(
        "CP3.PERFECT.NEAR",
        params.near_perfects,
        [i, i + 1],
        `${ivName(a)} on the ${why} quarter -> ${ivName(b)} on the next downbeat`,
        [src, f],
      );
      break;
    }
  }

  // ---- the counterpoint as a melody: the struck notes ---------------------------
  const notes = attacks.map((e) => [e.bar, e.pitch] as const);
  const penBar = n - 2;
  const raise = CADENTIAL_RAISE[final];
  const penNote = (): Ev5 | null => {
    const evsPen = sounding.filter((e) => e.bar === penBar);
    const last = evsPen[evsPen.length - 1];
    if (!last) return null;
    const fin = atp(n - 1, 0);
    const p = sPrev(last);
    if (anticipation(last) && fin && same(last.pitch, fin.pitch) && p) return p;
    return last;
  };
  const addMelodic: Add = (rule, sev, barList, detail, events) => {
    if (rule === "MEL.OUTLINE.TRITONE" && !fragment && barList[barList.length - 1] === penBar) {
      const p = penNote();
      if (p && p.pitch && raise !== undefined && p.pitch.step === raise && p.pitch.alter === 1)
        return;
    }
    add(rule, sev, barList, detail, events);
  };
  melodicRules(notes, attacks, n, complete, params, addMelodic);

  for (let k = 0; k + 1 < attacks.length; k++) {
    const e = attacks[k] as Ev5;
    const f = attacks[k + 1] as Ev5;
    if (e.pitch === null || f.pitch === null) continue;
    const iv = melodic(e.pitch, f.pitch);
    if (e.dur <= 2 && iv.size >= 5)
      add(
        "CP5.MEL.LEAP_FROM_QUARTER",
        params.leap_from_quarter,
        [e.bar, f.bar],
        `${ivName(iv)} from a ${VALUE_NAME[e.dur] ?? "short note"}`,
        [e, f],
      );
  }

  if (params.repeat === "inherit") {
    let reps = 0;
    for (let k = 0; k + 1 < notes.length; k++) {
      const [, p] = notes[k] as Note;
      const [j, q] = notes[k + 1] as Note;
      if (same(p, q)) {
        reps++;
        const prior = k > 0 ? (notes[k - 1] as Note) : null;
        if (prior && same(prior[1], p))
          add("MEL.REPEAT.TRIPLE", "error", [prior[0], j], "", [
            attacks[k - 1],
            attacks[k],
            attacks[k + 1],
          ]);
      }
    }
    if (reps > params.max_repetitions_total)
      add("MEL.REPEAT.COUNT", "warning", [0, n - 1], `${reps} repetitions`);
  } else {
    for (const e of attacks) {
      const p = sPrev(e);
      if (!p || !same(p.pitch, e.pitch)) continue;
      if (anticipation(p)) continue;
      // an anticipation is approached by step from above: wait for the note before it
      if (anticipationOpen(p)) {
        deferred.add("CP5.MEL.REPEAT");
        continue;
      }
      const how = e.pos === 0 ? "tie it over" : "repeated";
      add(
        "CP5.MEL.REPEAT",
        params.repeat,
        [p.bar, e.bar],
        `${name(e.pitch as Pitch)} struck again; ${how}`,
        [p, e],
      );
    }
  }

  const mids = notes.map(([, p]) => (p ? midi(p) : 0));
  if (complete) {
    const topM = Math.max(...mids);
    const cfM = cf.map((p) => midi(p as Pitch));
    const top = (notes[mids.indexOf(topM)] as Note)[0];
    if (top === cfM.indexOf(Math.max(...cfM)))
      add("CP1.CLIMAX.COINCIDENT", "suggestion", [top], "", [attacks[mids.indexOf(topM)]]);
    let run = 0;
    for (let i = 0; i < n; i++) {
      const d = atp(i, 0);
      const bi = inBar(i);
      const e = d && !d.rest ? d : (bi[bi.length - 1] ?? null);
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
  const cad = !fragment ? penNote() : null;
  for (const e of attacks) {
    const p = e.pitch;
    if (!p || p.alter === 0) continue;
    if (p.step === "B" && p.alter === -1) continue;
    const cadential = raise !== undefined && p.step === raise && p.alter === 1;
    if (
      cadential &&
      cad &&
      e.bar === penBar &&
      cad.pitch &&
      cad.pitch.step === p.step &&
      cad.pitch.alter === 1
    )
      continue;
    if (params.key_raised_degrees && keyRaised(p, midi(p) % 12, tonicPcOf(final))) continue;
    if (p.alter === 1 && "CFG".includes(p.step))
      add("CP1.MODE.FICTA_NONCADENTIAL", "warning", [e.bar], name(p), [e]);
    else add("CP1.MODE.CHROMATIC", "error", [e.bar], name(p), [e]);
  }

  if (fragment) return { findings: F, deferred };

  // ---- opening, cadence and close ---------------------------------------------
  const first = attacks[0];
  const openingRest = !!evs[0] && evs[0].rest;
  if (first && first.pitch && cf[first.bar]) {
    const iv = ivOf(first) as Interval;
    const allowed = cfPosition === "lower" ? ["1", "5", "8"] : ["1", "8"];
    const imperfectOk =
      params.open_imperfect_after_rest && openingRest && classify(iv) === "imperfect";
    if (
      !allowed.includes(perfectClass(iv) ?? "") &&
      !imperfectOk &&
      !(params.open_tonic_chord && tonicChordOpen(lowUp(first)[0], iv, tonicPcOf(final)))
    )
      add("CP5.OPEN.INTERVAL", "error", [first.bar], ivName(iv), [first]);
  } else deferred.add("CP5.OPEN.INTERVAL");
  const fin = atp(n - 1, 0);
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
  if (cad && cad.pitch && fin && fin.pitch) {
    const pen = ivOf(cad) as Interval;
    const [q, s] = phr ? ["M", 3] : cfPosition === "lower" ? ["M", 6] : ["m", 3];
    // the unraised quality is accepted where the raise is optional (gran-lectures)
    const unraised = cfPosition === "lower" ? "m" : "M";
    const okQ = pen.quality === q || (params.leading_tone !== "error" && pen.quality === unraised);
    // the lower counterpoint's dominant leap to the tonic (cadence_bass_dominant; Prout §309)
    const bassV =
      params.cadence_bass_dominant &&
      cfPosition === "upper" &&
      bassDominantClose(cad.pitch, fin.pitch, tonicPcOf(final));
    if (!(okQ && pen.simple === s) && !bassV)
      add("CP1.CAD.PENULT_INTERVAL", "error", [penBar], ivName(pen), [cad]);
    if (melodic(cad.pitch, fin.pitch).size !== 2 && !bassV)
      add("CP1.CAD.APPROACH", "error", [penBar, n - 1], "", [cad, fin]);
    if (raise !== undefined && cad.pitch.step === raise && cad.pitch.alter === 0)
      add(
        "CP1.CAD.LEADING_TONE",
        params.leading_tone,
        [penBar],
        `${name(cad.pitch)} should be raised`,
        [cad],
      );
    const pd = atp(penBar, 0);
    if (pd && pd.dur !== 8) {
      const good = cfPosition === "lower" ? ["7-6"] : ["2-3", "9-10"];
      const form = forms.get(penBar);
      if (!form || !good.includes(form))
        add(
          "CP5.CAD.SUSPENSION",
          params.cad_suspension,
          [penBar],
          `${form ? `a ${form}` : "no"} suspension; expected ${good.join(" or ")}`,
          [pd, cad],
        );
    }
  } else
    for (const r of [
      "CP1.CAD.PENULT_INTERVAL",
      "CP1.CAD.APPROACH",
      "CP1.CAD.LEADING_TONE",
      "CP5.CAD.SUSPENSION",
    ])
      deferred.add(r);
  const ltPc = (((midi(parsePitch(`${final}4`)) - 1) % 12) + 12) % 12;
  if (cad && cad.pitch && midi(cad.pitch) % 12 === ltPc && !cad.tied) {
    const p = sPrev(cad);
    if (p && p.pitch) {
      const l = melodic(p.pitch, cad.pitch);
      if (l.size >= 3 && l.direction > 0)
        add(
          "MEL.LEADING_TONE.SKIP_UP",
          params.lt_skip_up,
          [p.bar, penBar],
          `${name(p.pitch)} up to ${name(cad.pitch)}`,
          [p, cad],
        );
    }
  }
  if (complete) {
    const topM = Math.max(...mids);
    if (topM % 12 === ltPc)
      add("MEL.CLIMAX.LEADING_TONE", "warning", [(notes[mids.indexOf(topM)] as Note)[0]], "", [
        attacks[mids.indexOf(topM)],
      ]);
  } else
    for (const r of [
      "MEL.CLIMAX.LEADING_TONE",
      "MEL.RANGE.AMBITUS",
      "MEL.CLIMAX.REPEATED",
      "MEL.STEPWISE.SHARE",
      "CP1.CLIMAX.COINCIDENT",
      "CP1.CROSSING.EXTENDED",
    ])
      deferred.add(r);
  return { findings: F, deferred };
}

type Note = readonly [number, Pitch | null];
