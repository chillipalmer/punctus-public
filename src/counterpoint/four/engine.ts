/**
 * Four voices after Fux, species 1 to 5 (rulebook-four-voice.md). Mirrors tools/t4_reference.py,
 * because the differential test compares the two.
 *
 * Fux, Gradus Part III (Mann pp.109-137): the fourth voice doubles a consonance (p.109); the rules
 * of motion hold "so far as possible", from the bass and between any two voices (p.110). Three
 * layers, as in three voices (three/species.ts):
 *   1. the moving voice (species 2-5) against each whole-note voice, by the two-voice engine of
 *      its species, with the lowest of the other whole-note voices as the floor;
 *   2. each added whole-note voice as a line;
 *   3. the four-voice rules on every attack of any voice.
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
import { midi, parsePitch, pitch, pitchName, type Pitch, type Step } from "../../music/pitch";
import type { ResolvedProfile } from "../profiles";
import { CADENTIAL_RAISE } from "../rules/util";
import type { Severity } from "../types";
import type { Params2 } from "../second/params";
import { clausula, LINE_KEEP_MODAL, lineFindings, type Finding3 } from "../three/engine";
import type { Sev } from "../three/params";
import {
  accentedSimilar,
  DROP,
  essential,
  eventAt,
  lastNote,
  LINE,
  speciesBars,
  speciesParams,
  starts,
  twoVoice,
  UNIT,
  type EvS,
  type MovingSpecies,
} from "../three/species";
import type { Params4, Voice4 } from "./params";

export const VOICES4: readonly Voice4[] = ["soprano", "alto", "tenor", "bass"];
export const ORDER4: Record<Voice4, number> = { soprano: 0, alto: 1, tenor: 2, bass: 3 };
export const PAIRS4: readonly (readonly [Voice4, Voice4])[] = VOICES4.flatMap((a, i) =>
  VOICES4.slice(i + 1).map((b) => [a, b] as const),
);
/** Adjacent parts, the lower written part first. */
const ADJACENT: readonly (readonly [Voice4, Voice4])[] = [
  ["alto", "soprano"],
  ["tenor", "alto"],
  ["bass", "tenor"],
];

/** The lower written part first: "bass-soprano". */
export const pairName4 = (a: Voice4, b: Voice4): string =>
  ORDER4[a] > ORDER4[b] ? `${a}-${b}` : `${b}-${a}`;

export type Snd4 = Record<Voice4, Pitch | null>;
export interface Moment4 {
  bar: number;
  pos: number;
  snd: Snd4;
}

/** Sounding voices low to high; ties keep the written order, bass first. */
export function sounding4(snd: Partial<Record<Voice4, Pitch | null>>): [Voice4, Pitch][] {
  return VOICES4.flatMap((v) => (snd[v] ? [[v, snd[v]] as [Voice4, Pitch]] : [])).sort(
    (a, b) => midi(a[1]) - midi(b[1]) || ORDER4[b[0]] - ORDER4[a[0]],
  );
}

const pcOf = (x: Pitch) => ((midi(x) % 12) + 12) % 12;
const samePitch = (a: Pitch | null, b: Pitch | null) =>
  !!a && !!b && a.step === b.step && a.alter === b.alter && a.octave === b.octave;
export const lowest4 = (xs: readonly Pitch[]): Pitch | null =>
  xs.length ? xs.reduce((lo, q) => (midi(q) < midi(lo) ? q : lo)) : null;

export interface FourInput {
  final: Step;
  /** 1 (note against note) or the moving voice's species. */
  species: 1 | MovingSpecies;
  voices: Readonly<Record<Voice4, readonly EvS[]>>;
  cf: Voice4;
  /** Species 2-5: the voice that moves; the others are in whole notes. */
  moving?: Voice4 | null;
  fragment?: boolean;
}

export const floorMode = (p: Params4): boolean | "any-fourth" =>
  p.floor_any_fourth ? "any-fourth" : p.base.floor_tritone;

/** Fux's four-voice species (t4_reference.analyse). */
export function analyseFour(inp: FourInput, p: Params4, profile: ResolvedProfile): Finding3[] {
  const { final, species, voices: evs, cf } = inp;
  const fragment = inp.fragment ?? false;
  const p3 = p.base;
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
  const mv = species > 1 ? (inp.moving ?? null) : null;
  const whole = VOICES4.filter((v) => v !== mv);
  const n = Math.max(...evs[cf].map((e) => e.bar)) + 1;
  const wline = {} as Record<Voice4, (Pitch | null)[]>;
  const divided = {} as Record<Voice4, Set<number>>;
  for (const v of whole) {
    wline[v] = Array.from({ length: n }, (_, i) => firstInBar(evs[v], i));
    divided[v] = new Set(evs[v].filter((e) => e.pos > 0 && !e.tied && !e.rest).map((e) => e.bar));
  }
  const finalPc = pcOf(pitch(final, 0, 4));
  const complete =
    !fragment && VOICES4.every((v) => evs[v].every((e) => e.pitch !== null || e.rest));
  const mode = floorMode(p);

  // ---- moments: every attack of any voice --------------------------------------------------
  const times = [
    ...new Set(
      VOICES4.flatMap((v) => evs[v].filter((e) => !e.tied).map((e) => e.bar * UNIT + e.pos)),
    ),
  ].sort((a, b) => a - b);
  const moments: Moment4[] = [];
  for (const t of times) {
    const bar = Math.floor(t / UNIT);
    const pos = t % UNIT;
    if (bar >= n) continue;
    const snd = {} as Snd4;
    for (const v of VOICES4) {
      const e = eventAt(evs[v], bar, pos);
      snd[v] = e && !e.rest ? e.pitch : null;
    }
    moments.push({ bar, pos, snd });
  }

  // ---- layer 1: the moving voice against each whole-note voice ------------------------------
  if (mv && species > 1) {
    const sps = species as MovingSpecies;
    const sp = speciesParams(sps, profile, p3);
    const sbars = speciesBars(evs[mv], sps);
    const ligatures =
      species === 2 || species === 3
        ? evs[mv].filter((e) => e.tied && e.pos === 0).map((e) => e.bar)
        : [];
    const done = new Set<string>();
    for (const w of whole) {
      const others = whole.filter((x) => x !== w);
      const floorPitches = Array.from({ length: n }, (_, i) =>
        lowest4(others.flatMap((x) => (wline[x][i] ? [wline[x][i] as Pitch] : []))),
      );
      const floor: Floor = { pitches: floorPitches, tritone: mode };
      const position = ORDER4[w] > ORDER4[mv] ? "lower" : "upper";
      const found = twoVoice(sps, final, wline[w], sbars, position, fragment, sp, floor);
      for (const f of found) {
        if (starts(f.rule, DROP)) continue;
        const isLine = starts(f.rule, LINE);
        if (isLine && w !== cf) continue;
        const b = (f.bars[0] as number) - 1;
        if (!isLine && (divided[w].has(b) || divided[w].has(b - 1))) continue; // layer 3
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
          continue;
        if (
          ligatures.includes(b + 1) &&
          ["MEL.REPEAT.NOTE", "CP2.MEL.REPEAT", "CP3.MEL.REPEAT"].includes(f.rule)
        )
          continue;
        if (species === 4 && f.rule === "CP4.RHYTHM.REST") continue;
        if (
          species === 4 &&
          f.rule === "CP4.RHYTHM.OPEN_REST" &&
          evs[mv].some((e) => e.rest && e.bar === 0)
        )
          continue;
        if (
          p3.pedal_ligature &&
          f.rule === "CP4.VERT.WEAK_DISSONANCE" &&
          b + 1 < n &&
          samePitch(wline[w][b] ?? null, wline[w][b + 1] ?? null)
        ) {
          const e = eventAt(evs[mv], b, UNIT / 2);
          const nx = eventAt(evs[mv], b + 1, 0);
          if (e && nx && nx.tied) continue; // Fux pp.98-99: the ligature over a held bass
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
          cadenceDimFifth(evs[mv], wline, whole, w, n, finalPc)
        ) {
          add(
            "T3S.CAD.DIM_FIFTH",
            p3.cadence_dim_fifth,
            b + 1,
            pairName4(mv, w),
            "the leading tone in the bass under a diminished fifth",
          );
          continue;
        }
        if ((f.rule === "CP2.RHYTHM.WHOLE_NOTE" || f.rule === "CP3.RHYTHM.BAR") && b === n - 2) {
          if (!done.has(`${b}pw`)) {
            done.add(`${b}pw`);
            add(
              "T4S.PENULT.WHOLE",
              p.penult_whole,
              b + 1,
              mv,
              "a whole note in the next-to-last bar",
            );
          }
          continue;
        }
        if (
          ["CP2.MEL.REPEAT", "CP3.MEL.REPEAT", "MEL.REPEAT.NOTE"].includes(f.rule) &&
          b === n - 2 &&
          penultWhole(evs[mv], b)
        )
          continue;
        if (
          f.rule === "CP3.VERT.THIRD_BEAT" &&
          f.detail.includes("without consonant neighbours") &&
          quarterRun(evs[mv], b)
        ) {
          add("T4S.QUARTER.RUN", p.quarter_run, b + 1, pairName4(mv, w), f.detail, f.marks);
          continue;
        }
        let sev: Sev = f.severity;
        if (
          (f.rule.startsWith("MEL.REPEAT") || f.rule.startsWith("CP2.MEL.REPEAT")) &&
          p3.repeat === "off" &&
          sev !== "error"
        )
          continue;
        const relax = p3.line_relax[f.rule];
        if (relax && sev !== "error") sev = relax;
        if (f.rule === "CP1.MODE.FICTA_NONCADENTIAL") {
          const kept = fictaJudged4(f.bars[0] as number, f.severity, evs, mv, p3.ficta_step_up, n);
          if (kept === null) continue;
          sev = kept;
        }
        const vv = isLine ? mv : pairName4(mv, w);
        add(f.rule, sev, f.bars[0] as number, vv, f.detail, f.marks, f.bars[1]);
      }
      if (species === 2) {
        const s2 = sp as Params2;
        accentedSimilar(evs[mv], wline[w], n, s2, (b1, d) =>
          add(
            "CP2.PERFECT.ACCENTED",
            s2.accented_perfects,
            b1,
            pairName4(mv, w),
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
    // ligatures in the half notes and quarters: only into the next-to-last bar, and resolved
    for (const lb of ligatures) {
      if (!p3.ligature_bars.includes(n - lb))
        add("T3S.LIGATURE.PLACE", "error", lb + 1, mv, "a ligature only at the cadence");
      const e = eventAt(evs[mv], lb, 0);
      const nxt = evs[mv].find((x) => x.bar * UNIT + x.pos > lb * UNIT && !x.tied) ?? null;
      const sn = moments.find((m) => m.bar === lb && m.pos === 0)?.snd ?? null;
      if (!e || !e.pitch || !sn) continue;
      if (
        verticalDissonant4(mv, sn, mode) &&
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
    for (const e of evs[mv]) {
      if (species === 4 && e.rest && e.bar > 0) add("T3S.SYNC.REST", p3.sync_rest, e.bar + 1, mv);
      if (species === 4 && e.rest && e.bar === 0 && e.dur === UNIT)
        add("T3S.SYNC.OPEN_BAR_REST", p3.open_bar_rest, 1, mv);
    }
  }

  // ---- layer 2: each whole-note added voice as a line ----------------------------------------
  for (const v of whole) {
    if (v === cf) continue;
    const found = lineFindings(
      final,
      wline[cf],
      wline[v],
      v !== "bass" ? "lower" : "upper",
      complete,
      profile,
      p3.line,
      LINE_KEEP_MODAL,
    );
    for (const f of found) {
      let sev: Sev = f.severity;
      if (f.rule.startsWith("MEL.REPEAT")) {
        if (p3.repeat === "off") continue;
        sev = p3.repeat;
      }
      const relax = p3.line_relax[f.rule];
      if (relax && sev !== "error") sev = relax;
      if (f.rule === "CP1.MODE.FICTA_NONCADENTIAL") {
        const kept = fictaJudged4(f.bar, f.severity, evs, v, p3.ficta_step_up, n);
        if (kept === null) continue;
        sev = kept;
      }
      add(f.rule, sev, f.bar, v, f.detail, undefined, f.end);
    }
    for (const b of [...divided[v]].sort((x, y) => x - y))
      add("T4.WHOLE.DIVIDED", p.divided, b + 1, v);
  }

  // ---- layer 3: verticals --------------------------------------------------------------------
  const seen = new Set<string>();
  const once = (k: string) => (seen.has(k) ? false : (seen.add(k), true));
  for (const { bar, pos, snd } of moments) {
    const live = VOICES4.filter((v) => snd[v]);
    for (const [a, b] of PAIRS4) {
      const x = snd[a];
      const y = snd[b];
      if (!x || !y) continue;
      if (mv && (a === mv || b === mv)) {
        const w = a === mv ? b : a;
        if (!divided[w]?.has(bar)) continue; // judged by layer 1
      }
      const floor = lowest4(live.filter((v) => v !== a && v !== b).map((v) => snd[v] as Pitch));
      const iv = interval(x, y);
      if (classifyOver(iv, x, y, floor, mode) === "dissonant") {
        if (mv && (a === mv || b === mv) && movingLicensed(evs[mv], bar, pos)) continue;
        if (once(`${bar}d${a}${b}`))
          add("T4.VERT.DISSONANT", "error", bar + 1, pairName4(a, b), intervalName(iv));
      }
    }
    if (live.length === 4) {
      const s = sounding4(snd);
      const [bv, bass] = s[0] as [Voice4, Pitch];
      const ups = s.slice(1);
      for (let i = 0; i < ups.length; i++)
        for (let j = i + 1; j < ups.length; j++) {
          const [v1, p1] = ups[i] as [Voice4, Pitch];
          const [v2, p2] = ups[j] as [Voice4, Pitch];
          const up = interval(p1, p2);
          if (
            (up.simple === 4 || up.simple === 5) &&
            (up.quality === "A" || up.quality === "d") &&
            up.semis % 12 === 6 &&
            classify(interval(bass, p1)) !== "dissonant" &&
            classify(interval(bass, p2)) !== "dissonant" &&
            once(`${bar}t${v1}${v2}`)
          )
            add(
              "T4.VERT.UPPER_TRITONE",
              p.upper_tritone,
              bar + 1,
              pairName4(v1, v2),
              intervalName(up),
            );
        }
      if (pos === 0 && ((0 < bar && bar < n - 1) || fragment))
        for (const [v1, v2] of PAIRS4)
          if (midi(snd[v1] as Pitch) === midi(snd[v2] as Pitch) && once(`${bar}u${v1}${v2}`))
            add("T4.VERT.UNISON", p3.unison, bar + 1, pairName4(v1, v2));
      if (pos === 0 && midi(bass) < midi(parsePitch(p.low_third_below)))
        for (const [v, x] of ups)
          if (interval(bass, x).size === 3 && once(`${bar}3`))
            add("T4.CHORD.LOW_THIRD", p.low_third, bar + 1, pairName4(bv, v));
    }
  }
  progression4(moments, n, p, add, finalPc);
  crossing4(moments, p, add);

  // ---- the triad (Fux p.109: "a four part chord will consist of a third, fifth, and octave") --
  let full = 0;
  let interior = 0;
  for (let i = 1; i < n - 1; i++) {
    const cand = moments
      .filter(
        (m) =>
          m.bar === i &&
          (mv ? essential(species as MovingSpecies, m.pos, i, evs[mv]) : m.pos === 0),
      )
      .map((m) => m.snd);
    if (!cand.length || cand.some((snd) => whole.some((v) => !snd[v]))) continue;
    interior++;
    if (cand.some((snd) => VOICES4.every((v) => snd[v]) && fullTriad4(snd))) full++;
  }
  const share = p.triad_share[species] ?? 0;
  if (complete && interior && full / interior < share)
    add("T4.TRIAD.SHARE", p.triad_share_sev, 1, "", `${full}/${interior} bars with the full triad`);
  if (fragment) return F;

  // ---- opening ---------------------------------------------------------------------------------
  const f0 = moments.find((m) => m.bar === 0)?.snd;
  if (f0) {
    const s0 = sounding4(f0);
    const base = s0[0];
    if (base) {
      if (pcOf(base[1]) !== finalPc) add("T4.OPEN.BASS", "error", 1, base[0], pitchName(base[1]));
      for (const [v, x] of s0.slice(1)) {
        const iv = interval(base[1], x);
        if (![1, 3, 5, 8].includes(iv.simple))
          add("T4.OPEN.INTERVAL", "error", 1, pairName4(base[0], v), intervalName(iv));
      }
    }
    if (mv) {
      const entry = evs[mv].find((e) => e.bar === 0 && e.pos > 0 && e.pitch) ?? null;
      if (entry && entry.pitch && !f0[mv]) {
        const low = lowest4(VOICES4.flatMap((v) => (f0[v] ? [f0[v] as Pitch] : [])));
        if (low) {
          if (midi(entry.pitch) < midi(low)) {
            if (pcOf(entry.pitch) !== finalPc)
              add("T4.OPEN.BASS", "error", 1, mv, pitchName(entry.pitch));
          } else {
            const iv = interval(low, entry.pitch);
            if (![1, 3, 5, 8].includes(iv.simple))
              add("T4.OPEN.INTERVAL", "error", 1, mv, intervalName(iv));
          }
        }
      }
    }
  }

  // ---- close and cadence ---------------------------------------------------------------------
  const last = {} as Record<Voice4, Pitch | null>;
  const pen = {} as Record<Voice4, Pitch | null>;
  for (const v of VOICES4) {
    last[v] = eventAt(evs[v], n - 1, 0)?.pitch ?? null;
    pen[v] = lastNote(evs[v], n - 2);
  }
  if (VOICES4.every((v) => last[v])) {
    const L = last as Record<Voice4, Pitch>;
    const s = sounding4(L);
    const [bv, bass] = s[0] as [Voice4, Pitch];
    if (pcOf(bass) !== finalPc) add("T4.CLOSE.BASS", "error", n, bv, pitchName(bass));
    for (const [v, x] of s.slice(1)) {
      const iv = interval(bass, x);
      if (iv.simple === 3 && iv.quality === "m")
        add("T4.CLOSE.MINOR_THIRD", "error", n, pairName4(bv, v));
      else if (iv.simple === 3)
        add("T4.CLOSE.MAJOR_THIRD", p3.close_major_third, n, pairName4(bv, v));
      else if (perfectClass(iv) === null)
        add("T4.CLOSE.INTERVAL", "error", n, pairName4(bv, v), intervalName(iv));
    }
    if (VOICES4.every((v) => pen[v])) {
      const P = pen as Record<Voice4, Pitch>;
      if (!PAIRS4.some(([x, y]) => clausula(P[x], P[y], L[x], L[y], finalPc))) {
        const step = melodic(P[bv], L[bv]);
        const sev = step.size === 2 && step.direction < 0 ? p3.clausula_bass_step : "error";
        add("T4.CAD.CLAUSULA", sev, n - 1, "", "no pair of voices closes 2-1 against 7-1");
      }
      const raise = CADENTIAL_RAISE[final];
      if (raise)
        for (const v of VOICES4) {
          const x = P[v];
          const y = L[v];
          if (pcOf(y) === finalPc && x.step === raise && x.alter === 0 && midi(y) > midi(x))
            add(
              "T4.CAD.LEADING_TONE",
              p3.leading_tone,
              n - 1,
              v,
              `${pitchName(x)} should be raised`,
            );
        }
    }
  }
  return F;
}

/** The pitch a voice strikes at the start of a bar (a divided bar: its first half). */
function firstInBar(evs: readonly EvS[], i: number): Pitch | null {
  const e = evs.find((x) => x.bar === i && x.pos === 0);
  return e && !e.rest ? e.pitch : null;
}

export function penultWhole(mevs: readonly EvS[], bar: number): boolean {
  const e = eventAt(mevs, bar, 0);
  return !!e && e.dur === UNIT && !e.tied && e.pitch !== null;
}

/** Four quarters by step in one direction in this bar (Fig.186 bar 1). */
export function quarterRun(mevs: readonly EvS[], bar: number): boolean {
  const q = mevs.filter((e) => e.bar === bar && e.pitch && !e.tied);
  if (q.length !== 4 || q.some((e) => e.dur !== 2)) return false;
  const d = q.slice(1).map((e, k) => midi(e.pitch as Pitch) - midi((q[k] as EvS).pitch as Pitch));
  return d.every((x) => 0 < x && x <= 2) || d.every((x) => -2 <= x && x < 0);
}

/** A dissonance the moving voice's own species allows: a weak note reached and left by step, or a
 * tied note resolving down by step (used only against a divided whole note). */
function movingLicensed(mevs: readonly EvS[], bar: number, pos: number): boolean {
  const e = eventAt(mevs, bar, pos);
  if (!e || !e.pitch) return false;
  const k = mevs.indexOf(e);
  const prev = [...mevs.slice(0, k)].reverse().find((x) => x.pitch && !x.tied) ?? null;
  const nxt = mevs.slice(k + 1).find((x) => x.pitch && !x.tied) ?? null;
  if (e.tied)
    return (
      !!nxt &&
      midi(nxt.pitch as Pitch) < midi(e.pitch) &&
      melodic(e.pitch, nxt.pitch as Pitch).size === 2
    );
  if ((e.bar * UNIT + e.pos) % UNIT === 0) return false;
  return (
    !!prev &&
    !!nxt &&
    melodic(prev.pitch as Pitch, e.pitch).size === 2 &&
    melodic(e.pitch, nxt.pitch as Pitch).size === 2
  );
}

export function fullTriad4(snd: Snd4): boolean {
  const s = sounding4(snd);
  const bass = (s[0] as [Voice4, Pitch])[1];
  if (new Set(s.map(([, x]) => pcOf(x))).size < 3) return false;
  const sims = new Set(s.slice(1).map(([, x]) => interval(bass, x).simple));
  return sims.has(3) && (sims.has(5) || sims.has(6));
}

/** Is voice v dissonant against another sounding voice, reckoned from the lowest of the rest? */
export function verticalDissonant4(v: Voice4, snd: Snd4, mode: boolean | "any-fourth"): boolean {
  const x = snd[v] as Pitch;
  const rest = VOICES4.filter((o) => o !== v && snd[o]).map((o) => snd[o] as Pitch);
  return rest.some((q, k) => {
    const floor = lowest4(rest.filter((_, j) => j !== k));
    return classifyOver(interval(x, q), x, q, floor, mode) === "dissonant";
  });
}

/** Figs.144, 151, 156 (three voices): the moving bass resolves onto the leading tone a
 * diminished fifth below the whole note w. */
function cadenceDimFifth(
  mevs: readonly EvS[],
  wline: Record<Voice4, (Pitch | null)[]>,
  whole: readonly Voice4[],
  w: Voice4,
  n: number,
  finalPc: number,
): boolean {
  const r = lastNote(mevs, n - 2);
  const q = wline[w][n - 2];
  if (!r || !q || (((midi(r) - finalPc + 1) % 12) + 12) % 12 !== 0) return false;
  for (const v of whole) {
    const o = wline[v][n - 2];
    if (o && midi(o) < midi(r)) return false;
  }
  const iv = interval(r, q);
  return iv.simple === 5 && iv.quality === "d";
}

/** t3s_reference.ficta_judged for four voices. */
export function fictaJudged4(
  at: number,
  severity: Severity,
  evs: Readonly<Record<Voice4, readonly EvS[]>>,
  v: Voice4,
  stepUp: Sev | "",
  n: number,
): Sev | null {
  const i = at - 1;
  const line = evs[v];
  for (const e of line) {
    if (e.bar !== i || !e.pitch || e.pitch.alter === 0) continue;
    const x = e.pitch;
    const nat = pitch(x.step, 0, x.octave);
    const others: Pitch[] = [];
    for (const o of VOICES4) {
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
      const bass = lowest4([...others, x]) as Pitch;
      if (interval(bass, x).simple === 3) return null;
    }
    const k = line.indexOf(e);
    const nxt = line.slice(k + 1).find((y) => !y.tied);
    if (stepUp && nxt && nxt.pitch && midi(nxt.pitch) - midi(x) === 1) return stepUp;
  }
  return severity;
}

export type Add4 = (
  rule: string,
  sev: Sev | "",
  at: number,
  vv?: string,
  detail?: string,
  marks?: readonly { bar: number; pos: number }[],
  end?: number,
  from?: number,
) => void;

/** Between successive verticals, for each pair of voices (t4_reference.progression). */
export function progression4(
  moments: readonly Moment4[],
  n: number,
  p: Params4,
  add: Add4,
  finalPc: number,
) {
  const p3 = p.base;
  const adjacent = new Set(ADJACENT.flatMap(([x, y]) => [`${x}${y}`, `${y}${x}`]));
  for (let k = 0; k + 1 < moments.length; k++) {
    const { bar: b1, snd: cur } = moments[k] as Moment4;
    const { bar: b2, snd: nxt } = moments[k + 1] as Moment4;
    const pin = (rule: string, sev: Sev | "", pn: string, detail = "") =>
      add(rule, sev, b2 + 1, pn, detail, undefined, undefined, b1 + 1);
    const snd = sounding4(nxt).map(([v]) => v);
    if (!snd.length) continue;
    const outer = new Set([snd[0], snd[snd.length - 1]]);
    const upper = snd.length >= 3 ? new Set([snd[snd.length - 2], snd[snd.length - 1]]) : outer;
    const isSet = (s: Set<Voice4 | undefined>, a: Voice4, b: Voice4) =>
      s.has(a) && s.has(b) && s.size === 2;
    for (const [a, b] of PAIRS4) {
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
      const pn = pairName4(a, b);
      const isOuter = isSet(outer, a, b);
      const isUpper = isSet(upper, a, b) && !isOuter;
      const n1 = intervalName(iv1);
      const n2 = intervalName(iv2);
      if (pc2 && (mo === "similar" || mo === "parallel")) {
        if (pc1 === pc2) pin("T4.PERFECT.PARALLEL", "error", pn, `${n1}->${n2}`);
        else {
          let sev: Sev = isOuter ? p.direct_outer : isUpper ? p.direct_upper : p.direct_inner;
          if (b2 === n - 1 && p.direct_final_free) sev = "off";
          const where = isOuter ? "outer" : isUpper ? "upper" : "inner";
          pin("T4.PERFECT.DIRECT", sev, pn, `${where} ${n1}->${n2}`);
        }
      }
      if (pc2 && pc1 === pc2 && mo === "contrary")
        pin("T4.PERFECT.CONTRARY", p3.perfect_contrary, pn, `${n1}->${n2}`);
      for (const [s, t] of [
        [x1, y2],
        [y1, x2],
      ] as const)
        if (s.step === t.step && s.alter !== t.alter) {
          const lt = t.alter > s.alter && (midi(t) + 1) % 12 === finalPc;
          pin(
            "T4.CROSS_RELATION",
            lt ? p.cross_relation_lt : "error",
            pn,
            `${pitchName(s)}/${pitchName(t)}`,
          );
        }
      if (p3.overlap !== "off" && adjacent.has(`${a}${b}`)) {
        // a is the higher written part (PAIRS4 lists the top part first)
        const [l1, l2, h1, h2] = [y1, y2, x1, x2];
        if (
          midi(l1) < midi(h1) &&
          midi(l2) < midi(h2) &&
          (midi(l2) > midi(h1) || midi(h2) < midi(l1))
        )
          pin("T4.OVERLAP", p3.overlap, pn);
      }
    }
  }
}

export function crossing4(moments: readonly Moment4[], p: Params4, add: Add4) {
  if (p.base.crossing === "off") return;
  const seen = new Set<string>();
  for (const { bar, snd } of moments)
    for (const [lo, hi] of ADJACENT) {
      const x = snd[lo];
      const y = snd[hi];
      if (x && y && midi(x) > midi(y) && !seen.has(`${bar}${lo}`)) {
        seen.add(`${bar}${lo}`);
        add("T4.CROSSING", p.base.crossing, bar + 1, pairName4(lo, hi));
      }
    }
}
