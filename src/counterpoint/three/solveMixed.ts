/**
 * The solver for Fux's mixed values in three voices (rulebook-three-voice-mixed.md §8, Fig.134):
 * the half notes first, as second-species answers of the same exercise (solveSpecies.ts, with the
 * quarters' part in whole notes), then the quarters, note by note, depth first, dropping a branch
 * as soon as the engine (mixed.ts) finds an error or a warning in the bars already written. The
 * whole-note line the second-species answer wrote for the quarters' part guides their downbeats.
 */
import { classifyOver, interval, intervalName, melodic } from "../../music/intervals";
import { midi, pitch, pitchName, type Pitch } from "../../music/pitch";
import type { MusicEvent, Score, Voice } from "../../model/types";
import { evsOfVoice, movingEvents, voiceString } from "../../model/threeSpecies";
import { resolveProfile } from "../profiles";
import { candidatePitches, seeded } from "../solver";
import { CADENTIAL_RAISE } from "../rules/util";
import type { Finding3 } from "./engine";
import { analyseMixed3 } from "./mixed";
import type { Voice3 } from "./params";
import { params3Of, partOf, VOICE_ORDER } from "./score";
import {
  solveSpecies3,
  speciesRhythm,
  withSpeciesAnswer,
  type SpeciesAnswer,
} from "./solveSpecies";
import { eventAt, UNIT, type EvS } from "./species";

const bad = (f: Finding3) => f.severity === "error" || f.severity === "warning";
const pcOf = (x: Pitch) => ((midi(x) % 12) + 12) % 12;

export interface MixedParts {
  cf: Voice3;
  q: Voice3;
  h: Voice3;
  n: number;
}

/** The cantus, the quarters and the half notes of a mixed-values exercise. */
export function mixedParts(score: Score): MixedParts | null {
  const ex = score.context;
  if (!ex?.halvesVoiceId || !ex.movingVoiceId) return null;
  const cfIdx = score.voices.findIndex(
    (v) => v.id === ex.cantusVoiceId || (!ex.cantusVoiceId && v.role === "cantus"),
  );
  const cf = VOICE_ORDER[cfIdx];
  const q = partOf(score, ex.movingVoiceId);
  const h = partOf(score, ex.halvesVoiceId);
  if (!cf || !q || !h || new Set([cf, q, h]).size !== 3) return null;
  return { cf, q, h, n: (score.voices[cfIdx] as Voice).events.length };
}

const voiceOf = (score: Score, part: Voice3) => score.voices[VOICE_ORDER.indexOf(part)] as Voice;

/** The exercise as the second species with the half notes moving and the quarters' part in whole
 * notes (rulebook-three-voice-species.md), for solveSpecies3. */
function asSecondSpecies(score: Score, q: Voice3, h: Voice3, n: number): Score {
  const ctx = { ...(score.context as NonNullable<Score["context"]>), species: 2 as const };
  delete ctx.halvesVoiceId;
  ctx.movingVoiceId = voiceOf(score, h).id;
  return {
    ...score,
    voices: score.voices.map((v, i) =>
      VOICE_ORDER[i] === q
        ? {
            ...v,
            events: Array.from({ length: n }, (_, k): MusicEvent => ({
              id: `${q[0]}${k + 1}`,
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

/** How much a step costs in the quarters: steps first, then thirds. */
function stepCost(a: Pitch, b: Pitch): number {
  const d = Math.abs(midi(b) - midi(a));
  return d === 0 ? 9 : d <= 2 ? 0 : d <= 4 ? 3 : d <= 7 ? 6 : 9;
}

/** Steps, thirds, fourths, fifths, the octave and the minor sixth up (Fux p.27). */
function singable(x: Pitch, y: Pitch): boolean {
  const iv = melodic(x, y);
  return (
    ((iv.quality === "M" || iv.quality === "m") &&
      (iv.simple === 2 || iv.simple === 3) &&
      iv.size <= 3) ||
    (iv.quality === "P" && [4, 5, 8].includes(iv.size)) ||
    (intervalName(iv) === "m6" && iv.direction > 0)
  );
}

export interface MixedSolveOptions {
  count?: number;
  seed?: number;
  /** Nodes tried for the quarters against each half-note line. */
  budget?: number;
  /** Half-note lines to try. */
  halvesTries?: number;
  /** Half-note lines to try first ("r/2 A3/2 | ..."), with a whole-note guide for the quarters. */
  halves?: readonly { halves: string; guide?: string }[];
}

/** Answers for a mixed-values exercise: both moving voices, free of errors and warnings. */
export function solveMixed3(score: Score, opts: MixedSolveOptions = {}): SpeciesAnswer[] {
  const parts = mixedParts(score);
  if (!parts || score.frame.kind !== "mode") return [];
  const { cf, q, h, n } = parts;
  const final = score.frame.final;
  const count = opts.count ?? 1;
  const budget = opts.budget ?? 4000;
  const seed = opts.seed ?? 1;
  const rand = seeded(seed);
  const profile = resolveProfile(score.profile);
  const p = params3Of(profile);
  const raise = CADENTIAL_RAISE[final];
  const cfEvs = evsOfVoice(voiceOf(score, cf), n);
  if (typeof cfEvs === "string" || cfEvs.some((e) => !e.pitch)) return [];
  const qVoice = voiceOf(score, q);
  const pool = candidatePitches(qVoice.range).filter(
    (x) =>
      x.alter === 0 || (x.step === "B" && x.alter === -1) || (x.step === raise && x.alter === 1),
  );
  const centre = (midi(qVoice.range.low) + midi(qVoice.range.high)) / 2;
  const fpc = pcOf(pitch(final, 0, 4));
  const found: SpeciesAnswer[] = [];
  const seen = new Set<string>();

  // the half notes: given ones first, then second-species answers of this exercise
  const lines: { halves: string; guide: Pitch[] | null }[] = (opts.halves ?? []).map((x) => ({
    halves: x.halves,
    guide: x.guide ? x.guide.split(" ").map(parseTok) : null,
  }));
  const second = asSecondSpecies(score, q, h, n);
  for (const a of solveSpecies3(second, {
    count: opts.halvesTries ?? 4,
    seed,
    budget: 3000,
    wholeTries: opts.halvesTries ?? 4,
  })) {
    const hs = a.voices[h];
    const g = a.voices[q];
    if (hs && !lines.some((l) => l.halves === hs))
      lines.push({ halves: hs, guide: g ? g.split(" ").map(parseTok) : null });
  }

  const cons = (a: Pitch, b: Pitch, under: Pitch | null) =>
    classifyOver(interval(a, b), a, b, under, p.floor_tritone) !== "dissonant";
  const stepwise = (a: Pitch, b: Pitch) => melodic(a, b).size === 2;

  for (const line of lines) {
    for (const openRest of [true, false]) {
      if (found.length >= count) break;
      const hEvs = evsOf(line.halves, n);
      if (!hEvs) continue;
      const evs: EvS[] = speciesRhythm(3, n, rand, openRest).map((r) => ({
        bar: r.bar,
        pos: r.pos,
        dur: r.dur,
        pitch: null,
        tied: false,
        rest: !!r.rest,
        token: `${r.rest ? "r" : "_"}/${r.dur === UNIT ? "1" : "4"}`,
      }));
      const voices = { [cf]: cfEvs, [h]: hEvs, [q]: evs } as Record<Voice3, EvS[]>;
      const check = () => analyseMixed3({ final, voices, quarters: q, halves: h, cf }, p, profile);
      const hAt = (bar: number, pos: number) => eventAt(hEvs, bar, pos);
      const byBar = Array.from({ length: n }, (_, b) => evs.filter((e) => e.bar === b));
      let tries = 0;

      /** The bar's figures that keep the local rules: consonant where struck with another voice,
       * a dissonance only between steps the same way (the engine judges the rest). */
      const figures = (b: number, prev: Pitch | null, prev2: Pitch | null): Pitch[][] => {
        const slots = (byBar[b] as EvS[]).filter((e) => !e.rest);
        const c = cfEvs[b]?.pitch as Pitch;
        const out: { f: Pitch[]; cost: number }[] = [];
        const okAt = (x: Pitch, pos: number) => {
          const he = hAt(b, pos);
          const hp = he && !he.rest ? he.pitch : null;
          const struck = !!he && he.pos === pos && !he.tied;
          const withCf = cons(x, c, hp);
          const withH = !hp || cons(x, hp, c);
          return { withCf, withH, struck };
        };
        const walk = (k: number, acc: Pitch[], cost: number) => {
          if (out.length > 4000) return;
          if (k === slots.length) {
            out.push({ f: [...acc], cost });
            return;
          }
          const e = slots[k] as EvS;
          const before = k > 0 ? (acc[k - 1] as Pitch) : prev;
          const before2 = k > 1 ? (acc[k - 2] as Pitch) : k === 1 ? prev : prev2;
          for (const x of pool) {
            if (x.step === raise && x.alter === 1 && b !== n - 2) continue;
            if (before && (midi(before) === midi(x) || !singable(before, x))) continue;
            const { withCf, withH, struck } = okAt(x, e.pos);
            if (b === n - 1) {
              const lo = Math.min(midi(x), midi(c), midi(hEvs[hEvs.length - 1]?.pitch as Pitch));
              if (midi(x) === lo && pcOf(x) !== fpc) continue;
              if (!withCf || !withH) continue;
            }
            if (e.pos === 0 && (!withCf || !withH)) continue;
            if (struck && !withH) continue;
            // a dissonance: reached by step; left by step is judged when the next note is chosen
            if ((!withCf || !withH) && (!before || !stepwise(before, x))) continue;
            // the note before was dissonant: it must pass on by step the same way
            if (k > 0 || before) {
              const pe = k > 0 ? (slots[k - 1] as EvS) : null;
              if (pe && before) {
                const o = okAt(before, pe.pos);
                if (
                  (!o.withCf || !o.withH) &&
                  !(
                    before2 &&
                    stepwise(before2, before) &&
                    stepwise(before, x) &&
                    Math.sign(midi(before) - midi(before2)) === Math.sign(midi(x) - midi(before))
                  )
                )
                  continue;
              }
            }
            let d = before ? stepCost(before, x) : 0;
            d += Math.abs(midi(x) - centre) / 6;
            if (x.alter === -1) d += 3;
            if (before2 && midi(before2) === midi(x)) d += 2.5;
            const g = line.guide?.[b];
            if (e.pos === 0 && g && pcOf(g) === pcOf(x)) d -= 3;
            acc.push(x);
            walk(k + 1, acc, cost + d + rand() * 2);
            acc.pop();
          }
        };
        walk(0, [], 0);
        return out
          .sort((a, b2) => a.cost - b2.cost)
          .slice(0, 24)
          .map((x) => x.f);
      };

      const rec = (b: number, prev: Pitch | null, prev2: Pitch | null) => {
        if (found.length >= count || tries > budget) return;
        if (b === n) {
          const F = check();
          if (F.some(bad)) return;
          const s = voiceString(evs, false);
          const key = `${s}|${line.halves}`;
          if (seen.has(key)) return;
          seen.add(key);
          let motion = 0;
          const notes = evs.filter((e) => e.pitch);
          for (let i = 1; i < notes.length; i++)
            motion += Math.abs(midi(notes[i]?.pitch as Pitch) - midi(notes[i - 1]?.pitch as Pitch));
          found.push({
            voices: { [q]: s, [h]: line.halves },
            remarks: F.filter((f) => f.severity === "suggestion").length,
            motion,
          });
          return;
        }
        const slots = (byBar[b] as EvS[]).filter((e) => !e.rest);
        for (const f of figures(b, prev, prev2)) {
          if (found.length >= count || tries > budget) return;
          tries++;
          slots.forEach((e, k) => {
            e.pitch = f[k] as Pitch;
            e.token = `${pitchName(e.pitch)}/${e.dur === UNIT ? "1" : "4"}`;
          });
          const F = check();
          if (
            !F.some(
              (x) =>
                bad(x) &&
                x.at <= b + 1 &&
                !(x.rule === "CP1.MODE.FICTA_NONCADENTIAL" && x.at >= n - 1),
            )
          )
            rec(b + 1, f[f.length - 1] ?? null, f[f.length - 2] ?? prev);
          for (const e of slots) {
            e.pitch = null;
            e.token = `_/${e.dur === UNIT ? "1" : "4"}`;
          }
        }
      };
      rec(0, null, null);
    }
    if (found.length >= count) break;
  }
  return found;
}

function parseTok(t: string): Pitch {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(t);
  if (!m) throw new Error(`bad pitch ${t}`);
  return pitch(m[1] as Pitch["step"], m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0, Number(m[3]));
}

/** A voice in tokens as the engine's events. */
function evsOf(s: string, n: number): EvS[] | null {
  const events = movingEvents(s);
  if (!events) return null;
  const r = evsOfVoice({ events } as unknown as Voice, n);
  return typeof r === "string" ? null : r;
}

/** Other solutions for the solutions panel, cleanest and smoothest first. */
export function threeMixedSolutions(
  score: Score,
  count: number,
): { line: Pitch[]; score: Score; preference: number; remarks: number; note: string }[] {
  const all: SpeciesAnswer[] = [];
  const seen = new Set<string>();
  for (let seed = 1; seed <= 2 && all.length < count; seed++)
    for (const a of solveMixed3(score, { count: 2, seed, budget: 3000, halvesTries: 2 })) {
      const id = JSON.stringify(a.voices);
      if (!seen.has(id)) {
        seen.add(id);
        all.push(a);
      }
    }
  all.sort((a, b) => a.remarks - b.remarks || a.motion - b.motion);
  return all.slice(0, count).map((a, i) => ({
    line: [],
    score: withSpeciesAnswer(score, a),
    preference: count - i,
    remarks: a.remarks,
    note: "Both moving voices, written by the solver just now",
  }));
}
