/**
 * The solver for four voices (rulebook-four-voice.md §8). Note against note: the three added
 * voices bar by bar, depth first, each chord a consonant one that doubles a note of the triad
 * (Fux p.109), the voices in their written order, with no parallel perfects; a branch is dropped
 * as soon as the engine (engine.ts) finds an error or a warning in the bars already written.
 * Species 2-5: the whole-note voices from a note-against-note answer, then the moving voice note
 * by note in a fixed rhythm, as for three voices (three/solveSpecies.ts).
 */
import { classifyOver, interval, melodic, motion, perfectClass } from "../../music/intervals";
import { midi, pitch, pitchName, type Pitch } from "../../music/pitch";
import type { MusicEvent, Score, Voice } from "../../model/types";
import { movingEvents, voiceString } from "../../model/threeSpecies";
import { resolveProfile } from "../profiles";
import { candidatePitches, seeded } from "../solver";
import { CADENTIAL_RAISE } from "../rules/util";
import type { Finding3 } from "../three/engine";
import { speciesRhythm } from "../three/solveSpecies";
import { UNIT, type EvS, type MovingSpecies } from "../three/species";
import { analyseFour, floorMode, VOICES4 } from "./engine";
import type { Params4, Voice4 } from "./params";
import { fourInput, params4Of } from "./score";

export interface FourAnswer {
  /** The added voices in the fixture format ("D3 F3 ..." and, moving, "r/2 A3/2 | ..."). */
  voices: Partial<Record<Voice4, string>>;
  /** Suggestions it still raises. */
  remarks: number;
  /** Semitones moved by the added voices (less is smoother). */
  motion: number;
}

export interface FourSolveOptions {
  count?: number;
  seed?: number;
  /** Nodes tried before giving up. */
  budget?: number;
  /** Chords tried at each bar. */
  width?: number;
  /** Note-against-note answers to try under the moving voice (species 2-5). */
  wholeTries?: number;
}

const bad = (f: Finding3) => f.severity === "error" || f.severity === "warning";
// rules that judge a whole run of the line: settled only once it is written
const GROWABLE = new Set([
  "MEL.OUTLINE.TRITONE",
  "MEL.OUTLINE.DISSONANT",
  "MEL.LEAP.OUTLINE_NO_TURN",
]);
const pcOf = (x: Pitch) => ((midi(x) % 12) + 12) % 12;
const DUR_TOKEN: Record<number, string> = { 8: "1", 6: "2.", 4: "2", 2: "4", 1: "8" };

/** Settled at bar `bar` (0-based): bad findings in bars up to it. */
const settledBad = (F: readonly Finding3[], bar: number, n: number) =>
  F.some(
    (f) =>
      bad(f) &&
      f.at <= bar + 1 &&
      !GROWABLE.has(f.rule) &&
      !(f.rule === "CP1.MODE.FICTA_NONCADENTIAL" && f.at >= n - 1),
  );

/** The melodic intervals of a modal line (Fux p.27), and the repeated note. */
function singable(x: Pitch, y: Pitch): boolean {
  if (midi(x) === midi(y)) return x.alter === y.alter;
  const iv = melodic(x, y);
  return (
    ((iv.quality === "M" || iv.quality === "m") &&
      (iv.simple === 2 || iv.simple === 3) &&
      iv.size <= 3) ||
    (iv.quality === "P" && [4, 5, 8].includes(iv.size)) ||
    (iv.quality === "m" && iv.size === 6 && iv.direction > 0)
  );
}

const wholeEvs = (line: readonly (Pitch | null)[]): EvS[] =>
  line.map((x, i) => ({
    bar: i,
    pos: 0,
    dur: UNIT,
    pitch: x,
    tied: false,
    rest: false,
    token: `${x ? pitchName(x) : "_"}/1`,
  }));

interface Setup {
  cf: Voice4;
  mv: Voice4 | null;
  n: number;
  species: 1 | MovingSpecies;
  voices: Record<Voice4, EvS[]>;
}

function setupOf(score: Score): Setup | null {
  const got = fourInput(score);
  if (typeof got === "string") return null;
  const sp = score.context?.species;
  const species = got.mv && (sp === 2 || sp === 3 || sp === 4 || sp === 5) ? sp : 1;
  return { cf: got.cf, mv: got.mv, n: got.n, species, voices: got.voices };
}

const voiceOf = (score: Score, part: Voice4) => score.voices[VOICES4.indexOf(part)] as Voice;

/** The pitches a voice may take: naturals, B-flat, and the raised leading tone before the end. */
function poolOf(score: Score, part: Voice4, raise: string | undefined): Pitch[] {
  return candidatePitches(voiceOf(score, part).range).filter(
    (x) =>
      x.alter === 0 || (x.step === "B" && x.alter === -1) || (x.step === raise && x.alter === 1),
  );
}

type Lines4 = { lines: Record<Voice4, Pitch[]>; remarks: number; motion: number };

/** Note-against-note answers: the three added voices (or those not yet written). A depth-first
 * search easily commits early to a chord with no good way on, so it starts afresh with the next
 * seed (`restarts` times, `budget` nodes each) until it has `count` answers. */
export function solveFour1(
  score: Score,
  opts: FourSolveOptions & { parts?: readonly Voice4[]; restarts?: number } = {},
): Lines4[] {
  const count = opts.count ?? 1;
  const out: Lines4[] = [];
  const seen = new Set<string>();
  const seed0 = opts.seed ?? 1;
  for (let k = 0; k < (opts.restarts ?? 8) && out.length < count; k++)
    for (const a of solveOnce(score, {
      ...opts,
      seed: seed0 + 101 * k,
      count: count - out.length,
    })) {
      const key = VOICES4.map((v) => a.lines[v].map(pitchName).join(" ")).join("|");
      if (!seen.has(key)) {
        seen.add(key);
        out.push(a);
      }
    }
  return out;
}

function solveOnce(
  score: Score,
  opts: FourSolveOptions & { parts?: readonly Voice4[] } = {},
): Lines4[] {
  const set = setupOf(score);
  if (!set || score.frame.kind !== "mode") return [];
  const { cf, n } = set;
  const final = score.frame.final;
  const profile = resolveProfile(score.profile);
  const p = params4Of(profile);
  const mode = floorMode(p);
  const raise = CADENTIAL_RAISE[final];
  const fpc = pcOf(pitch(final, 0, 4));
  const rand = seeded(opts.seed ?? 1);
  const count = opts.count ?? 1;
  const budget = opts.budget ?? 1500;
  const width = opts.width ?? 24;
  const cfLine = set.voices[cf].map((e) => e.pitch);
  if (cfLine.some((x) => !x)) return [];
  // the student's notes are kept; the rest is written
  const given = {} as Record<Voice4, (Pitch | null)[]>;
  for (const v of VOICES4)
    given[v] = Array.from({ length: n }, (_, i) =>
      v === cf
        ? (cfLine[i] ?? null)
        : opts.parts && !opts.parts.includes(v)
          ? null
          : firstPitch(set.voices[v], i),
    );
  const added = VOICES4.filter((v) => v !== cf);
  const pools = Object.fromEntries(added.map((v) => [v, poolOf(score, v, raise)])) as Record<
    Voice4,
    Pitch[]
  >;
  const centre = Object.fromEntries(
    added.map((v) => {
      const r = voiceOf(score, v).range;
      return [v, (midi(r.low) + midi(r.high)) / 2];
    }),
  ) as Record<Voice4, number>;
  const lines = {} as Record<Voice4, (Pitch | null)[]>;
  for (const v of VOICES4) lines[v] = v === cf ? [...cfLine] : Array<Pitch | null>(n).fill(null);
  const found: Lines4[] = [];
  const seen = new Set<string>();
  let tries = 0;
  const check = () =>
    analyseFour(
      {
        final,
        species: 1,
        voices: Object.fromEntries(VOICES4.map((v) => [v, wholeEvs(lines[v])])) as Record<
          Voice4,
          EvS[]
        >,
        cf,
      },
      p,
      profile,
    );

  const chordOk = (ch: Record<Voice4, Pitch>, i: number): boolean => {
    // written order, upper neighbours within an octave
    for (let k = 0; k + 1 < 4; k++) {
      const hi = ch[VOICES4[k] as Voice4];
      const lo = ch[VOICES4[k + 1] as Voice4];
      if (midi(hi) < midi(lo)) return false;
      if (k < 2 && midi(hi) - midi(lo) > 12) return false;
    }
    const all = VOICES4.map((v) => ch[v]);
    const bass = all[3] as Pitch;
    for (let a = 0; a < 4; a++)
      for (let b = a + 1; b < 4; b++) {
        const x = all[a] as Pitch;
        const y = all[b] as Pitch;
        if (midi(x) === midi(y) && i > 0 && i < n - 1) return false;
        const rest = all.filter((_, j) => j !== a && j !== b);
        const floor = rest.reduce((lo, q) => (midi(q) < midi(lo) ? q : lo));
        if (classifyOver(interval(x, y), x, y, floor, mode) === "dissonant") return false;
      }
    const pcs = new Set(all.map(pcOf));
    const sims = new Set(all.slice(0, 3).map((x) => interval(bass, x).simple));
    if (i === 0) {
      if (pcOf(bass) !== fpc) return false;
      if ([...sims].some((s) => ![1, 3, 5, 8].includes(s))) return false;
    }
    if (i === n - 1) {
      if (pcOf(bass) !== fpc) return false;
      for (const x of all.slice(0, 3)) {
        const iv = interval(bass, x);
        if (iv.simple === 3 ? iv.quality !== "M" : perfectClass(iv) === null) return false;
      }
    } else if (i > 0 && !(pcs.size >= 3 && sims.has(3))) return false;
    return true;
  };

  const rec = (i: number) => {
    if (found.length >= count || tries > budget) return;
    if (i === n) {
      const F = check();
      if (F.some(bad)) return;
      const key = added.map((v) => lines[v].map((x) => pitchName(x as Pitch)).join(" ")).join("|");
      if (seen.has(key)) return;
      seen.add(key);
      let mo = 0;
      for (const v of added)
        for (let k = 1; k < n; k++)
          mo += Math.abs(midi(lines[v][k] as Pitch) - midi(lines[v][k - 1] as Pitch));
      found.push({
        lines: Object.fromEntries(VOICES4.map((v) => [v, [...lines[v]] as Pitch[]])) as Record<
          Voice4,
          Pitch[]
        >,
        remarks: F.filter((f) => f.severity === "suggestion").length,
        motion: mo,
      });
      return;
    }
    const opts1 = (v: Voice4): Pitch[] => {
      const g = given[v][i];
      if (g) return [g];
      const prev = i > 0 ? lines[v][i - 1] : null;
      return pools[v].filter(
        (x) => !(x.step === raise && x.alter === 1 && i !== n - 2) && (!prev || singable(prev, x)),
      );
    };
    const [s, a, t, b] = VOICES4.map(opts1) as [Pitch[], Pitch[], Pitch[], Pitch[]];
    const cand: { ch: Record<Voice4, Pitch>; cost: number }[] = [];
    const base = { [cf]: cfLine[i] as Pitch } as Record<Voice4, Pitch>;
    const lists: Record<Voice4, Pitch[]> = { soprano: s, alto: a, tenor: t, bass: b };
    lists[cf] = [cfLine[i] as Pitch];
    for (const x1 of lists.soprano)
      for (const x2 of lists.alto) {
        if (midi(x2) > midi(x1) || midi(x1) - midi(x2) > 12) continue;
        for (const x3 of lists.tenor) {
          if (midi(x3) > midi(x2) || midi(x2) - midi(x3) > 12) continue;
          for (const x4 of lists.bass) {
            if (midi(x4) > midi(x3)) continue;
            const ch = { ...base, soprano: x1, alto: x2, tenor: x3, bass: x4 };
            if (!chordOk(ch, i)) continue;
            // no parallel perfects with the chord before
            let par = false;
            let cost = 0;
            if (i > 0)
              for (let u = 0; u < 4 && !par; u++)
                for (let w = u + 1; w < 4; w++) {
                  const vu = VOICES4[u] as Voice4;
                  const vw = VOICES4[w] as Voice4;
                  const p1 = lines[vu][i - 1] as Pitch;
                  const q1 = lines[vw][i - 1] as Pitch;
                  const p2 = ch[vu];
                  const q2 = ch[vw];
                  const pc1 = perfectClass(interval(p1, q1));
                  const pc2 = perfectClass(interval(p2, q2));
                  const mo = motion(p1, q1, p2, q2);
                  if (pc2 && (mo === "parallel" || mo === "similar")) {
                    if (pc1 === pc2) {
                      par = true;
                      break;
                    }
                    cost += u === 0 && w === 3 ? 6 : 1;
                  }
                }
            if (par) continue;
            for (const v of added) {
              const x = ch[v];
              const prev = i > 0 ? (lines[v][i - 1] as Pitch) : null;
              const d = prev ? Math.abs(midi(x) - midi(prev)) : 0;
              cost += d === 0 ? 2.5 : d <= 2 ? 0 : d <= 4 ? 1 : d <= 7 ? 2.5 : 4;
              cost += Math.abs(midi(x) - centre[v]) / 8;
            }
            cost += rand() * 3;
            cand.push({ ch, cost });
          }
        }
      }
    cand.sort((x, y) => x.cost - y.cost);
    for (const c of cand.slice(0, width)) {
      if (found.length >= count || tries > budget) return;
      tries++;
      for (const v of added) lines[v][i] = c.ch[v];
      if (!settledBad(check(), i, n)) rec(i + 1);
      for (const v of added) lines[v][i] = null;
    }
  };
  rec(0);
  return found;
}

function firstPitch(evs: readonly EvS[], i: number): Pitch | null {
  const e = evs.find((x) => x.bar === i && x.pos === 0);
  return e && e.dur === UNIT ? e.pitch : null;
}

/** Answers for an exercise in any species: the added voices, free of errors and warnings. */
export function solveFour(score: Score, opts: FourSolveOptions = {}): FourAnswer[] {
  const set = setupOf(score);
  if (!set || score.frame.kind !== "mode") return [];
  if (set.species === 1 || !set.mv)
    return solveFour1(score, opts).map((a) => ({
      voices: Object.fromEntries(
        VOICES4.filter((v) => v !== set.cf).map((v) => [v, a.lines[v].map(pitchName).join(" ")]),
      ),
      remarks: a.remarks,
      motion: a.motion,
    }));
  return solveMoving(score, set, opts);
}

/** Species 2-5: whole-note voices from note-against-note answers, then the moving voice. */
function solveMoving(score: Score, set: Setup, opts: FourSolveOptions): FourAnswer[] {
  const { cf, n } = set;
  const mv = set.mv as Voice4;
  const species = set.species as MovingSpecies;
  if (score.frame.kind !== "mode") return [];
  const final = score.frame.final;
  const profile = resolveProfile(score.profile);
  const p: Params4 = params4Of(profile);
  const mode = floorMode(p);
  const count = opts.count ?? 1;
  const budget = opts.budget ?? 3000;
  const rand = seeded(opts.seed ?? 1);
  const raise = CADENTIAL_RAISE[final];
  const fpc = pcOf(pitch(final, 0, 4));
  const whole = VOICES4.filter((v) => v !== mv);
  const pool = poolOf(score, mv, raise);
  const r = voiceOf(score, mv).range;
  const centre = (midi(r.low) + midi(r.high)) / 2;
  const found: FourAnswer[] = [];
  const seen = new Set<string>();
  // the whole-note voices: the student's if all written, else note-against-note answers
  const asFirst: Score = {
    ...score,
    voices: score.voices.map((v) =>
      v.id === voiceOf(score, mv).id
        ? {
            ...v,
            events: Array.from({ length: n }, (_, k): MusicEvent => ({
              id: `${mv[0]}${k + 1}`,
              onset: { n: k, d: 1 },
              duration: { n: 1, d: 1 },
              locked: false,
              kind: "slot",
            })),
          }
        : v,
    ),
    context: { ...(score.context as NonNullable<Score["context"]>), species: 1, ratio: [1, 1] },
  };
  delete asFirst.context?.movingVoiceId;
  const wholes: Record<Voice4, Pitch[]>[] = [];
  const mine = whole.every((v) =>
    Array.from({ length: n }, (_, i) => firstPitch(set.voices[v], i)).every(Boolean),
  );
  if (mine)
    wholes.push(
      Object.fromEntries(
        whole.map((v) => [v, Array.from({ length: n }, (_, i) => firstPitch(set.voices[v], i))]),
      ) as Record<Voice4, Pitch[]>,
    );
  else
    for (let seed = 1; wholes.length < (opts.wholeTries ?? 4) && seed <= 8; seed++)
      for (const a of solveFour1(asFirst, {
        count: 2,
        seed: seed * 7 + (opts.seed ?? 1),
        budget: 3000,
      }))
        wholes.push(a.lines);

  for (const [wl, openRest] of [
    ...wholes.map((l) => [l, true] as const),
    ...wholes.map((l) => [l, false] as const),
  ]) {
    if (found.length >= count) break;
    const rhythm = speciesRhythm(species, n, rand, openRest);
    const evs: EvS[] = rhythm.map((x) => ({
      bar: x.bar,
      pos: x.pos,
      dur: x.dur,
      pitch: null,
      tied: false,
      rest: !!x.rest,
      token: `${x.rest ? "r" : "_"}/${DUR_TOKEN[x.dur] as string}`,
    }));
    const voices = {} as Record<Voice4, EvS[]>;
    for (const v of whole) voices[v] = v === cf ? set.voices[cf] : wholeEvs(wl[v]);
    voices[mv] = evs;
    const check = () => analyseFour({ final, species, voices, cf, moving: mv }, p, profile);
    let tries = 0;
    const rec = (k: number) => {
      if (found.length >= count || tries > budget) return;
      if (k === evs.length) {
        const F = check();
        if (F.some(bad)) return;
        const s = voiceString(evs, false);
        const key = whole.map((v) => wl[v].map(pitchName).join(" ")).join("|") + s;
        if (seen.has(key)) return;
        seen.add(key);
        let mo = 0;
        const notes = evs.filter((e) => e.pitch && !e.tied);
        for (let i = 1; i < notes.length; i++)
          mo += Math.abs(midi(notes[i]?.pitch as Pitch) - midi(notes[i - 1]?.pitch as Pitch));
        const out: Partial<Record<Voice4, string>> = { [mv]: s };
        for (const v of whole) if (v !== cf) out[v] = wl[v].map(pitchName).join(" ");
        found.push({
          voices: out,
          remarks: F.filter((f) => f.severity === "suggestion").length,
          motion: mo,
        });
        return;
      }
      const pos = rhythm[k] as (typeof rhythm)[number];
      const e = evs[k] as EvS;
      if (pos.rest) {
        rec(k + 1);
        return;
      }
      const prevEv = k > 0 ? (evs[k - 1] as EvS) : null;
      const prev = prevEv && !prevEv.rest ? prevEv.pitch : null;
      type Opt = { x: Pitch; tie: boolean; cost: number };
      const options: Opt[] = [];
      if (pos.tie && prev)
        options.push({
          x: prev,
          tie: true,
          cost: pos.tie === "always" ? -99 : species === 4 ? 0 : 5,
        });
      if (pos.tie !== "always" || !prev)
        for (const x of pool) {
          if (x.step === raise && x.alter === 1 && pos.bar !== n - 2) continue;
          if (prev && (midi(prev) === midi(x) || !singable(prev, x))) continue;
          const strong = species === 4 ? pos.pos === UNIT / 2 : pos.pos === 0;
          const others = whole
            .map((v) => (v === cf ? set.voices[cf] : voices[v]))
            .map((l) => l[pos.bar]?.pitch as Pitch);
          if (strong) {
            const diss = others.some((q, j) => {
              const rest = [...others.filter((_, m) => m !== j)];
              const floor = rest.reduce((lo, y) => (midi(y) < midi(lo) ? y : lo));
              return classifyOver(interval(x, q), x, q, floor, mode) === "dissonant";
            });
            if (diss) continue;
          }
          if (k === evs.length - 1) {
            const lo = Math.min(midi(x), ...others.map(midi));
            if (midi(x) === lo && pcOf(x) !== fpc) continue;
          }
          let cost = (prev ? stepCost(prev, x, species) : 0) + Math.abs(midi(x) - centre) / 5;
          cost += rand() * 3;
          options.push({ x, tie: false, cost });
        }
      options.sort((a, b) => a.cost - b.cost);
      for (const o of options) {
        if (found.length >= count || tries > budget) return;
        tries++;
        e.pitch = o.x;
        e.tied = o.tie;
        e.token = `${o.tie ? "~" : pitchName(o.x)}/${DUR_TOKEN[pos.dur] as string}`;
        if (!settledBad(check(), pos.bar - 1, n)) rec(k + 1);
        e.pitch = null;
        e.tied = false;
        e.token = `_/${DUR_TOKEN[pos.dur] as string}`;
      }
    };
    rec(0);
  }
  return found;
}

function stepCost(a: Pitch, b: Pitch, species: MovingSpecies): number {
  const d = Math.abs(midi(b) - midi(a));
  if (species === 3) return d === 0 ? 9 : d <= 2 ? 0 : d <= 4 ? 3 : d <= 7 ? 6 : 9;
  return d === 0 ? 6 : d <= 2 ? 0 : d <= 4 ? 1.5 : d <= 7 ? 3.5 : 6;
}

const parseTok = (t: string): Pitch => {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(t);
  if (!m) throw new Error(`bad pitch ${t}`);
  return pitch(m[1] as Pitch["step"], m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0, Number(m[3]));
};

/** An answer written into the exercise. */
export function withFourAnswer(score: Score, a: FourAnswer): Score {
  return {
    ...score,
    voices: score.voices.map((v, i) => {
      const s = a.voices[VOICES4[i] as Voice4];
      if (!s) return v;
      if (s.includes("/")) {
        const events = movingEvents(s);
        return events ? { ...v, events } : v;
      }
      const ps = s.split(" ").map(parseTok);
      return {
        ...v,
        events: ps.map((x, k): MusicEvent => ({
          id: v.events[k]?.id ?? `${v.id[0]}${k + 1}`,
          onset: { n: k, d: 1 },
          duration: { n: 1, d: 1 },
          locked: v.events[k]?.locked ?? false,
          kind: "note",
          pitch: x,
          tieToNext: false,
        })),
      };
    }),
  };
}

/** Solutions for the solutions panel: a couple of seeds, cleanest and smoothest first. */
export function fourSolutions(
  score: Score,
  count: number,
): { line: Pitch[]; score: Score; preference: number; remarks: number; note: string }[] {
  const all: FourAnswer[] = [];
  const seen = new Set<string>();
  for (let seed = 1; seed <= 2 && all.length < count; seed++)
    for (const a of solveFour(score, { count: 2, seed, budget: 2000, wholeTries: 2 })) {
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
