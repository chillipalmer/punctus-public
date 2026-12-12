/**
 * The solver for the species combined in four voices (rulebook-four-voice-combined.md §8, Fux
 * Fig.204): the ligatures first, as fourth-species answers of the same exercise with the half
 * notes' and quarters' parts in whole notes (solve.ts); then the half notes and the quarters
 * together, note by note in time order, depth first, dropping a branch as soon as the engine
 * (combined.ts) finds an error or a warning in the bars already written. The whole-note lines of
 * the fourth-species answer guide their downbeats.
 */
import { classifyOver, interval, melodic, perfectClass } from "../../music/intervals";
import { midi, pitch, pitchName, type Pitch } from "../../music/pitch";
import type { MusicEvent, Score, Voice } from "../../model/types";
import { evsOfVoice, movingEvents, voiceString } from "../../model/threeSpecies";
import { resolveProfile } from "../profiles";
import { candidatePitches, seeded } from "../solver";
import { CADENTIAL_RAISE } from "../rules/util";
import type { Finding3 } from "../three/engine";
import { eventAt, UNIT, type EvS } from "../three/species";
import { analyseCombined4, type CombinedSpecies } from "./combined";
import { floorMode, VOICES4 } from "./engine";
import type { Voice4 } from "./params";
import { combinedParts4, params4Of } from "./score";
import { solveFour, withFourAnswer, type FourAnswer } from "./solve";

const bad = (f: Finding3) => f.severity === "error" || f.severity === "warning";
const GROWABLE = new Set([
  "MEL.OUTLINE.TRITONE",
  "MEL.OUTLINE.DISSONANT",
  "MEL.LEAP.OUTLINE_NO_TURN",
]);
/** Settled at bar `bar` (0-based): bad findings in bars up to it; a run of the line (an
 * outline) a bar later, since the quarters may still turn it. */
const settledBad = (F: readonly Finding3[], bar: number, n: number) =>
  F.some(
    (f) =>
      bad(f) &&
      f.at <= (GROWABLE.has(f.rule) ? bar : bar + 1) &&
      !(f.rule === "CP1.MODE.FICTA_NONCADENTIAL" && f.at >= n - 1),
  );
const pcOf = (x: Pitch) => ((midi(x) % 12) + 12) % 12;

const voiceOf = (score: Score, part: Voice4) => score.voices[VOICES4.indexOf(part)] as Voice;

/** Steps, thirds, fourths, fifths, the octave and the minor sixth up (Fux p.27). */
function singable(x: Pitch, y: Pitch): boolean {
  const iv = melodic(x, y);
  return (
    ((iv.quality === "M" || iv.quality === "m") &&
      (iv.simple === 2 || iv.simple === 3) &&
      iv.size <= 3) ||
    (iv.quality === "P" && [4, 5, 8].includes(iv.size)) ||
    (iv.quality === "m" && iv.size === 6 && iv.direction > 0)
  );
}

function stepCost(a: Pitch, b: Pitch, quarters: boolean): number {
  const d = Math.abs(midi(b) - midi(a));
  if (quarters) return d === 0 ? 9 : d <= 2 ? 0 : d <= 4 ? 3 : d <= 7 ? 6 : 9;
  return d === 0 ? 6 : d <= 2 ? 0 : d <= 4 ? 1.5 : d <= 7 ? 3.5 : 6;
}

const parseTok = (t: string): Pitch => {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(t);
  if (!m) throw new Error(`bad pitch ${t}`);
  return pitch(m[1] as Pitch["step"], m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0, Number(m[3]));
};

/** The exercise as the fourth species: the ligatures moving, the half notes' and quarters' parts
 * in whole notes (rulebook-four-voice.md). */
function asFourth(score: Score, parts: readonly Voice4[], n: number): Score {
  const ctx = { ...(score.context as NonNullable<Score["context"]>), species: 4 as const };
  delete ctx.halvesVoiceId;
  delete ctx.quartersVoiceId;
  return {
    ...score,
    voices: score.voices.map((v, i) =>
      parts.includes(VOICES4[i] as Voice4)
        ? {
            ...v,
            events: Array.from({ length: n }, (_, k): MusicEvent => ({
              id: `${v.id[0]}${k + 1}`,
              onset: { n: k, d: 1 },
              duration: { n: 1, d: 1 },
              locked: false,
              kind: "slot",
            })),
          }
        : v,
    ),
    context: ctx,
  };
}

export interface CombinedSolveOptions {
  count?: number;
  seed?: number;
  /** Nodes tried for the half notes and quarters against each ligature line. */
  budget?: number;
  /** Ligature lines to try. */
  ligatureTries?: number;
  /** Fourth-species answers of the same exercise to try first (the ligatures with whole-note
   * guides for the other two parts), e.g. the ones Punctus keeps. */
  ligatures?: readonly FourAnswer[];
}

/** Answers for a combined exercise: the three added voices, free of errors and warnings. */
export function solveCombined4(score: Score, opts: CombinedSolveOptions = {}): FourAnswer[] {
  const parts = combinedParts4(score);
  if (!parts || score.frame.kind !== "mode") return [];
  const { cf, halves: h, quarters: q, ligatures: l } = parts;
  const final = score.frame.final;
  const n = voiceOf(score, cf).events.length;
  const count = opts.count ?? 1;
  const budget = opts.budget ?? 6000;
  const seed = opts.seed ?? 1;
  const rand = seeded(seed);
  const profile = resolveProfile(score.profile);
  const p = params4Of(profile);
  const mode = floorMode(p);
  const raise = CADENTIAL_RAISE[final];
  const cfEvs = evsOfVoice(voiceOf(score, cf), n);
  if (typeof cfEvs === "string" || cfEvs.some((e) => !e.pitch)) return [];
  const poolOf = (part: Voice4) =>
    candidatePitches(voiceOf(score, part).range).filter(
      (x) =>
        x.alter === 0 || (x.step === "B" && x.alter === -1) || (x.step === raise && x.alter === 1),
    );
  const centreOf = (part: Voice4) => {
    const r = voiceOf(score, part).range;
    return (midi(r.low) + midi(r.high)) / 2;
  };
  const species: Partial<Record<Voice4, CombinedSpecies>> = { [h]: 2, [q]: 3, [l]: 4 };
  const fpc = pcOf(pitch(final, 0, 4));
  const found: FourAnswer[] = [];
  const seen = new Set<string>();

  // the ligatures (and whole-note guides for the other two) from fourth-species answers
  const fourth = asFourth(score, [h, q], n);
  const ligs: FourAnswer[] = [...(opts.ligatures ?? [])];
  for (let s = 0; s < 3 && ligs.length < (opts.ligatureTries ?? 4); s++)
    for (const a of solveFour(fourth, {
      count: opts.ligatureTries ?? 4,
      seed: seed + 11 * s,
      budget: 3000,
      wholeTries: 4,
    }))
      if (!ligs.some((x) => x.voices[l] === a.voices[l])) ligs.push(a);

  for (const lig of ligs) {
    if (found.length >= count) break;
    const ligLine = lig.voices[l];
    const lEvs = ligLine
      ? evsOfVoice({ ...voiceOf(score, l), events: movingEvents(ligLine) ?? [] }, n)
      : null;
    if (!lEvs || typeof lEvs === "string") continue;
    const guide = {
      [h]: (lig.voices[h] ?? "").split(" ").filter(Boolean).map(parseTok),
      [q]: (lig.voices[q] ?? "").split(" ").filter(Boolean).map(parseTok),
    } as Record<Voice4, Pitch[]>;
    const mk = (dur: number): EvS[] => {
      const out: EvS[] = [];
      for (let b = 0; b < n - 1; b++)
        for (let pos = 0; pos < UNIT; pos += dur)
          out.push({
            bar: b,
            pos,
            dur,
            pitch: null,
            tied: false,
            rest: false,
            token: `_/${dur === 4 ? "2" : "4"}`,
          });
      out.push({
        bar: n - 1,
        pos: 0,
        dur: UNIT,
        pitch: null,
        tied: false,
        rest: false,
        token: "_/1",
      });
      return out;
    };
    const hEvs = mk(4);
    const qEvs = mk(2);
    const voices = { [cf]: cfEvs, [l]: lEvs, [h]: hEvs, [q]: qEvs } as Record<Voice4, EvS[]>;
    const check = () => analyseCombined4({ final, voices, cf, species }, p, profile);
    // time order, the half note before the quarter struck with it
    const order = [...hEvs.map((e) => ({ part: h, e })), ...qEvs.map((e) => ({ part: q, e }))].sort(
      (a, b) => a.e.bar * UNIT + a.e.pos - (b.e.bar * UNIT + b.e.pos) || (a.part === h ? -1 : 1),
    );
    const pools = { [h]: poolOf(h), [q]: poolOf(q) } as Record<Voice4, Pitch[]>;
    const centres = { [h]: centreOf(h), [q]: centreOf(q) } as Record<Voice4, number>;
    const sounding = (part: Voice4, bar: number, pos: number) => {
      const e = eventAt(voices[part], bar, pos);
      return e && !e.rest ? e.pitch : null;
    };
    const cons = (a: Pitch, b: Pitch, under: Pitch | null) =>
      classifyOver(interval(a, b), a, b, under, mode) !== "dissonant";
    let tries = 0;
    const dissAt = new Map<EvS, boolean>();
    const rec = (k: number) => {
      if (found.length >= count || tries > budget) return;
      if (k === order.length) {
        const F = check();
        if (F.some(bad)) return;
        const out: Partial<Record<Voice4, string>> = {
          [l]: ligLine,
          [h]: voiceString(hEvs, false),
          [q]: voiceString(qEvs, false),
        };
        const key = JSON.stringify(out);
        if (seen.has(key)) return;
        seen.add(key);
        let mo = 0;
        for (const evs of [hEvs, qEvs]) {
          const ns = evs.filter((e) => e.pitch);
          for (let i = 1; i < ns.length; i++)
            mo += Math.abs(midi(ns[i]?.pitch as Pitch) - midi(ns[i - 1]?.pitch as Pitch));
        }
        found.push({
          voices: out,
          remarks: F.filter((f) => f.severity === "suggestion").length,
          motion: mo,
        });
        return;
      }
      const { part, e } = order[k] as (typeof order)[number];
      const evs = voices[part];
      const idx = evs.indexOf(e);
      const prev = idx > 0 ? (evs[idx - 1]?.pitch ?? null) : null;
      const prev2 = idx > 1 ? (evs[idx - 2]?.pitch ?? null) : null;
      const others = VOICES4.filter((v) => v !== part)
        .map((v) => ({ v, x: sounding(v, e.bar, e.pos) }))
        .filter((o): o is { v: Voice4; x: Pitch } => o.x !== null);
      const lowest = (xs: readonly Pitch[]) =>
        xs.reduce<Pitch | null>((lo, y) => (!lo || midi(y) < midi(lo) ? y : lo), null);
      const isQ = part === q;
      const t = e.bar * UNIT + e.pos;
      // the note before, if dissonant where it was struck, must pass on by step the same way (or,
      // in the quarters, return as a lower neighbour)
      const prevDiss = idx > 0 && dissAt.get(evs[idx - 1] as EvS);
      const options: { x: Pitch; cost: number; diss: boolean }[] = [];
      for (const x of pools[part] as Pitch[]) {
        if (x.step === raise && x.alter === 1 && e.bar !== n - 2) continue;
        if (prev && (midi(prev) === midi(x) || !singable(prev, x))) continue;
        // the line: a leap turns back, two skips the same way or two leaps in a row are avoided
        if (prev && prev2) {
          const a = melodic(prev2, prev);
          const b = melodic(prev, x);
          const leapA = Math.abs(midi(prev) - midi(prev2));
          const leapB = Math.abs(midi(x) - midi(prev));
          if (leapA > 4 && b.direction === a.direction) continue;
          if (leapA > 2 && leapB > 2 && (a.direction === b.direction || (leapA > 4 && leapB > 4)))
            continue;
        }
        if (prevDiss && prev && prev2) {
          const a = melodic(prev2, prev);
          const b = melodic(prev, x);
          const passing = b.size === 2 && a.direction === b.direction;
          // a lower neighbour only off the half bar (the third quarter only passes)
          const pe = evs[idx - 1] as EvS;
          const neighbour =
            isQ && pe.pos !== UNIT / 2 && b.size === 2 && a.direction < 0 && b.direction > 0;
          if (!passing && !neighbour) continue;
        }
        // no consecutive fifths or octaves with any voice since the quarter before
        if (t > 0) {
          const mine = sounding(part, Math.floor((t - 2) / UNIT), (t - 2) % UNIT);
          const par = others.some((o) => {
            const was = sounding(o.v, Math.floor((t - 2) / UNIT), (t - 2) % UNIT);
            if (!mine || !was) return false;
            const c1 = perfectClass(interval(mine, was));
            const c2 = perfectClass(interval(x, o.x));
            return (
              !!c1 &&
              c1 === c2 &&
              Math.sign(midi(x) - midi(mine)) === Math.sign(midi(o.x) - midi(was)) &&
              midi(x) !== midi(mine)
            );
          });
          if (par) continue;
          // nor a skip (in either voice) into a fifth or octave by similar motion
          if (mine) {
            const direct = others.some((o) => {
              const was = sounding(o.v, Math.floor((t - 2) / UNIT), (t - 2) % UNIT);
              return (
                !!was &&
                !!perfectClass(interval(x, o.x)) &&
                Math.sign(midi(x) - midi(mine)) === Math.sign(midi(o.x) - midi(was)) &&
                (Math.abs(midi(x) - midi(mine)) > 2 || Math.abs(midi(o.x) - midi(was)) > 2)
              );
            });
            if (direct) continue;
          }
          // no cross relation with a note just sounded in another voice
          const before = others.flatMap((o) => {
            const was = sounding(o.v, Math.floor((t - 2) / UNIT), (t - 2) % UNIT);
            return was ? [was, o.x] : [o.x];
          });
          if (before.some((y) => y.step === x.step && y.alter !== x.alter)) continue;
        }
        // B and B-flat are not mixed in a line
        if (x.step === "B") {
          const recent = evs.slice(Math.max(0, idx - 6), idx).map((z) => z.pitch);
          if (recent.some((y) => y && y.step === "B" && y.alter !== x.alter)) continue;
        }
        // the same fifth or octave with a moving voice as half a bar before
        if (t >= UNIT / 2 && e.pos % (UNIT / 2) === 0 && prev) {
          const tb = t - UNIT / 2;
          const mineB = sounding(part, Math.floor(tb / UNIT), tb % UNIT);
          const same = others.some((o) => {
            if (o.v === cf) return false;
            const was = sounding(o.v, Math.floor(tb / UNIT), tb % UNIT);
            if (!was || !mineB) return false;
            const c1 = perfectClass(interval(mineB, was));
            return (
              !!c1 &&
              c1 === perfectClass(interval(x, o.x)) &&
              Math.sign(midi(x) - midi(mineB)) === Math.sign(midi(o.x) - midi(was))
            );
          });
          if (same) continue;
        }
        const diss = others.some((o) => {
          const floor = lowest(others.filter((z) => z !== o).map((z) => z.x));
          return !cons(x, o.x, floor);
        });
        if (diss && (e.pos === 0 || e.bar === n - 1 || !prev || melodic(prev, x).size !== 2))
          continue;
        if (e.bar === n - 1 || (t === 0 && others.length >= 3)) {
          const lo = Math.min(midi(x), ...others.map((o) => midi(o.x)));
          if (midi(x) === lo && pcOf(x) !== fpc) continue;
        }
        let cost =
          (prev ? stepCost(prev, x, isQ) : 0) + Math.abs(midi(x) - (centres[part] as number)) / 6;
        if (x.alter === -1) cost += 3;
        if (prev2 && midi(prev2) === midi(x)) cost += 2.5;
        const g = guide[part]?.[e.bar];
        if (e.pos === 0 && g && pcOf(g) === pcOf(x)) cost -= 3;
        if (diss) cost += 1.5;
        cost += rand() * 2.5;
        options.push({ x, cost, diss });
      }
      options.sort((a, b) => a.cost - b.cost);
      // the downbeat of a bar written in every voice: the bar before is settled
      const settles = e.pos === 0 && part === q;
      for (const o of options.slice(0, 8)) {
        if (found.length >= count || tries > budget) return;
        tries++;
        e.pitch = o.x;
        e.token = `${pitchName(o.x)}/${e.dur === UNIT ? "1" : e.dur === 4 ? "2" : "4"}`;
        dissAt.set(e, o.diss);
        if (!settles || !settledBad(check(), e.bar - 1, n)) rec(k + 1);
        e.pitch = null;
        e.token = `_/${e.dur === UNIT ? "1" : e.dur === 4 ? "2" : "4"}`;
        dissAt.delete(e);
      }
    };
    // a depth-first search easily commits early to a figure with no good way on: start afresh
    const restarts = 4;
    const per = Math.ceil(budget / restarts);
    for (let r = 1; r <= restarts && found.length < count; r++) {
      tries = budget - per;
      rec(0);
    }
  }
  return found;
}

/** Solutions for the solutions panel: a couple of seeds, cleanest and smoothest first. */
export function fourCombinedSolutions(
  score: Score,
  count: number,
): { line: Pitch[]; score: Score; preference: number; remarks: number; note: string }[] {
  const all: FourAnswer[] = [];
  const seen = new Set<string>();
  for (let seed = 1; seed <= 2 && all.length < count; seed++)
    for (const a of solveCombined4(score, { count: 2, seed, budget: 4000, ligatureTries: 2 })) {
      const id = JSON.stringify(a.voices);
      if (!seen.has(id)) {
        seen.add(id);
        all.push(a);
      }
    }
  all.sort((a, b) => a.remarks - b.remarks || a.motion - b.motion);
  return all.slice(0, count).map((a, i) => ({
    line: [],
    score: withFourAnswer(score, a),
    preference: count - i,
    remarks: a.remarks,
    note: "The added voices, written by the solver just now",
  }));
}
