/**
 * The solver for three voices with one moving in species 2-5 (rulebook-three-voice-species.md
 * §8): the whole-note voice first (taken from the exercise if the student has written it, else
 * from note-against-note answers of the same cantus), then the moving voice, note by note in a
 * fixed rhythm, depth first, dropping a branch as soon as the engine (species.ts) finds an error
 * or a warning in the bars already written.
 */
import { classifyOver, interval, melodic, intervalName } from "../../music/intervals";
import { midi, pitch, pitchName, type Pitch } from "../../music/pitch";
import type { MusicEvent, Score, Voice } from "../../model/types";
import { movingEvents, evsOfVoice, voiceString } from "../../model/threeSpecies";
import { resolveProfile } from "../profiles";
import { candidatePitches, seeded } from "../solver";
import { CADENTIAL_RAISE } from "../rules/util";
import { fifthRhythm } from "../fifth/rhythms";
import { VOICES, type Finding3 } from "./engine";
import type { Voice3 } from "./params";
import { movingPart, params3Of, VOICE_ORDER } from "./score";
import { solveThree } from "./solve";
import { analyseSpecies3, UNIT, type EvS, type MovingSpecies } from "./species";

export interface SpeciesAnswer {
  /** The two added voices in the fixture format ("D3 F3 ..." and "r/2 A3/2 | ..."). */
  voices: Partial<Record<Voice3, string>>;
  /** Suggestions it still raises. */
  remarks: number;
  /** Semitones moved by the moving voice (less is smoother). */
  motion: number;
}

export interface SpeciesSolveOptions {
  count?: number;
  seed?: number;
  /** Nodes tried for each whole-note voice before moving on. */
  budget?: number;
  /** Whole-note voices to try at most. */
  wholeTries?: number;
}

const bad = (f: Finding3) => f.severity === "error" || f.severity === "warning";
const pcOf = (x: Pitch) => ((midi(x) % 12) + 12) % 12;

/** One position of the rhythm the moving voice is written in. */
interface Pos {
  bar: number;
  pos: number;
  dur: number;
  rest?: boolean;
  /** "always": the note before held over; "maybe": held over or struck. */
  tie?: "always" | "maybe";
}

const LEN: Record<string, number> = { "1": 8, "2.": 6, "2": 4, "4": 2, "8": 1 };

/** The rhythm of the moving voice: as Fux writes each species in three voices (Figs.121-159). */
export function speciesRhythm(
  species: MovingSpecies,
  n: number,
  rand: () => number,
  openRest = true,
): Pos[] {
  const out = rhythmOf(species, n, rand);
  if (!openRest && out[0]?.rest) delete out[0].rest;
  return out;
}

function rhythmOf(species: MovingSpecies, n: number, rand: () => number): Pos[] {
  const out: Pos[] = [];
  if (species === 5) {
    fifthRhythm(n, rand).forEach((bar, i) => {
      let pos = 0;
      for (const t of bar) {
        const dur = LEN[t.replace(/^[~r]/, "")] ?? 2;
        out.push({
          bar: i,
          pos,
          dur,
          ...(t.startsWith("r") ? { rest: true } : {}),
          ...(t.startsWith("~") ? { tie: "always" as const } : {}),
        });
        pos += dur;
      }
    });
    return out;
  }
  for (let i = 0; i < n - 1; i++) {
    if (species === 3)
      for (const pos of [0, 2, 4, 6])
        out.push({ bar: i, pos, dur: 2, ...(i === 0 && pos === 0 ? { rest: true } : {}) });
    else
      for (const pos of [0, 4]) {
        const p: Pos = { bar: i, pos, dur: 4 };
        if (i === 0 && pos === 0) p.rest = true;
        else if (pos === 0 && species === 4) p.tie = "maybe";
        else if (pos === 0 && species === 2 && i === n - 2) p.tie = "maybe"; // the cadence ligature
        out.push(p);
      }
  }
  out.push({ bar: n - 1, pos: 0, dur: 8 });
  return out;
}

const DUR_TOKEN: Record<number, string> = { 8: "1", 6: "2.", 4: "2", 2: "4", 1: "8" };

/** How much a step costs in the search order: steps first, then thirds; a held note later. */
function stepCost(a: Pitch, b: Pitch, species: MovingSpecies): number {
  const d = Math.abs(midi(b) - midi(a));
  if (species === 3) return d === 0 ? 9 : d <= 2 ? 0 : d <= 4 ? 3 : d <= 7 ? 6 : 9;
  return d === 0 ? 6 : d <= 2 ? 0 : d <= 4 ? 1.5 : d <= 7 ? 3.5 : 6;
}

/** The melodic intervals a modal line takes (Fux p.27): steps, thirds, fourths, fifths, the
 * octave, and the minor sixth upwards. */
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

interface Parts {
  cf: Voice3;
  mv: Voice3;
  w: Voice3;
  n: number;
  species: MovingSpecies;
}

function partsOf(score: Score): Parts | null {
  const sp = score.context?.species;
  if (sp !== 2 && sp !== 3 && sp !== 4 && sp !== 5) return null;
  const cfIdx = score.voices.findIndex(
    (v) =>
      v.id === score.context?.cantusVoiceId ||
      (!score.context?.cantusVoiceId && v.role === "cantus"),
  );
  const cf = VOICE_ORDER[cfIdx];
  const mv = movingPart(score);
  if (!cf || !mv || cf === mv) return null;
  const w = VOICES.find((v) => v !== cf && v !== mv) as Voice3;
  const n = (score.voices[cfIdx] as Voice).events.length;
  return { cf, mv, w, n, species: sp };
}

const voiceOf = (score: Score, part: Voice3) => score.voices[VOICE_ORDER.indexOf(part)] as Voice;

/** The exercise as note against note, for whole-note voices from solve.ts. */
function asFirstSpecies(score: Score, mv: Voice3, n: number): Score {
  return {
    ...score,
    voices: score.voices.map((v, i) =>
      VOICE_ORDER[i] === mv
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
}

/** The whole-note voices to try: the student's, if written, else note-against-note answers. */
export function wholeCandidates(score: Score, extra: readonly string[] = [], tries = 6): Pitch[][] {
  const parts = partsOf(score);
  if (!parts) return [];
  const { mv, w, n } = parts;
  const mine = voiceOf(score, w).events.map((e) => (e.kind === "note" ? e.pitch : null));
  if (mine.every((x) => x !== null)) return [mine as Pitch[]];
  const out: Pitch[][] = [];
  const seen = new Set<string>();
  const push = (l: Pitch[]) => {
    const k = l.map(pitchName).join(" ");
    if (
      l.length === n &&
      !seen.has(k) &&
      l.every((x, i) => !mine[i] || midi(mine[i] as Pitch) === midi(x))
    ) {
      seen.add(k);
      out.push(l);
    }
  };
  for (const s of extra) push(s.split(" ").map((t) => ({ ...parseTok(t) })));
  const first = asFirstSpecies(score, mv, n);
  for (let seed = 1; out.length < tries && seed <= tries; seed++)
    for (const a of solveThree(first, { count: 3, seed, budget: 6000 })) {
      const l = a.lines[w];
      if (l) push(l);
    }
  return out.slice(0, tries);
}

function parseTok(t: string): Pitch {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(t);
  if (!m) throw new Error(`bad pitch ${t}`);
  return pitch(m[1] as Pitch["step"], m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0, Number(m[3]));
}

/** Answers for an exercise: the whole-note voice and the moving voice, free of errors and warnings. */
export function solveSpecies3(
  score: Score,
  opts: SpeciesSolveOptions & { wholes?: readonly string[] } = {},
): SpeciesAnswer[] {
  const parts = partsOf(score);
  if (!parts || score.frame.kind !== "mode") return [];
  const { cf, mv, w, n, species } = parts;
  const final = score.frame.final;
  const count = opts.count ?? 1;
  const budget = opts.budget ?? 3000;
  const rand = seeded(opts.seed ?? 1);
  const profile = resolveProfile(score.profile);
  const p = params3Of(profile);
  const raise = CADENTIAL_RAISE[final];
  const cfEvs = evsOfVoice(voiceOf(score, cf), n);
  if (typeof cfEvs === "string" || cfEvs.some((e) => !e.pitch)) return [];
  const mvVoice = voiceOf(score, mv);
  const pool = candidatePitches(mvVoice.range).filter(
    (x) =>
      x.alter === 0 || (x.step === "B" && x.alter === -1) || (x.step === raise && x.alter === 1),
  );
  const centre = (midi(mvVoice.range.low) + midi(mvVoice.range.high)) / 2;
  const fpc = pcOf(pitch(final, 0, 4));
  const found: SpeciesAnswer[] = [];
  const seen = new Set<string>();

  const wholes = wholeCandidates(score, opts.wholes ?? [], opts.wholeTries ?? 6);
  for (const [wl, openRest] of [
    ...wholes.map((l) => [l, true] as const),
    ...wholes.map((l) => [l, false] as const),
  ]) {
    if (found.length >= count) break;
    const wEvs: EvS[] = wl.map((x, i) => ({
      bar: i,
      pos: 0,
      dur: UNIT,
      pitch: x,
      tied: false,
      rest: false,
      token: `${pitchName(x)}/1`,
    }));
    const rhythm = speciesRhythm(species, n, rand, openRest);
    const evs: EvS[] = rhythm.map((r) => ({
      bar: r.bar,
      pos: r.pos,
      dur: r.dur,
      pitch: null,
      tied: false,
      rest: !!r.rest,
      token: `${r.rest ? "r" : "_"}/${DUR_TOKEN[r.dur] as string}`,
    }));
    const voices = { [cf]: cfEvs, [w]: wEvs, [mv]: evs } as Record<Voice3, EvS[]>;
    const whole = { [cf]: cfEvs.map((e) => e.pitch as Pitch), [w]: wl } as Record<Voice3, Pitch[]>;
    const check = () => analyseSpecies3({ final, species, voices, moving: mv, cf }, p, profile);
    let tries = 0;

    const rec = (k: number) => {
      if (found.length >= count || tries > budget) return;
      if (k === evs.length) {
        const F = check();
        if (F.some(bad)) return;
        const s = voiceString(evs, false);
        if (seen.has(s)) return;
        seen.add(s);
        let motion = 0;
        const notes = evs.filter((e) => e.pitch && !e.tied);
        for (let i = 1; i < notes.length; i++)
          motion += Math.abs(midi(notes[i]?.pitch as Pitch) - midi(notes[i - 1]?.pitch as Pitch));
        found.push({
          voices: { [w]: wl.map(pitchName).join(" "), [mv]: s },
          remarks: F.filter((f) => f.severity === "suggestion").length,
          motion,
        });
        return;
      }
      const r = rhythm[k] as Pos;
      const e = evs[k] as EvS;
      if (r.rest) {
        rec(k + 1);
        return;
      }
      const prevEv = k > 0 ? (evs[k - 1] as EvS) : null;
      const prev = prevEv && !prevEv.rest ? prevEv.pitch : null;
      type Opt = { x: Pitch; tie: boolean; cost: number };
      const opts: Opt[] = [];
      if (r.tie && prev)
        opts.push({ x: prev, tie: true, cost: r.tie === "always" ? -99 : species === 4 ? 0 : 5 });
      if (r.tie !== "always" || !prev)
        for (const x of pool) {
          if (x.step === raise && x.alter === 1 && r.bar !== n - 2) continue;
          if (prev && (midi(prev) === midi(x) || !singable(prev, x))) continue;
          // a struck note on the beat that carries the bar's harmony is consonant with both
          const strong = species === 4 ? r.pos === UNIT / 2 : r.pos === 0;
          if (strong) {
            const a = whole[cf][r.bar] as Pitch;
            const b = whole[w][r.bar] as Pitch;
            if (
              classifyOver(interval(x, a), x, a, b, p.floor_tritone) === "dissonant" ||
              classifyOver(interval(x, b), x, b, a, p.floor_tritone) === "dissonant"
            )
              continue;
          }
          // the last note: the final, or its fifth or third above the lowest voice
          if (k === evs.length - 1) {
            const lo = Math.min(midi(x), midi(whole[cf][n - 1] as Pitch), midi(wl[n - 1] as Pitch));
            if (midi(x) === lo && pcOf(x) !== fpc) continue;
          }
          let cost = (prev ? stepCost(prev, x, species) : 0) + Math.abs(midi(x) - centre) / 5;
          cost += rand() * 3;
          opts.push({ x, tie: false, cost });
        }
      opts.sort((a, b) => a.cost - b.cost);
      const bar = r.bar;
      for (const o of opts) {
        if (found.length >= count || tries > budget) return;
        tries++;
        e.pitch = o.x;
        e.tied = o.tie;
        e.token = `${o.tie ? "~" : pitchName(o.x)}/${DUR_TOKEN[r.dur] as string}`;
        const F = check();
        // findings in the bars before this one are settled (a ficta note waits for the close)
        if (
          !F.some(
            (f) =>
              bad(f) && f.at <= bar && !(f.rule === "CP1.MODE.FICTA_NONCADENTIAL" && f.at >= n - 1),
          )
        )
          rec(k + 1);
        e.pitch = null;
        e.tied = false;
        e.token = `_/${DUR_TOKEN[r.dur] as string}`;
      }
    };
    rec(0);
  }
  return found;
}

/** An answer written into the exercise. */
export function withSpeciesAnswer(score: Score, a: SpeciesAnswer): Score {
  return {
    ...score,
    voices: score.voices.map((v, i) => {
      const part = VOICE_ORDER[i] as Voice3;
      const s = a.voices[part];
      if (!s) return v;
      if (s.includes("/")) {
        const events = movingEvents(s);
        return events ? { ...v, events } : v;
      }
      const ps = s.split(" ").map(parseTok);
      return {
        ...v,
        events: v.events.map((e, k): MusicEvent => ({
          id: e.id,
          onset: e.onset,
          duration: e.duration,
          locked: e.locked,
          kind: "note",
          pitch: ps[k] as Pitch,
          tieToNext: false,
        })),
      };
    }),
  };
}

/**
 * Other solutions for the solutions panel: answers from a couple of seeds, cleanest and smoothest
 * first, each as a whole score (the whole-note voice and the moving voice).
 */
export function threeSpeciesSolutions(
  score: Score,
  count: number,
): { line: Pitch[]; score: Score; preference: number; remarks: number; note: string }[] {
  const all: SpeciesAnswer[] = [];
  const seen = new Set<string>();
  for (let seed = 1; seed <= 2 && all.length < count; seed++)
    for (const a of solveSpecies3(score, { count: 2, seed, budget: 2500, wholeTries: 2 })) {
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
    note: "Both voices, written by the solver just now",
  }));
}
