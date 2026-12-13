/**
 * Three voices, one moving in the second, third, fourth or fifth species against two in whole
 * notes (rulebook-three-voice-species.md). Mirrors tools/t3s_reference.py, because the
 * differential test compares the two.
 *
 * Three layers (Fux, Gradus Part II chs.2-5, Mann pp.86-106):
 *   1. the moving voice against each whole-note voice, by the two-voice species engine, reckoned
 *      from the bass (a fourth above the third voice is consonant: classifyOver). Line rules are
 *      taken once, from the pair with the cantus; opening, close, cadence and motion rules of two
 *      voices are left to layer 3.
 *   2. the whole-note added voice as a line (as in note against note).
 *   3. the three-voice rules on every attack of any voice, plus Fux's three-voice licences.
 */
import {
  classify,
  classifyOver,
  interval,
  intervalName,
  melodic,
  motion,
  perfectClass,
  type Floor,
} from "../../music/intervals";
import { dia, midi, parsePitch, pitch, pitchName, type Pitch, type Step } from "../../music/pitch";
import type { ResolvedProfile } from "../profiles";
import { CADENTIAL_RAISE } from "../rules/util";
import type { Severity } from "../types";
import { analyse2 } from "../second/analyse2";
import { params2, type Params2 } from "../second/params";
import { analyse3 } from "../third/analyse3";
import { params3, type Params3 as Params3S } from "../third/params";
import { analyse4 } from "../fourth/analyse4";
import { params4, type Params4 } from "../fourth/params";
import { analyse5 } from "../fifth/analyse5";
import { params5, type Params5 } from "../fifth/params";
import {
  clausula,
  hasFullTriad,
  LINE_KEEP_MODAL,
  lineFindings,
  PAIRS,
  pairName,
  VOICES,
  type Finding3,
} from "./engine";
import type { Params3, Sev, Voice3 } from "./params";

/** Eighths per bar. */
export const UNIT = 8;
const DUR: Readonly<Record<string, number>> = { "1": 8, "2.": 6, "2": 4, "4": 2, "8": 1 };
export type MovingSpecies = 2 | 3 | 4 | 5;

/** One note, rest or tie of a voice on the grid of eighths. */
export interface EvS {
  bar: number;
  /** Eighths from the start of the bar. */
  pos: number;
  dur: number;
  /** Null: a rest or a note not yet entered. */
  pitch: Pitch | null;
  /** Held over from the previous note. */
  tied: boolean;
  rest: boolean;
  /** "x/d" as in the fixtures. */
  token: string;
}

const EMPTY = new Set(["_", "?"]);

/** "D4 F4 ..." (one whole note per bar) or "r/2 A4/2 | ~/2 G4/2 | ..." (the moving voice). */
export function parseVoiceS(s: string): EvS[] {
  const evs: EvS[] = [];
  if (!s.includes("/")) {
    s.replaceAll("|", " ")
      .split(/\s+/)
      .filter(Boolean)
      .forEach((t, i) => {
        const rest = t === "r";
        evs.push({
          bar: i,
          pos: 0,
          dur: UNIT,
          pitch: rest || EMPTY.has(t) ? null : parsePitch(t),
          tied: false,
          rest,
          token: `${t}/1`,
        });
      });
    return evs;
  }
  let prev: EvS | null = null;
  s.split("|").forEach((bar, i) => {
    let pos = 0;
    for (const t of bar.split(/\s+/).filter(Boolean)) {
      const k = t.indexOf("/");
      const x = k < 0 ? t : t.slice(0, k);
      const dur = DUR[k < 0 ? "" : t.slice(k + 1)] ?? 2;
      let e: EvS;
      if (x === "~")
        e = {
          bar: i,
          pos,
          dur,
          pitch: prev ? prev.pitch : null,
          tied: true,
          rest: false,
          token: t,
        };
      else if (x === "r") e = { bar: i, pos, dur, pitch: null, tied: false, rest: true, token: t };
      else
        e = {
          bar: i,
          pos,
          dur,
          pitch: EMPTY.has(x) ? null : parsePitch(x),
          tied: false,
          rest: false,
          token: t,
        };
      evs.push(e);
      prev = e;
      pos += dur;
    }
  });
  return evs;
}

/** The moving voice in the two-voice engine's own notation. */
export function speciesBars(evs: readonly EvS[], species: MovingSpecies): string[][] {
  const bars = new Map<number, EvS[]>();
  for (const e of evs) {
    const b = bars.get(e.bar);
    if (b) b.push(e);
    else bars.set(e.bar, [e]);
  }
  const out: string[][] = [];
  for (const i of [...bars.keys()].sort((a, b) => a - b)) {
    const b = bars.get(i) as EvS[];
    if (species === 5) {
      out.push(b.map((e) => e.token));
      continue;
    }
    const toks: string[] = [];
    for (const e of b) {
      const k = e.token.indexOf("/");
      let x = k < 0 ? e.token : e.token.slice(0, k);
      if ((species === 2 || species === 3) && x === "~") x = e.pitch ? pitchName(e.pitch) : "_"; // a ligature: judged in layer 3
      if (species === 4 && x === "r" && e.dur === UNIT) {
        toks.push("r", "r");
        continue;
      }
      toks.push(x);
    }
    out.push(toks);
  }
  return out;
}

/** The event sounding at (bar, pos), or null. */
export function eventAt(evs: readonly EvS[], bar: number, pos: number): EvS | null {
  const t = bar * UNIT + pos;
  for (const e of evs) {
    const s = e.bar * UNIT + e.pos;
    if (s <= t && t < s + e.dur) return e;
  }
  return null;
}

// Two-voice findings judged by layer 3 instead, or not used in three voices.
export const DROP = [
  "CP1.CLOSE.",
  "CP1.CAD.",
  "CP2.CAD.",
  "CP4.CAD.",
  "CP5.CAD.",
  "CP2.OPEN.",
  "CP3.OPEN.",
  "CP4.OPEN.",
  "CP5.OPEN.",
  "CP1.SPACING.",
  "CP1.CROSSING.",
  "CP1.OVERLAP",
  "CP1.MOTION.",
  "CP1.CLIMAX.",
  "CP1.PERFECT.",
  "CP1.LEAP.SIMULTANEOUS",
  "CP1.CROSS_RELATION.",
  "CP1.BATTUTA",
  "CP2.VERT.UNISON",
  "CP3.VERT.UNISON",
  "CP4.VERT.UNISON",
  "CP5.VERT.UNISON",
];
// Findings about the moving line itself: taken once, from its pair with the cantus.
export const LINE = [
  "MEL.",
  "CP1.MODE.",
  "CP2.MEL.",
  "CP3.MEL.",
  "CP4.MEL.",
  "CP5.MEL.",
  "CP2.RHYTHM.",
  "CP3.RHYTHM.",
  "CP4.RHYTHM.",
  "CP5.RHYTHM.",
  "CP5.EIGHTH.",
  "CP5.TIE.",
  "CP4.SYNC.SHARE",
  "CP4.SYNC.BROKEN_RUN",
];
export const starts = (rule: string, list: readonly string[]) =>
  list.some((x) => rule.startsWith(x));
const pcOf = (x: Pitch) => ((midi(x) % 12) + 12) % 12;
const samePitch = (a: Pitch | null, b: Pitch | null) =>
  !!a && !!b && a.step === b.step && a.alter === b.alter && a.octave === b.octave;

/**
 * T3S.WHOLE.PEDAL_PASSING (Fux Fig.142): the lower of the two whole-note voices holds its note
 * through bars bar-1..bar+1 while the upper passes by step in one direction.
 */
const pedalPassing = (
  wline: Record<Voice3, (Pitch | null)[]>,
  a: Voice3,
  b: Voice3,
  bar: number,
  n: number,
): boolean => {
  if (!(bar > 0 && bar < n - 1)) return false;
  const xs = wline[a];
  const ys = wline[b];
  const pick = (v: (Pitch | null)[], k: number) => v[k] ?? null;
  const all = [xs, ys].flatMap((v) => [bar - 1, bar, bar + 1].map((k) => pick(v, k)));
  if (all.some((x) => x === null)) return false;
  const [lo, hi] = midi(xs[bar] as Pitch) < midi(ys[bar] as Pitch) ? [xs, ys] : [ys, xs];
  const m = [bar - 1, bar, bar + 1].map((k) => midi(lo[k] as Pitch));
  if (!(m[0] === m[1] && m[1] === m[2])) return false;
  const d1 = dia(hi[bar] as Pitch) - dia(hi[bar - 1] as Pitch);
  const d2 = dia(hi[bar + 1] as Pitch) - dia(hi[bar] as Pitch);
  return d1 === d2 && Math.abs(d1) === 1;
};

export type Snd = Record<Voice3, Pitch | null>;
export interface Moment {
  bar: number;
  pos: number;
  snd: Snd;
}

/** The sounding voices low to high; ties keep the written order lower, middle, upper. */
export function soundingOf(snd: Snd): [Voice3, Pitch][] {
  const order: Record<Voice3, number> = { lower: 0, middle: 1, upper: 2 };
  return VOICES.flatMap((v) => (snd[v] ? [[v, snd[v]] as [Voice3, Pitch]] : [])).sort(
    (a, b) => midi(a[1]) - midi(b[1]) || order[a[0]] - order[b[0]],
  );
}

interface TwoVoiceFinding {
  rule: string;
  severity: Severity;
  bars: readonly [number, number] | readonly number[];
  detail: string;
  /** The moving voice's notes, as (bar, eighth in the bar). */
  marks: { bar: number; pos: number }[];
}

const marksOf = (evs: readonly { bar: number; beat?: number; pos?: number }[], unit: number) =>
  evs.map((e) => ({ bar: e.bar, pos: e.pos ?? (e.beat ?? 0) * unit }));

/** The two-voice species settings for three voices: the profile's, Fux's three-voice licences
 * (`species_extra`) and the student's changes on top. */
export function speciesParams(
  species: MovingSpecies,
  profile: ResolvedProfile,
  p: Params3,
): Params2 | Params3S | Params4 | Params5 {
  const extra = {
    ...(p.species_extra[species] ?? {}),
    ...((profile.species?.[String(species) as "2"] as Record<string, unknown> | undefined) ?? {}),
  };
  if (species === 2) return params2(profile.id, extra as Partial<Params2>);
  if (species === 3) return params3(profile.id, extra as Partial<Params3S>);
  if (species === 4) return params4(profile.id, extra as Partial<Params4>);
  return params5(profile.id, extra as Partial<Params5>);
}

export function twoVoice(
  species: MovingSpecies,
  final: Step,
  cf: readonly (Pitch | null)[],
  bars: string[][],
  position: "lower" | "upper",
  fragment: boolean,
  sp: Params2 | Params3S | Params4 | Params5,
  floor: Floor,
): TwoVoiceFinding[] {
  if (species === 2)
    return analyse2(final, cf, bars, position, fragment, sp as Params2, 2, floor).findings.map(
      (f) => ({ ...f, marks: marksOf(f.events, 4) }),
    );
  if (species === 3)
    return analyse3(final, cf, bars, position, fragment, sp as Params3S, floor).findings.map(
      (f) => ({ ...f, marks: marksOf(f.events, 2) }),
    );
  if (species === 4)
    return analyse4(final, cf, bars, position, fragment, sp as Params4, floor).findings.map(
      (f) => ({ ...f, marks: marksOf(f.events, 4) }),
    );
  return analyse5(final, cf, bars, position, fragment, sp as Params5, floor).findings.map((f) => ({
    ...f,
    marks: marksOf(f.events, 1),
  }));
}

export interface SpeciesInput {
  final: Step;
  species: MovingSpecies;
  voices: Readonly<Record<Voice3, readonly EvS[]>>;
  /** The voice that moves; the other two are in whole notes. */
  moving: Voice3;
  cf: Voice3;
  fragment?: boolean;
}

/** Fux's three-voice species 2-5 (t3s_reference.analyse). */
export function analyseSpecies3(
  inp: SpeciesInput,
  p: Params3,
  profile: ResolvedProfile,
): Finding3[] {
  const { final, species, voices: evs, moving: mv, cf } = inp;
  const fragment = inp.fragment ?? false;
  const F: Finding3[] = [];
  const add = (
    rule: string,
    sev: Sev | "",
    at: number,
    vv = "",
    detail = "",
    marks?: readonly { bar: number; pos: number }[],
    end?: number,
    from?: number,
  ) => {
    if (sev && sev !== "off")
      F.push({
        rule,
        severity: sev,
        at,
        voices: vv,
        detail,
        ...(marks?.length ? { marks } : {}),
        ...(end !== undefined && end > at ? { end } : {}),
        ...(from !== undefined ? { from } : {}),
      });
  };
  const whole = VOICES.filter((v) => v !== mv);
  const n = evs[cf].length;
  const wline = Object.fromEntries(whole.map((v) => [v, evs[v].map((e) => e.pitch)])) as Record<
    Voice3,
    (Pitch | null)[]
  >;
  const finalPc = pcOf(pitch(final, 0, 4));
  const complete =
    !fragment && VOICES.every((v) => evs[v].every((e) => e.pitch !== null || e.rest));

  // ---- moments: every attack of any voice --------------------------------------------------
  const times = [
    ...new Set(
      VOICES.flatMap((v) => evs[v].filter((e) => !e.tied).map((e) => e.bar * UNIT + e.pos)),
    ),
  ].sort((a, b) => a - b);
  const moments: Moment[] = [];
  for (const t of times) {
    const bar = Math.floor(t / UNIT);
    const pos = t % UNIT;
    if (bar >= n) continue;
    const snd = {} as Snd;
    for (const v of VOICES) {
      const e = eventAt(evs[v], bar, pos);
      snd[v] = e && !e.rest ? e.pitch : null;
    }
    moments.push({ bar, pos, snd });
  }

  // ---- layer 1: the moving voice against each whole-note voice ------------------------------
  const sp = speciesParams(species, profile, p);
  const sbars = speciesBars(evs[mv], species);
  const ligatures =
    species === 2 || species === 3
      ? evs[mv].filter((e) => e.tied && e.pos === 0).map((e) => e.bar)
      : [];
  for (const w of whole) {
    const other = whole.find((x) => x !== w) as Voice3;
    const position = VOICES.indexOf(w) > VOICES.indexOf(mv) ? "lower" : "upper";
    const found = twoVoice(species, final, wline[w], sbars, position, fragment, sp, {
      pitches: wline[other],
      tritone: p.floor_tritone,
    });
    for (const f of found) {
      if (starts(f.rule, DROP)) continue;
      if (starts(f.rule, LINE) && w !== cf) continue;
      const b = (f.bars[0] as number) - 1;
      if (
        ligatures.includes(b) &&
        [
          "CP2.VERT.DOWNBEAT_DISSONANCE",
          "CP2.MEL.REPEAT",
          "MEL.REPEAT.NOTE",
          "CP3.VERT.DOWNBEAT_DISSONANCE",
          "CP3.MEL.REPEAT",
        ].includes(f.rule)
      )
        continue; // the cadence ligature (T3S.LIGATURE.*)
      if (
        ligatures.includes(b + 1) &&
        ["MEL.REPEAT.NOTE", "CP2.MEL.REPEAT", "CP3.MEL.REPEAT"].includes(f.rule)
      )
        continue;
      if (species === 4 && f.rule === "CP4.RHYTHM.REST") continue; // T3S.SYNC.*
      if (
        species === 4 &&
        f.rule === "CP4.RHYTHM.OPEN_REST" &&
        evs[mv].some((e) => e.rest && e.bar === 0)
      )
        continue;
      if (
        p.pedal_ligature &&
        f.rule === "CP4.VERT.WEAK_DISSONANCE" &&
        b + 1 < n &&
        samePitch(wline[w][b] ?? null, wline[w][b + 1] ?? null)
      ) {
        const e = eventAt(evs[mv], b, UNIT / 2);
        const nx = eventAt(evs[mv], b + 1, 0);
        if (e && nx && nx.tied) continue; // Fux pp.98-99, Fig.141 bar 3: over a held bass
      }
      if (
        [
          "CP4.SUSP.RESOLUTION",
          "CP5.SUSP.RESOLUTION",
          "CP2.VERT.WEAK_DISSONANCE",
          "CP3.VERT.WEAK_DISSONANCE",
          "CP4.VERT.WEAK_DISSONANCE",
          "CP5.VERT.WEAK_DISSONANCE",
        ].includes(f.rule) &&
        complete &&
        b === n - 2 &&
        cadenceDimFifth(evs[mv], wline, w, n, finalPc)
      ) {
        add(
          "T3S.CAD.DIM_FIFTH",
          p.cadence_dim_fifth,
          b + 1,
          pairName(mv, w),
          "the leading tone in the bass under a diminished fifth",
        );
        continue;
      }
      let sev: Sev = f.severity;
      if (
        (f.rule.startsWith("MEL.REPEAT") || f.rule.startsWith("CP2.MEL.REPEAT")) &&
        p.repeat === "off" &&
        sev !== "error"
      )
        continue;
      const relax = p.line_relax[f.rule];
      if (relax && sev !== "error") sev = relax;
      if (f.rule === "CP1.MODE.FICTA_NONCADENTIAL") {
        const kept = fictaJudged(f.bars[0] as number, f.severity, evs, mv, p, n);
        if (kept === null) continue;
        sev = kept;
      }
      const vv = starts(f.rule, LINE) ? mv : pairName(mv, w);
      add(f.rule, sev, f.bars[0] as number, vv, f.detail, f.marks, f.bars[1]);
    }
    if (species === 2) {
      const s2 = sp as Params2;
      accentedSimilar(evs[mv], wline[w], n, s2, (b1, d) =>
        add(
          "CP2.PERFECT.ACCENTED",
          s2.accented_perfects,
          b1,
          pairName(mv, w),
          d,
          [
            { bar: b1 - 1, pos: 0 },
            { bar: b1, pos: 0 },
          ],
          b1 + 1,
        ),
      );
    }
  }

  // ---- layer 2: the whole-note added voice as a line -----------------------------------------
  for (const v of whole) {
    if (v === cf) continue;
    const found = lineFindings(
      final,
      wline[cf],
      wline[v],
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
        const kept = fictaJudged(f.bar, f.severity, evs, v, p, n);
        if (kept === null) continue;
        sev = kept;
      }
      add(f.rule, sev, f.bar, v, f.detail);
    }
  }

  // ---- layer 3: verticals ------------------------------------------------------------------
  const [a, b] = whole as [Voice3, Voice3];
  const seen = new Set<string>();
  const once = (k: string) => (seen.has(k) ? false : (seen.add(k), true));
  for (const { bar, pos, snd } of moments) {
    const x = snd[a];
    const y = snd[b];
    if (!x || !y) continue;
    const floor = snd[mv];
    const iv = interval(x, y);
    const c = classifyOver(iv, x, y, floor, p.floor_tritone);
    if (c === "dissonant" && once(`${bar}d`)) {
      if (pedalPassing(wline, a, b, bar, n))
        add("T3S.WHOLE.PEDAL_PASSING", p.pedal_passing, bar + 1, pairName(a, b), intervalName(iv));
      else add("T3.VERT.DISSONANT", "error", bar + 1, pairName(a, b), intervalName(iv));
    }
    if (iv.simple === 4 && iv.quality === "P" && pos === 0 && once(`${bar}4`))
      add("T3S.WHOLE.FOURTH", p.whole_fourth, bar + 1, pairName(a, b));
  }
  for (const { bar, pos, snd } of moments) {
    if (VOICES.some((v) => !snd[v])) continue;
    const s = soundingOf(snd);
    const [, lo] = s[0] as [Voice3, Pitch];
    const [v1, mid] = s[1] as [Voice3, Pitch];
    const [v2, top] = s[2] as [Voice3, Pitch];
    const up = interval(mid, top);
    if (
      (up.simple === 4 || up.simple === 5) &&
      (up.quality === "A" || up.quality === "d") &&
      up.semis % 12 === 6 &&
      [mid, top].every((q) => classify(interval(lo, q)) !== "dissonant") &&
      once(`${bar}t`)
    )
      add("T3.VERT.UPPER_TRITONE", p.upper_tritone, bar + 1, pairName(v1, v2), intervalName(up));
    if (pos === 0 && ((0 < bar && bar < n - 1) || fragment))
      for (const [x, y] of PAIRS)
        if (midi(snd[x] as Pitch) === midi(snd[y] as Pitch) && once(`${bar}u${x}${y}`))
          add("T3.VERT.UNISON", p.unison, bar + 1, pairName(x, y));
  }
  progression(moments, n, p, add);
  crossing(moments, p, add);

  // ---- the triad (Fux p.71, p.78; p.91 for the quarters) --------------------------------------
  let full = 0;
  let interior = 0;
  for (let i = 1; i < n - 1; i++) {
    const cand = moments
      .filter((m) => m.bar === i && essential(species, m.pos, i, evs[mv]))
      .map((m) => m.snd);
    if (!cand.length || cand.some((snd) => whole.some((v) => !snd[v]))) continue;
    interior++;
    if (
      cand.some((snd) => {
        if (VOICES.some((v) => !snd[v])) return false;
        const [lo, mid, top] = soundingOf(snd).map(([, x]) => x) as [Pitch, Pitch, Pitch];
        return hasFullTriad(lo, mid, top);
      })
    )
      full++;
  }
  const share = p.species_triad_share[species] ?? 0;
  if (complete && interior && full / interior < share)
    add("T3.TRIAD.SHARE", p.triad_share_sev, 1, "", `${full}/${interior} bars with the full triad`);

  // ---- rests, ligatures --------------------------------------------------------------------
  for (const e of evs[mv]) {
    if (species === 4 && e.rest && e.bar > 0) add("T3S.SYNC.REST", p.sync_rest, e.bar + 1, mv);
    if (species === 4 && e.rest && e.bar === 0 && e.dur === UNIT)
      add("T3S.SYNC.OPEN_BAR_REST", p.open_bar_rest, 1, mv);
  }
  for (const lb of ligatures) {
    if (!p.ligature_bars.includes(n - lb))
      add("T3S.LIGATURE.PLACE", "error", lb + 1, mv, "a ligature only at the cadence");
    const e = eventAt(evs[mv], lb, 0);
    const nxt = evs[mv].find((x) => x.bar * UNIT + x.pos > lb * UNIT && !x.tied) ?? null;
    const sn = moments.find((m) => m.bar === lb && m.pos === 0)?.snd ?? null;
    if (!e || !e.pitch || !sn) continue;
    if (
      verticalDissonant(mv, sn, p) &&
      (!nxt ||
        !nxt.pitch ||
        melodic(e.pitch, nxt.pitch).size !== 2 ||
        midi(nxt.pitch) > midi(e.pitch))
    )
      add(
        "T3S.LIGATURE.RESOLUTION",
        "error",
        lb + 1,
        mv,
        "a dissonant ligature resolves down by step",
      );
  }
  if (fragment) return F;

  // ---- opening (Figs.121-159: the lowest sounding voice holds the final) ---------------------
  const first = moments.filter((m) => m.bar === 0).map((m) => m.snd);
  const f0 = first[0];
  if (f0) {
    const s0 = soundingOf(f0);
    const base = s0[0];
    if (base) {
      if (pcOf(base[1]) !== finalPc) add("T3.OPEN.BASS", "error", 1, base[0], pitchName(base[1]));
      for (const [v, x] of s0.slice(1)) {
        const iv = interval(base[1], x);
        if (![1, 3, 5, 8].includes(iv.simple))
          add("T3.OPEN.INTERVAL", "error", 1, pairName(base[0], v), intervalName(iv));
      }
    }
    const entry = evs[mv].find((e) => e.bar === 0 && e.pos > 0 && e.pitch) ?? null;
    if (entry && entry.pitch && !f0[mv] && base) {
      const low = base[1];
      if (midi(entry.pitch) < midi(low)) {
        if (pcOf(entry.pitch) !== finalPc)
          add("T3.OPEN.BASS", "error", 1, mv, pitchName(entry.pitch));
      } else {
        const iv = interval(low, entry.pitch);
        if (![1, 3, 5, 8].includes(iv.simple))
          add("T3.OPEN.INTERVAL", "error", 1, mv, intervalName(iv));
      }
    }
  }

  // ---- close and cadence ---------------------------------------------------------------------
  const last = {} as Record<Voice3, Pitch | null>;
  const pen = {} as Record<Voice3, Pitch | null>;
  for (const v of VOICES) {
    last[v] = eventAt(evs[v], n - 1, 0)?.pitch ?? null;
    pen[v] = lastNote(evs[v], n - 2);
  }
  if (VOICES.every((v) => last[v])) {
    const L = last as Record<Voice3, Pitch>;
    const s = soundingOf(L);
    const [bv, bass] = s[0] as [Voice3, Pitch];
    if (pcOf(bass) !== finalPc) add("T3.CLOSE.BASS", "error", n, bv, pitchName(bass));
    for (const [v, x] of s.slice(1)) {
      const iv = interval(bass, x);
      if (iv.simple === 3 && iv.quality === "m")
        add("T3.CLOSE.MINOR_THIRD", "error", n, pairName(bv, v));
      else if (iv.simple === 3)
        add("T3.CLOSE.MAJOR_THIRD", p.close_major_third, n, pairName(bv, v));
      else if (perfectClass(iv) === null)
        add("T3.CLOSE.INTERVAL", "error", n, pairName(bv, v), intervalName(iv));
    }
    if (VOICES.every((v) => pen[v])) {
      const P = pen as Record<Voice3, Pitch>;
      if (!PAIRS.some(([x, y]) => clausula(P[x], P[y], L[x], L[y], finalPc))) {
        const step = melodic(P[bv], L[bv]);
        const sev = step.size === 2 && step.direction < 0 ? p.clausula_bass_step : "error";
        add("T3.CAD.CLAUSULA", sev, n - 1, "", "no pair of voices closes 2-1 against 7-1");
      }
      const raise = CADENTIAL_RAISE[final];
      if (raise)
        for (const v of VOICES) {
          const x = P[v];
          const y = L[v];
          if (pcOf(y) === finalPc && x.step === raise && x.alter === 0 && midi(y) > midi(x))
            add(
              "T3.CAD.LEADING_TONE",
              p.leading_tone,
              n - 1,
              v,
              `${pitchName(x)} should be raised`,
            );
        }
    }
  }
  return F;
}

/** CP2.PERFECT.ACCENTED where the second downbeat is also reached by similar motion from the
 * weak beat (t3s_reference.accented_similar), saved by a leap of `accented_save_leap` (Fig.120). */
export function accentedSimilar(
  mevs: readonly EvS[],
  wl: readonly (Pitch | null)[],
  n: number,
  sp: Params2,
  report: (bar: number, detail: string) => void,
) {
  for (let i = 0; i + 1 < n; i++) {
    const bar = mevs.filter((e) => e.bar === i && e.pitch);
    const d1 = eventAt(mevs, i, 0);
    const d2 = eventAt(mevs, i + 1, 0);
    const c1 = wl[i];
    const c2 = wl[i + 1];
    if (
      !d1 ||
      !d2 ||
      !d1.pitch ||
      !d2.pitch ||
      d2.tied ||
      d1.rest ||
      !c1 ||
      !c2 ||
      bar.length < 2 ||
      (bar[0] as EvS).pos !== 0
    )
      continue;
    const a = interval(c1, d1.pitch);
    const b = interval(c2, d2.pitch);
    const pa = perfectClass(a);
    const pb = perfectClass(b);
    const sim = (m: string) => m === "similar" || m === "parallel";
    if (!pb || pa !== pb || !sim(motion(c1, d1.pitch, c2, d2.pitch))) continue;
    const w = bar[bar.length - 1] as EvS;
    if (!sim(motion(c1, w.pitch as Pitch, c2, d2.pitch))) continue; // the two-voice engine's
    let leap = 0;
    for (let k = 0; k + 1 < bar.length; k++)
      leap = Math.max(
        leap,
        melodic((bar[k] as EvS).pitch as Pitch, (bar[k + 1] as EvS).pitch as Pitch).size,
      );
    if (sp.accented_save_leap && leap >= sp.accented_save_leap) continue;
    report(i + 1, `${intervalName(a)} -> ${intervalName(b)} on successive downbeats`);
  }
}

export function lastNote(evs: readonly EvS[], bar: number): Pitch | null {
  const notes = evs.filter((e) => e.bar === bar && e.pitch);
  return notes.length ? ((notes[notes.length - 1] as EvS).pitch as Pitch) : null;
}

/** The notes that carry the bar's harmony (rulebook §4.4). */
export function essential(species: MovingSpecies, pos: number, bar: number, mevs: readonly EvS[]) {
  if (species === 2) return pos === 0;
  if (species === 3) return pos === 0 || pos === 2 || pos === 4;
  if (species === 4) return pos === UNIT / 2;
  const e = eventAt(mevs, bar, 0);
  return pos === (e && e.tied ? UNIT / 2 : 0);
}

/** Is voice v dissonant against another sounding voice (reckoned from the bass)? */
export function verticalDissonant(v: Voice3, snd: Snd, p: Params3): boolean {
  const x = snd[v] as Pitch;
  const rest = VOICES.filter((o) => o !== v && snd[o]).map((o) => snd[o] as Pitch);
  for (let k = 0; k < rest.length; k++) {
    const q = rest[k] as Pitch;
    const floor = rest.find((_, j) => j !== k) ?? null;
    if (classifyOver(interval(x, q), x, q, floor, p.floor_tritone) === "dissonant") return true;
  }
  return false;
}

/** Figs.144, 151, 156: the moving bass resolves its last suspension onto the leading tone, a
 * diminished fifth below the whole note w. */
function cadenceDimFifth(
  mevs: readonly EvS[],
  wline: Record<Voice3, (Pitch | null)[]>,
  w: Voice3,
  n: number,
  finalPc: number,
): boolean {
  const r = lastNote(mevs, n - 2);
  const q = wline[w][n - 2];
  if (!r || !q || (((midi(r) - finalPc + 1) % 12) + 12) % 12 !== 0) return false;
  for (const v of Object.keys(wline) as Voice3[]) {
    const o = wline[v][n - 2];
    if (o && midi(o) < midi(r)) return false;
  }
  const iv = interval(r, q);
  return iv.simple === 5 && iv.quality === "d";
}

/** The exceptions to CP1.MODE.FICTA_NONCADENTIAL: a raised note that avoids a tritone against
 * another voice; the raised third of the final chord; a raised note rising a semitone
 * (ficta_step_up). Returns the severity to report, or null. */
export function fictaJudged(
  at: number,
  severity: Severity,
  evs: Readonly<Record<Voice3, readonly EvS[]>>,
  v: Voice3,
  p: Params3,
  n: number,
): Sev | null {
  const i = at - 1;
  const line = evs[v];
  for (const e of line) {
    if (e.bar !== i || !e.pitch || e.pitch.alter === 0) continue;
    const x = e.pitch;
    const nat = pitch(x.step, 0, x.octave);
    const others: Pitch[] = [];
    for (const o of VOICES) {
      if (o === v) continue;
      const y = eventAt(evs[o], e.bar, e.pos);
      if (y && y.pitch) others.push(y.pitch);
    }
    if (
      others.some((o) => {
        const iv = interval(nat, o);
        return (iv.simple === 4 || iv.simple === 5) && (iv.quality === "A" || iv.quality === "d");
      })
    )
      return null;
    if (i === n - 1 && others.length) {
      const bass = [...others, x].reduce((lo, q) => (midi(q) < midi(lo) ? q : lo));
      if (interval(bass, x).simple === 3) return null;
    }
    const k = line.indexOf(e);
    const nxt = line.slice(k + 1).find((y) => !y.tied);
    if (p.ficta_step_up && nxt && nxt.pitch && midi(nxt.pitch) - midi(x) === 1)
      return p.ficta_step_up;
  }
  return severity;
}

export type AddS = (
  rule: string,
  sev: Sev | "",
  at: number,
  vv?: string,
  detail?: string,
  marks?: readonly { bar: number; pos: number }[],
  end?: number,
  from?: number,
) => void;

/** The progression rules between successive attacks (t3s_reference.progression). */
export function progression(moments: readonly Moment[], n: number, p: Params3, add: AddS) {
  for (let k = 0; k + 1 < moments.length; k++) {
    const { bar: b1, pos: p1, snd: cur } = moments[k] as Moment;
    const { bar: b2, pos: p2, snd: nxt } = moments[k + 1] as Moment;
    const pin = (rule: string, sev: Sev | "", pn: string, detail = "") =>
      add(rule, sev, b2 + 1, pn, detail, undefined, undefined, b1 + 1);
    void p1;
    void p2;
    const full = VOICES.every((v) => nxt[v]);
    const snd = soundingOf(nxt).map(([v]) => v);
    if (snd.length < 2) continue;
    const outer = [snd[0], snd[snd.length - 1]];
    const upper = snd.length === 3 ? [snd[1], snd[2]] : outer;
    const isSet = (s: readonly (Voice3 | undefined)[], a: Voice3, b: Voice3) =>
      s.includes(a) && s.includes(b) && a !== b;
    for (const [a, b] of PAIRS) {
      const x1 = cur[a];
      const y1 = cur[b];
      const x2 = nxt[a];
      const y2 = nxt[b];
      if (!x1 || !y1 || !x2 || !y2) continue;
      const iv1 = interval(x1, y1);
      const iv2 = interval(x2, y2);
      const mo = motion(x1, y1, x2, y2);
      const pc1 = perfectClass(iv1);
      const pc2 = perfectClass(iv2);
      const pn = pairName(a, b);
      const isOuter = isSet(outer, a, b) || !full;
      const isUpper = isSet(upper, a, b) && full;
      const dimFifth = iv2.simple === 5 && iv2.quality === "d" && isUpper;
      const n1 = intervalName(iv1);
      const n2 = intervalName(iv2);
      if ((pc2 || dimFifth) && (mo === "similar" || mo === "parallel")) {
        if (pc2 && pc1 === pc2) pin("T3.PERFECT.PARALLEL", "error", pn, `${n1}->${n2}`);
        else if (dimFifth && iv1.simple === 5) {
          // P5 -> d5 by similar motion: not a hidden fifth
        } else {
          let sev: Sev = isOuter ? p.direct_outer : isUpper ? p.direct_upper : p.direct_inner;
          if (b2 === n - 1 && p.direct_final_free) sev = "off";
          const where = isOuter ? "outer" : isUpper ? "upper" : "inner";
          pin("T3.PERFECT.DIRECT", sev, pn, `${where} ${n1}->${n2}`);
        }
      }
      if (pc2 && pc1 === pc2 && mo === "contrary")
        pin("T3.PERFECT.CONTRARY", p.perfect_contrary, pn, `${n1}->${n2}`);
      for (const [s, t] of [
        [x1, y2],
        [y1, x2],
      ] as const)
        if (s.step === t.step && s.alter !== t.alter)
          pin("T3.CROSS_RELATION", "error", pn, `${pitchName(s)}/${pitchName(t)}`);
      if (p.overlap !== "off" && !(a === "lower" && b === "upper"))
        if (
          midi(x1) < midi(y1) &&
          midi(x2) < midi(y2) &&
          (midi(x2) > midi(y1) || midi(y2) < midi(x1))
        )
          pin("T3.OVERLAP", p.overlap, pn);
    }
  }
}

export function crossing(moments: readonly Moment[], p: Params3, add: AddS) {
  if (p.crossing === "off") return;
  const seen = new Set<string>();
  for (const { bar, snd } of moments)
    for (const [a, b] of [
      ["middle", "upper"],
      ["lower", "middle"],
    ] as const) {
      const x = snd[a];
      const y = snd[b];
      if (x && y && midi(x) > midi(y) && !seen.has(`${bar}${a}`)) {
        seen.add(`${bar}${a}`);
        add("T3.CROSSING", p.crossing, bar + 1, pairName(a, b));
      }
    }
}
