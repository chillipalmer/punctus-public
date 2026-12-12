/**
 * Fourth-species (syncopation) analysis (rulebook-fourth-species.md). A line-by-line port of
 * tools/s4_reference.py's `analyse4`, which is the executable twin of the rulebook; the two must
 * report the same findings on every input (fourth.test.ts runs the fixtures and a random
 * differential comparison). Bars are 0-based inside and 1-based in findings.
 *
 * Counterpoint tokens: two half notes per bar, one whole note in the last bar. "r" is the opening
 * half rest; "~" is the previous note tied over (a ligature); "_" is a note not yet entered.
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
import { dia, midi, parsePitch, type Pitch, type Step } from "../../music/pitch";
import { tonicChordOpen } from "../rules/cadence";
import { keyRaised } from "../rules/mode";
import { CADENTIAL_RAISE, name } from "../rules/util";
import type { Severity } from "../types";
import { melodicRules, parseBars, type BarTokens, tonicPcOf } from "../second/analyse2";
import { DEFAULT_PARAMS4, type Params4, type Sev } from "./params";

export { parseBars };

/** One half of a bar (or a whole bar) of the counterpoint. */
export interface Ev4 {
  bar: number;
  /** 0 = the first half (downbeat), 1 = the second half. */
  beat: number;
  /** Null: a rest, or a note not yet entered. */
  pitch: Pitch | null;
  rest: boolean;
  /** Held over from the previous half: no new attack. */
  tied: boolean;
  whole: boolean;
}

export interface Finding4 {
  rule: string;
  severity: Severity;
  /** 1-based, inclusive. */
  bars: readonly [number, number];
  detail: string;
  /** The counterpoint notes the finding is about, in time order (none for bar-level rules). */
  events: Ev4[];
}

type Add = (
  rule: string,
  sev: Sev,
  bars: readonly number[],
  detail?: string,
  events?: readonly (Ev4 | null | undefined)[],
) => void;

export interface Analysis4 {
  findings: Finding4[];
  deferred: Set<string>;
}

const EMPTY = new Set(["_", "?"]);

export function eventsFrom(bars: readonly BarTokens[]): Ev4[] {
  const evs: Ev4[] = [];
  let prev: Ev4 | null = null;
  bars.forEach((toks, i) => {
    const halves = toks.length === 1 ? toks.slice(0, 1) : toks.slice(0, 2);
    halves.forEach((t, beat) => {
      let e: Ev4;
      if (t === "~")
        e = {
          bar: i,
          beat,
          pitch: prev?.pitch ?? null,
          rest: false,
          tied: true,
          whole: toks.length === 1,
        };
      else if (t === "r") e = { bar: i, beat, pitch: null, rest: true, tied: false, whole: false };
      else
        e = {
          bar: i,
          beat,
          pitch: EMPTY.has(t) ? null : parsePitch(t),
          rest: false,
          tied: false,
          whole: toks.length === 1,
        };
      evs.push(e);
      prev = e;
    });
  });
  return evs;
}

/** lt_suspension_up (Prout §§255, 298): the suspended leading tone rises a step to the tonic.
 * Mirrors lt_up() in tools/s4_reference.py. */
export function ltUp(p: Pitch, q: Pitch, final: Step, on: boolean): boolean {
  const t = tonicPcOf(final);
  const d = midi(q) - midi(p);
  return (
    on &&
    midi(p) % 12 === (t + 11) % 12 &&
    midi(q) % 12 === t &&
    (d === 1 || d === 2) &&
    melodic(p, q).size === 2
  );
}

/** The suspension form of a dissonant tied note resolving down by step (rulebook T4.FORM). */
export function suspForm(cpt: Pitch, cf: Pitch): string {
  const iv = interval(cpt, cf);
  const above = midi(cpt) > midi(cf) || (midi(cpt) === midi(cf) && dia(cpt) >= dia(cf));
  const s = iv.simple;
  if (above) {
    if (iv.size === 2) return "2-1";
    if (s === 2) return "9-8";
    return ({ 4: "4-3", 7: "7-6", 5: "5-4" } as Record<number, string>)[s] ?? `${s}-${s - 1}`;
  }
  if (iv.size === 2) return "2-3";
  if (s === 2) return "9-10";
  return ({ 4: "4-5", 7: "7-8", 5: "5-6" } as Record<number, string>)[s] ?? `${s}-${s + 1}`;
}

const ivName = intervalName;
const same = (p: Pitch, q: Pitch) => midi(p) === midi(q) && dia(p) === dia(q);
const ALTERED = new Set(["A", "d", "AA", "dd"]);

export function analyse4(
  final: Step,
  cf: readonly (Pitch | null)[],
  bars: readonly BarTokens[],
  cfPosition: "lower" | "upper",
  fragment = false,
  params: Params4 = DEFAULT_PARAMS4,
  floor: Floor | null = null,
): Analysis4 {
  const F: Finding4[] = [];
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
      events: events.filter((x): x is Ev4 => Boolean(x && x.pitch)),
    });
  };
  const lowUp = (e: Ev4): [Pitch, Pitch] => {
    const c = cf[e.bar] as Pitch;
    const p = e.pitch as Pitch;
    return cfPosition === "lower" ? [c, p] : [p, c];
  };
  const ivOf = (e: Ev4 | null | undefined): Interval | null => {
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
          floorAt(floor, e.bar, e.beat * 4),
          floor.tritone,
        )
      : classify(iv);
  const diss = (e: Ev4 | null | undefined) => {
    const iv = ivOf(e);
    return iv !== null && !!e && vclass(e, iv) === "dissonant";
  };
  const direct = (m: string) => m === "similar" || m === "parallel";

  const complete = !fragment && evs.every((e) => e.pitch !== null || e.rest) && bars.length === n;

  // ---- rhythm and texture ------------------------------------------------
  bars.forEach((toks, i) => {
    if (i === n - 1 && !fragment) {
      if (toks.length !== 1)
        add("CP4.RHYTHM.LAST_BAR", "error", [i], "the last bar holds one whole note");
      else if (toks[0] === "~")
        add("CP4.RHYTHM.LAST_BAR", "error", [i], "the final is struck, not tied over");
      return;
    }
    if (
      toks.slice(1).includes("r") ||
      (toks.includes("r") && i > 0) ||
      (toks.length === 1 && toks[0] === "r")
    )
      add("CP4.RHYTHM.REST", "error", [i], "only the first half of the first bar may be a rest");
    if (toks.length === 1) {
      if (fragment || i !== n - 2 || !params.penult_whole || toks[0] === "~")
        add("CP4.RHYTHM.BAR", "error", [i], "two half notes expected");
    } else if (toks.length !== 2) add("CP4.RHYTHM.BAR", "error", [i], "two half notes expected");
    if (i === 0 && toks.length && toks[0] === "~")
      add("CP4.RHYTHM.BAR", "error", [i], "nothing to tie from");
  });
  if (!fragment && bars.length && bars[0]?.length && bars[0][0] !== "r")
    add("CP4.RHYTHM.OPEN_REST", params.open_rest, [0], "begin after a half rest", [evs[0]]);

  const by = new Map<string, Ev4>();
  const down = new Map<number, Ev4>();
  const weak = new Map<number, Ev4>();
  for (const e of evs) {
    by.set(`${e.bar}:${e.beat}`, e);
    if (e.beat === 0 && !e.rest) down.set(e.bar, e);
    if (e.beat === 1) weak.set(e.bar, e);
  }
  const attacks = evs.filter((e) => !e.rest && !e.tied);
  const attackIndex = new Map(attacks.map((e, k) => [e, k] as const));

  // ligatures: the first half of bars 2 .. penultimate (0-based 1 .. n-2) can be tied over
  const tieSlots: number[] = [];
  for (let i = 1; i < (fragment ? bars.length : n - 1); i++) tieSlots.push(i);
  if (!fragment) {
    let run = 0;
    for (const i of tieSlots) {
      const e = down.get(i);
      if (!e || e.pitch === null || e.tied || e.whole) {
        run = 0;
        continue;
      }
      run++;
      if (run === params.max_untied_run + 1)
        add(
          "CP4.SYNC.BROKEN_RUN",
          params.broken_run,
          [i - run + 1, i],
          `${run} bars in a row without a ligature`,
          tieSlots.filter((j) => j > i - run && j <= i).map((j) => down.get(j)),
        );
    }
    if (complete && params.sync_share !== "off") {
      const slots = tieSlots.map((i) => down.get(i)).filter((e): e is Ev4 => !!e && !e.whole);
      const tied = slots.filter((e) => e.tied).length;
      if (slots.length && tied / slots.length < params.sync_share_min)
        add(
          "CP4.SYNC.SHARE",
          params.sync_share,
          [0, n - 1],
          `${tied} ligatures in ${slots.length} places`,
        );
    }
  }

  // ---- verticals ----------------------------------------------------------
  const resolutions = new Set<number>(); // second halves that resolve a suspension
  const forms = new Map<number, string>(); // bar -> suspension form
  for (const i of [...down.keys()].sort((a, b) => a - b)) {
    const e = down.get(i) as Ev4;
    if (e.pitch === null || !cf[i]) continue;
    if (!diss(e)) continue;
    const iv = ivOf(e) as Interval;
    if (!e.tied) {
      if (e.whole && i === n - 1) continue; // the final is judged by the close rules
      // the second half before it is not entered yet: it may still be tied over into this note
      const before = weak.get(i - 1);
      if (before && !before.rest && before.pitch === null) {
        deferred.add("CP4.SUSP.UNPREPARED");
        continue;
      }
      add(
        "CP4.SUSP.UNPREPARED",
        "error",
        [i],
        `${ivName(iv)} struck, not tied over from a consonance`,
        [e],
      );
      continue;
    }
    const prep = weak.get(i - 1);
    if (prep && diss(prep)) continue; // reported on the preparation
    const w = weak.get(i);
    if (!w || w.pitch === null) {
      deferred.add("CP4.SUSP.RESOLUTION");
      continue;
    }
    resolutions.add(i);
    const step = melodic(e.pitch, w.pitch);
    if (ltUp(e.pitch, w.pitch, final, params.lt_suspension_up)) {
      if (diss(w))
        add(
          "CP4.SUSP.RESOLUTION",
          "error",
          [i],
          `${ivName(iv)} resolves to a dissonance (${ivName(ivOf(w) as Interval)})`,
          [prep, e, w],
        );
      else forms.set(i, "LT"); // the leading tone rising to the tonic (Prout §255)
      continue;
    }
    if (step.size !== 2 || step.direction >= 0) {
      const how = step.direction > 0 ? "up" : step.size > 2 ? "by skip" : "not at all";
      add("CP4.SUSP.RESOLUTION", "error", [i], `${ivName(iv)} resolves ${how}; it must step down`, [
        prep,
        e,
        w,
      ]);
      continue;
    }
    if (diss(w)) {
      add(
        "CP4.SUSP.RESOLUTION",
        "error",
        [i],
        `${ivName(iv)} resolves to a dissonance (${ivName(ivOf(w) as Interval)})`,
        [prep, e, w],
      );
      continue;
    }
    const form = suspForm(e.pitch, cf[i] as Pitch);
    forms.set(i, form);
    const sev = (
      {
        "9-8": params.susp_9_8,
        "2-1": params.susp_2_1,
        "4-5": params.susp_4_5,
        "7-8": params.susp_7_8,
      } as Record<string, Sev>
    )[form];
    if (sev) add("CP4.SUSP.KIND", sev, [i], `a ${form} suspension`, [prep, e, w]);
    if (ALTERED.has(iv.quality))
      add("CP4.SUSP.ALTERED", params.susp_altered, [i], `${ivName(iv)} (${form})`, [prep, e, w]);
  }

  for (const e of evs) {
    if (e.beat !== 1 || e.pitch === null || !cf[e.bar] || resolutions.has(e.bar)) continue;
    if (!diss(e)) continue;
    const iv = ivOf(e) as Interval;
    const nxt = by.get(`${e.bar + 1}:0`) ?? null;
    const k = attackIndex.get(e) ?? -1;
    const prev = k > 0 ? (attacks[k - 1] as Ev4) : null;
    if (nxt && nxt.tied) {
      add(
        "CP4.VERT.WEAK_DISSONANCE",
        "error",
        [e.bar],
        `${ivName(iv)} tied over: a suspension must be prepared by a consonance`,
        [e, nxt],
      );
      continue;
    }
    if (!prev || prev.pitch === null) {
      deferred.add("CP4.VERT.WEAK_DISSONANCE");
      continue;
    }
    const a = melodic(prev.pitch, e.pitch);
    if (a.size !== 2) {
      add("CP4.VERT.WEAK_DISSONANCE", "error", [e.bar], `${ivName(iv)} approached by skip`, [
        prev,
        e,
      ]);
      continue;
    }
    if (!nxt || nxt.pitch === null) {
      deferred.add("CP4.VERT.WEAK_DISSONANCE");
      continue;
    }
    const b = melodic(e.pitch, nxt.pitch);
    if (b.size !== 2)
      add("CP4.VERT.WEAK_DISSONANCE", "error", [e.bar], `${ivName(iv)} left by skip`, [
        prev,
        e,
        nxt,
      ]);
    else if (a.direction !== b.direction)
      add(
        "CP4.VERT.WEAK_DISSONANCE",
        "error",
        [e.bar],
        `${ivName(iv)} is a neighbour note, not a passing note`,
        [prev, e, nxt],
      );
  }

  for (const e of evs) {
    const iv = ivOf(e);
    if (!iv) continue;
    if (e.beat === 0 && !e.tied && iv.size === 1 && (fragment || (e.bar > 0 && e.bar < n - 1)))
      add("CP4.VERT.UNISON_STRUCK", "error", [e.bar], "a unison struck on the first half", [e]);
    if (params.spacing_max_twelfth !== "off" && iv.semis > 19)
      add("CP1.SPACING.TWELFTH", params.spacing_max_twelfth, [e.bar], ivName(iv), [e]);
    if (iv.semis > params.spacing_warn_semis)
      add("CP1.SPACING.WIDE", "warning", [e.bar], ivName(iv), [e]);
  }

  // ---- suspension chains (S&S p.84) -------------------------------------------
  if (params.susp_chain !== "off") {
    let run = 0;
    let prevForm: string | null = null;
    for (let i = 0; i < bars.length; i++) {
      const f = forms.get(i) ?? null;
      run = f !== null && f === prevForm ? run + 1 : f !== null ? 1 : 0;
      prevForm = f;
      if (run === params.susp_chain_max + 1) {
        const span: (Ev4 | undefined)[] = [];
        for (let j = i - run + 1; j <= i; j++) span.push(down.get(j));
        add(
          "CP4.SUSP.CHAIN",
          params.susp_chain,
          [i - run + 1, i],
          `${run} ${f} suspensions in a row`,
          span,
        );
      }
    }
  }

  // ---- fifths, octaves and unisons in consecutive bars (Fux p.57; S&S p.84; Cherubini p.18) ----
  for (let i = 0; i + 1 < bars.length; i++) {
    const a = weak.get(i);
    const b = weak.get(i + 1);
    const mid = down.get(i + 1);
    const ia = ivOf(a);
    const ib = ivOf(b);
    if (!ia || !ib || !mid || mid.pitch === null) continue;
    const pa = perfectClass(ia);
    if (!(pa && pa === perfectClass(ib) && diss(mid) && mid.tied)) continue;
    // Q57: fifths around a 4-5 suspension below, as Fux writes them (Fig.76)
    const sev: Sev =
      pa === "5" && forms.get(i + 1) === "4-5" ? params.suspended_fifths_4_5 : "error";
    if (sev !== "off")
      add(
        "CP4.PERFECT.SUSPENDED",
        sev,
        [i, i + 1],
        `${ivName(ia)}, ${ivName(ivOf(mid) as Interval)}-${ivName(ib)}: the dissonance does not separate them`,
        [a, mid, b],
      );
  }
  if (params.weak_perfect_run) {
    const pcOfWeak = (j: number) => {
      const v = ivOf(weak.get(j));
      return v ? perfectClass(v) : null;
    };
    let i = 0;
    while (i < bars.length) {
      let j = i;
      while (j + 1 < bars.length) {
        const v1 = ivOf(weak.get(j));
        const v2 = ivOf(weak.get(j + 1));
        const d = down.get(j + 1);
        if (!v1 || !v2) break;
        const pc = perfectClass(v1);
        if (pc === null || pc !== perfectClass(v2)) break;
        if (!d || d.pitch === null || diss(d)) break;
        j++;
      }
      const length = j - i + 1;
      if (length >= 2) {
        let leapt = false;
        for (let k = i; k <= j; k++) {
          const w = weak.get(k) as Ev4;
          const kk = attackIndex.get(w) ?? -1;
          const before = kk > 0 ? (attacks[kk - 1] as Ev4) : null;
          if (before && before.pitch !== null && melodic(before.pitch, w.pitch as Pitch).size > 2)
            leapt = true;
        }
        const limit = leapt ? params.weak_perfect_run - 1 : params.weak_perfect_run;
        if (length > limit) {
          const cls = pcOfWeak(i);
          const span: (Ev4 | undefined)[] = [];
          for (let k = i; k <= j; k++) span.push(weak.get(k));
          add(
            "CP4.PERFECT.WEAK_RUN",
            params.weak_perfect_run_severity,
            [i, j],
            `${length} second halves in a row on a ${cls === "1" ? "unison" : cls}` +
              (leapt ? ", one reached by a leap" : ""),
            span,
          );
        }
      }
      i = j + 1;
    }
  }

  // ---- moves where both voices move at once (a struck first half) ---------------------
  for (let k = 0; k + 1 < attacks.length; k++) {
    const e = attacks[k] as Ev4;
    const f = attacks[k + 1] as Ev4;
    if (f.beat !== 0 || f.bar !== e.bar + 1) continue;
    if (e.pitch === null || f.pitch === null || !cf[e.bar] || !cf[f.bar]) continue;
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
    if ((pcB === "1" || pcB === "8") && mo === "contrary" && a.semis > b.semis && c.size >= 3)
      add("CP1.PERFECT.LEAP_INTO_OCTAVE", "error", [e.bar, f.bar], `cpt skips ${ivName(c)}`, [
        e,
        f,
      ]);
  }

  // cross relations at every change of cantus note
  for (let i = 0; i + 1 < bars.length; i++) {
    const e = weak.get(i);
    const f = down.get(i + 1);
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

  // ---- the counterpoint as a melody: the struck notes ---------------------------
  const notes = attacks.map((e) => [e.bar, e.pitch] as const);
  const penLast = weak.get(n - 2) ?? down.get(n - 2) ?? null;
  const raise = CADENTIAL_RAISE[final];
  const addMelodic: Add = (rule, sev, barList, detail, events) => {
    // A stepwise outline that ends on the raised leading tone of the penultimate bar is the
    // cadential descent of a 7-6 chain; its outline is dissonant only because of the sharp [I].
    if (rule === "MEL.OUTLINE.TRITONE" && !fragment && barList[barList.length - 1] === n - 2) {
      const p = penLast?.pitch ?? null;
      if (p && raise !== undefined && p.step === raise && p.alter === 1) return;
    }
    add(rule, sev, barList, detail, events);
  };
  melodicRules(notes, attacks, n, complete, params, addMelodic);
  for (let k = 0; k + 1 < evs.length; k++) {
    const e = evs[k] as Ev4;
    const f = evs[k + 1] as Ev4;
    if (f.tied || f.rest || e.pitch === null || f.pitch === null || params.repeat === "inherit")
      continue;
    if (same(e.pitch, f.pitch)) {
      if (f.beat === 0)
        add(
          "CP4.MEL.REPEAT",
          params.repeat,
          [e.bar, f.bar],
          `${name(f.pitch)} struck again; tie it over`,
          [e, f],
        );
      else
        add("CP4.MEL.REPEAT", params.repeat, [f.bar], `${name(f.pitch)} repeated within the bar`, [
          e,
          f,
        ]);
    }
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
            attacks[k - 1],
            attacks[k],
            attacks[k + 1],
          ]);
      }
    }
    if (reps > params.max_repetitions_total)
      add("MEL.REPEAT.COUNT", "warning", [0, n - 1], `${reps} repetitions`);
  }

  const mids = notes.map(([, p]) => (p ? midi(p) : 0));
  if (complete) {
    let cons = 0;
    for (const e of down.values()) if (e.tied && !diss(e)) cons++;
    if (cons > forms.size)
      add(
        "CP4.SYNC.CONSONANT_SHARE",
        params.consonant_share,
        [0, n - 1],
        `${cons} consonant syncopations, ${forms.size} dissonant suspensions`,
      );
    const topM = Math.max(...mids);
    const cfM = cf.map((p) => midi(p as Pitch));
    const top = (notes[mids.indexOf(topM)] as Note)[0];
    if (top === cfM.indexOf(Math.max(...cfM)))
      add("CP1.CLIMAX.COINCIDENT", "suggestion", [top], "", [attacks[mids.indexOf(topM)]]);
    let run = 0;
    for (let i = 0; i < n; i++) {
      const e = weak.get(i) ?? down.get(i);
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
  for (const e of attacks) {
    const p = e.pitch;
    if (!p || p.alter === 0) continue;
    if (p.step === "B" && p.alter === -1) continue;
    const cadential = raise !== undefined && p.step === raise && p.alter === 1;
    if (cadential && e === penLast && !fragment) continue;
    if (params.key_raised_degrees && keyRaised(p, midi(p) % 12, tonicPcOf(final))) continue;
    if (p.alter === 1 && "CFG".includes(p.step))
      add("CP1.MODE.FICTA_NONCADENTIAL", "warning", [e.bar], name(p), [e]);
    else add("CP1.MODE.CHROMATIC", "error", [e.bar], name(p), [e]);
  }

  if (fragment) return { findings: F, deferred };

  // ---- opening, cadence and close ---------------------------------------------
  const first = attacks[0];
  if (first && first.pitch && cf[first.bar]) {
    const iv = ivOf(first) as Interval;
    const allowed = cfPosition === "lower" ? ["1", "5", "8"] : ["1", "8"];
    if (
      !allowed.includes(perfectClass(iv) ?? "") &&
      !(params.open_tonic_chord && tonicChordOpen(lowUp(first)[0], iv, tonicPcOf(final)))
    )
      add("CP4.OPEN.INTERVAL", "error", [first.bar], ivName(iv), [first]);
  } else deferred.add("CP4.OPEN.INTERVAL");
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
  if (penLast && penLast.pitch && fin && fin.pitch) {
    const pen = ivOf(penLast) as Interval;
    const [q, s] = phr ? ["M", 3] : cfPosition === "lower" ? ["M", 6] : ["m", 3];
    // the unraised quality is accepted where the raise is optional (gran-lectures)
    const unraised = cfPosition === "lower" ? "m" : "M";
    const okQ = pen.quality === q || (params.leading_tone !== "error" && pen.quality === unraised);
    if (!(okQ && pen.simple === s))
      add("CP1.CAD.PENULT_INTERVAL", "error", [n - 2], ivName(pen), [penLast]);
    if (melodic(penLast.pitch, fin.pitch).size !== 2)
      add("CP1.CAD.APPROACH", "error", [n - 2, n - 1], "", [penLast, fin]);
    if (raise !== undefined && penLast.pitch.step === raise && penLast.pitch.alter === 0)
      add(
        "CP1.CAD.LEADING_TONE",
        params.leading_tone,
        [n - 2],
        `${name(penLast.pitch)} should be raised`,
        [penLast],
      );
    const pd = down.get(n - 2);
    if (pd && !pd.whole) {
      const good = cfPosition === "lower" ? ["7-6"] : ["2-3", "9-10"];
      const form = forms.get(n - 2);
      if (!form || !good.includes(form))
        add(
          "CP4.CAD.SUSPENSION",
          params.cad_suspension,
          [n - 2],
          `${form ? `a ${form}` : "no"} suspension; expected ${good.join(" or ")}`,
          [pd, penLast],
        );
    }
  } else
    for (const r of [
      "CP1.CAD.PENULT_INTERVAL",
      "CP1.CAD.APPROACH",
      "CP1.CAD.LEADING_TONE",
      "CP4.CAD.SUSPENSION",
    ])
      deferred.add(r);
  const ltPc = (((midi(parsePitch(`${final}4`)) - 1) % 12) + 12) % 12;
  if (penLast && penLast.pitch && midi(penLast.pitch) % 12 === ltPc && attackIndex.has(penLast)) {
    const k = attackIndex.get(penLast) as number;
    const before = k > 0 ? (attacks[k - 1] as Ev4) : null;
    if (before && before.pitch) {
      const l = melodic(before.pitch, penLast.pitch);
      if (l.size >= 3 && l.direction > 0)
        add(
          "MEL.LEADING_TONE.SKIP_UP",
          params.lt_skip_up,
          [before.bar, n - 2],
          `${name(before.pitch)} up to ${name(penLast.pitch)}`,
          [before, penLast],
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
      "CP4.SYNC.SHARE",
      "CP4.SYNC.CONSONANT_SHARE",
    ])
      deferred.add(r);
  return { findings: F, deferred };
}

type Note = readonly [number, Pitch | null];
