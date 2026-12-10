/**
 * The solver for three voices note against note (rulebook-three-voice.md §8): it writes the two
 * voices beside the cantus at once. A depth-first search over pairs of notes, beat by beat, that
 * keeps only verticals which can be a good chord (consonant over the lowest note, and in a key a
 * chord with its third), orders the pairs by how smoothly each voice moves on, and drops a branch
 * as soon as the engine finds an error or a warning on the beats written so far. Mirrors
 * tools/t3_reference.py `search`, with that ordering added so that the first answers are singable.
 */
import { classify, interval } from "../../music/intervals";
import { midi, pitch, pitchName, type Pitch } from "../../music/pitch";
import type { Score, Voice } from "../../model/types";
import { resolveProfile, type ResolvedProfile } from "../profiles";
import { candidatePitches, seeded } from "../solver";
import { CADENTIAL_RAISE } from "../rules/util";
import { inKey } from "../tonal/key";
import { keyOf } from "../tonal/key";
import { pinsOf, severityOf, strengths } from "../tonal/score";
import { leapCase } from "../tonal/rules";
import { intervalName, melodic } from "../../music/intervals";
import {
  analyseModal3,
  analyseTonal3,
  clausula,
  progressionFindings,
  readings3,
  VOICES,
  type Finding3,
  type Lines,
} from "./engine";
import type { Voice3 } from "./params";
import { params3Of, VOICE_ORDER } from "./score";

export interface ThreeSolveOptions {
  /** How many answers to return. */
  count?: number;
  seed?: number;
  /** Nodes tried before giving up. */
  budget?: number;
}

export interface ThreeAnswer {
  /** The two added voices, by part. */
  lines: Partial<Record<Voice3, Pitch[]>>;
  /** Suggestions it still raises. */
  remarks: number;
  /** Semitones moved by the two voices together (less is smoother). */
  motion: number;
}

const bad = (f: Finding3) => f.severity === "error" || f.severity === "warning";

/**
 * Can this vertical be a good chord? Voices in their written order, the upper two within an
 * octave; in a key a chord with its third (a seventh chord may leave it out, and the first and
 * last chords may be a tripled root: Kennan Ex.18-19).
 */
function verticalOk(score: Score, c: Readonly<Record<Voice3, Pitch>>, edge: boolean): boolean {
  const [l, m, u] = [midi(c.lower), midi(c.middle), midi(c.upper)];
  if (!(l < m && m < u) || u - m > 12) return false;
  if (score.frame.kind === "key") {
    const key = keyOf(score.frame);
    return readings3(key, [c.lower, c.middle, c.upper]).some((r) => {
      const count = (x: string) => r.roles.filter((y) => y === x).length;
      if (r.chord.seventh)
        return count("7") === 1 && (r.roles.includes("3") || r.roles.includes("5"));
      if (edge && count("R") === 3) return true;
      return r.roles.includes("3") && count("5") < 3 && count("3") < 2;
    });
  }
  for (const x of [c.middle, c.upper])
    if (classify(interval(c.lower, x)) === "dissonant") return false;
  const up = interval(c.middle, c.upper);
  return !(up.simple === 2 || up.simple === 7);
}

const pcOf = (x: Pitch) => ((midi(x) % 12) + 12) % 12;

/** How much a voice's move costs in the search order: steps first, then thirds, a held note later. */
function stepCost(a: Pitch, b: Pitch): number {
  const d = Math.abs(midi(b) - midi(a));
  return d === 0 ? 3.5 : d <= 2 ? 0 : d <= 4 ? 2 : d <= 7 ? 4 : 7;
}

/**
 * The first and last chords stand on the final or tonic in the lowest voice, and in a key the
 * chord before the last has the dominant there (Fux Figs.101-119; Kennan p.28). Only a shortcut:
 * the engine judges the finished answer anyway.
 */
function edgeOk(
  score: Score,
  c: Readonly<Record<Voice3, Pitch>>,
  k: number,
  n: number,
  strength: readonly string[],
): boolean {
  const bass = c.lower;
  const home =
    score.frame.kind === "key"
      ? keyOf(score.frame).pc
      : pcOf(pitch(score.frame.kind === "mode" ? score.frame.final : "C", 0, 4));
  const dominant = (home + 7) % 12;
  // a key may open on V from an upbeat (Kennan p.13; tn TN.OPEN.TONIC)
  const upbeat = score.frame.kind === "key" && k === 0 && strength[0] === "w";
  if ((k === 0 || k === n - 1) && pcOf(bass) !== home && !(upbeat && pcOf(bass) === dominant))
    return false;
  if (score.frame.kind === "key") return k !== n - 2 || pcOf(bass) === dominant;
  if (k === 0)
    return [c.middle, c.upper].every((x) => [1, 3, 5, 8].includes(interval(bass, x).simple));
  if (k === n - 1)
    return [c.middle, c.upper].every((x) => {
      const iv = interval(bass, x);
      return iv.simple === 3 ? iv.quality === "M" : classify(iv) === "perfect";
    });
  return true;
}

/** The notes a voice may take: in the key, or the mode's notes (B-flat and the raised leading tone included). */
function poolOf(score: Score, v: Voice): Pitch[] {
  const all = candidatePitches(v.range);
  if (score.frame.kind === "key") {
    const key = keyOf(score.frame);
    return all.filter((x) => inKey(key, x));
  }
  const raise = score.frame.kind === "mode" ? CADENTIAL_RAISE[score.frame.final] : undefined;
  return all.filter(
    (x) =>
      x.alter === 0 || (x.step === "B" && x.alter === -1) || (x.step === raise && x.alter === 1),
  );
}

/** Answers for a three-voice exercise: the two voices beside the cantus, free of errors and warnings. */
export function solveThree(score: Score, opts: ThreeSolveOptions = {}): ThreeAnswer[] {
  const count = opts.count ?? 3;
  const budget = opts.budget ?? 40_000;
  const rand = seeded(opts.seed ?? 1);
  const profile: ResolvedProfile = resolveProfile(score.profile);
  const p = params3Of(profile);
  const cfIdx = score.voices.findIndex(
    (v) => v.id === score.context?.cantusVoiceId || v.role === "cantus",
  );
  const cf = VOICE_ORDER[cfIdx] as Voice3;
  const cantus = score.voices[cfIdx] as Voice;
  const n = cantus.events.length;
  const cfLine = cantus.events.map((e) => (e.kind === "note" ? e.pitch : null));
  if (cfLine.some((x) => x === null)) return [];
  const added = VOICES.filter((v) => v !== cf) as [Voice3, Voice3];
  const pools = added.map((v) => poolOf(score, score.voices[VOICE_ORDER.indexOf(v)] as Voice));
  // each voice keeps near the middle of its range
  const centre = added.map((v) => {
    const r = (score.voices[VOICE_ORDER.indexOf(v)] as Voice).range;
    return (midi(r.low) + midi(r.high)) / 2;
  });
  const key = score.frame.kind === "key" ? keyOf(score.frame) : null;
  const strength = key ? strengths(score, cantus) : [];
  const pins = key ? pinsOf(cantus) : [];
  const sev = severityOf(profile);
  const raise = score.frame.kind === "mode" ? CADENTIAL_RAISE[score.frame.final] : undefined;

  const lines: Record<Voice3, (Pitch | null)[]> = {
    upper: new Array<Pitch | null>(n).fill(null),
    middle: new Array<Pitch | null>(n).fill(null),
    lower: new Array<Pitch | null>(n).fill(null),
  };
  lines[cf] = cfLine.slice();
  const check = (fragment: boolean): Finding3[] => {
    const L = lines as Lines;
    if (score.frame.kind === "mode")
      return analyseModal3(score.frame.final, L, cf, p, profile, fragment);
    return analyseTonal3(
      { key: key as NonNullable<typeof key>, strength, lines: L, cf, pins, fragment },
      p,
      profile,
      sev,
    ).findings;
  };

  // the pairs each beat allows, smoothest first once the beat before is known
  const pairs: [Pitch, Pitch][][] = [];
  for (let k = 0; k < n; k++) {
    const row: [Pitch, Pitch][] = [];
    for (const a of pools[0] as Pitch[])
      for (const b of pools[1] as Pitch[]) {
        // the raised leading tone only where it leads to the close
        if (raise && k !== n - 2 && [a, b].some((x) => x.step === raise && x.alter === 1)) continue;
        const c = { [cf]: cfLine[k] as Pitch, [added[0]]: a, [added[1]]: b } as Record<
          Voice3,
          Pitch
        >;
        if (verticalOk(score, c, k === 0 || k === n - 1) && edgeOk(score, c, k, n, strength))
          row.push([a, b]);
      }
    pairs.push(row);
  }

  // the close: the last two chords together (Fux p.78: two voices close 2-1 against 7-1; Kennan
  // p.28: ... V I, the leading tone rising), so that the search never writes its way into a
  // cadence that cannot be reached
  const chordOf = (k: number, pr: readonly [Pitch, Pitch]) =>
    ({ [cf]: cfLine[k] as Pitch, [added[0]]: pr[0], [added[1]]: pr[1] }) as Record<Voice3, Pitch>;
  const closes = (pen: readonly [Pitch, Pitch], last: readonly [Pitch, Pitch]): boolean => {
    const a = chordOf(n - 2, pen);
    const b = chordOf(n - 1, last);
    const frame = score.frame;
    if (frame.kind === "mode") {
      const fpc = pcOf(pitch(frame.final, 0, 4));
      const pairsOk = (
        [
          ["middle", "upper"],
          ["lower", "upper"],
          ["lower", "middle"],
        ] as const
      ).some(([x, y]) => clausula(a[x], a[y], b[x], b[y], fpc));
      if (!pairsOk) return false;
      // the leading tone: raised where it rises to the final, never doubled, never falling away
      return VOICES.every((v) => {
        if (!raise || a[v].step !== raise) return true;
        if (a[v].alter === 0) return !(pcOf(b[v]) === fpc && midi(b[v]) > midi(a[v]));
        return (
          midi(b[v]) - midi(a[v]) === 1 && VOICES.filter((w) => a[w].step === raise).length === 1
        );
      });
    }
    const k = keyOf(score.frame as Extract<Score["frame"], { kind: "key" }>);
    // the leading tone in any voice rises to the tonic, or falls to the fifth in the middle voice
    return VOICES.every((v) => {
      const x = a[v];
      const y = b[v];
      if (pcOf(x) !== (k.pc + 11) % 12) return true;
      const rise = midi(y) - midi(x);
      return rise === 1 || (v === "middle" && (midi(x) - midi(y) === 3 || midi(x) - midi(y) === 4));
    });
  };
  // which pair may follow which: no parallel or hidden perfects, no cross relation, and each
  // voice moves by an interval its line allows; then keep only the pairs from which the close
  // can still be reached (arc consistency along the exercise), so the search seldom runs dry
  const tonal = score.frame.kind === "key";
  const singable = (x: Pitch, y: Pitch, v: Voice3) => {
    if (tonal)
      return midi(x) === midi(y)
        ? v === "middle"
        : leapCase(x, y) === null && melodic(x, y).size <= 8;
    const iv = melodic(x, y);
    return (
      ((iv.quality === "M" || iv.quality === "m") &&
        (iv.simple === 2 || iv.simple === 3) &&
        iv.size <= 3) ||
      (iv.quality === "P" && [1, 4, 5, 8].includes(iv.size)) ||
      (intervalName(iv) === "m6" && iv.direction > 0)
    );
  };
  const twoChords: Record<Voice3, (Pitch | null)[]> = {
    upper: new Array<Pitch | null>(n).fill(null),
    middle: new Array<Pitch | null>(n).fill(null),
    lower: new Array<Pitch | null>(n).fill(null),
  };
  const follows = (k: number, a: readonly [Pitch, Pitch], b: readonly [Pitch, Pitch]): boolean => {
    if (!singable(a[0], b[0], added[0]) || !singable(a[1], b[1], added[1])) return false;
    if (k + 1 === n - 1 && !closes(a, b)) return false;
    const x = chordOf(k, a);
    const y = chordOf(k + 1, b);
    for (const v of VOICES) {
      twoChords[v][k] = x[v];
      twoChords[v][k + 1] = y[v];
    }
    const F = progressionFindings(twoChords as Lines, n, p, tonal);
    for (const v of VOICES) {
      twoChords[v][k] = null;
      twoChords[v][k + 1] = null;
    }
    return !F.some(bad);
  };
  const next: number[][][] = pairs.map(() => []);
  for (let k = n - 2; k >= 0; k--) {
    const here = pairs[k] as [Pitch, Pitch][];
    const there = pairs[k + 1] as [Pitch, Pitch][];
    const links = here.map((a) => there.flatMap((b, j) => (follows(k, a, b) ? [j] : [])));
    // drop the pairs with nowhere to go, renumbering the links of the beat before
    const keep = here.map((_, i) => (links[i] as number[]).length > 0);
    pairs[k] = here.filter((_, i) => keep[i]);
    next[k] = links.filter((_, i) => keep[i]);
  }

  const found: ThreeAnswer[] = [];
  const seen = new Set<string>();
  let tries = 0;
  const chosen: number[] = [];
  const rec = (k: number) => {
    if (found.length >= count || tries > budget) return;
    if (k === n) {
      const F = check(false);
      if (F.some(bad)) {
        return;
      }
      const ans = added.map((v) => lines[v].slice() as Pitch[]);
      const id = ans.map((l) => l.map(pitchName).join(" ")).join("|");
      if (seen.has(id)) return;
      seen.add(id);
      let mv = 0;
      for (const l of ans)
        for (let i = 1; i < l.length; i++)
          mv += Math.abs(midi(l[i] as Pitch) - midi(l[i - 1] as Pitch));
      found.push({
        lines: { [added[0]]: ans[0], [added[1]]: ans[1] },
        remarks: F.filter((f) => f.severity === "suggestion").length,
        motion: mv,
      });
      return;
    }
    const prevA = k > 0 ? (lines[added[0]][k - 1] as Pitch) : null;
    const prevB = k > 0 ? (lines[added[1]][k - 1] as Pitch) : null;
    const row: number[] =
      k === 0
        ? (pairs[0] as unknown[]).map((_, i) => i)
        : ((next[k - 1] as number[][])[chosen[k - 1] as number] ?? []);
    const scored = row.map((idx) => {
      const pr = (pairs[k] as [Pitch, Pitch][])[idx] as [Pitch, Pitch];
      const move =
        (prevA && prevB ? stepCost(prevA, pr[0]) + stepCost(prevB, pr[1]) : 0) +
        (Math.abs(midi(pr[0]) - (centre[0] as number)) +
          Math.abs(midi(pr[1]) - (centre[1] as number))) /
          5;
      // a little randomness so that each seed finds other answers
      return { pr, idx, cost: move + rand() * 3 };
    });
    scored.sort((x, y) => x.cost - y.cost);
    for (const { pr, idx } of scored) {
      if (found.length >= count || tries > budget) return;
      tries++;
      chosen[k] = idx;
      lines[added[0]][k] = pr[0];
      lines[added[1]][k] = pr[1];
      // the last chord is judged as the finished exercise (rec(n) keeps it)
      const F = check(k < n - 1);
      // the raised leading tone before the last note reads as ficta until the close is written
      const waits = (f: Finding3) => k === n - 2 && f.rule === "CP1.MODE.FICTA_NONCADENTIAL";
      if (!F.some((f) => bad(f) && f.at <= k + 1 && !waits(f))) rec(k + 1);
      lines[added[0]][k] = null;
      lines[added[1]][k] = null;
    }
  };
  rec(0);
  return found;
}

/** An answer written into the exercise, both added voices filled. */
export function withAnswer(score: Score, a: ThreeAnswer): Score {
  return {
    ...score,
    voices: score.voices.map((v, i) => {
      const line = a.lines[VOICE_ORDER[i] as Voice3];
      if (!line) return v;
      return {
        ...v,
        events: v.events.map((e, k) => {
          const x = line[k] as Pitch;
          return {
            id: e.id,
            onset: e.onset,
            duration: e.duration,
            locked: e.locked,
            ...(e.annotations ? { annotations: e.annotations } : {}),
            kind: "note" as const,
            pitch: pitch(x.step, x.alter, x.octave),
            tieToNext: false,
          };
        }),
      };
    }),
  };
}

/**
 * Other solutions for the solutions panel: answers from a few seeds, cleanest and smoothest
 * first, each as a whole score (both added voices are rewritten).
 */
export function threeSolutions(
  score: Score,
  count: number,
): { line: Pitch[]; score: Score; preference: number; remarks: number; note: string }[] {
  const all: ThreeAnswer[] = [];
  const seen = new Set<string>();
  for (let seed = 1; seed <= 4 && all.length < count * 3; seed++)
    for (const a of solveThree(score, { count: 3, seed, budget: 6000 })) {
      const id = JSON.stringify(a.lines);
      if (!seen.has(id)) {
        seen.add(id);
        all.push(a);
      }
    }
  all.sort((a, b) => a.remarks - b.remarks || a.motion - b.motion);
  return all.slice(0, count).map((a, i) => ({
    line: [],
    score: withAnswer(score, a),
    preference: count - i,
    remarks: a.remarks,
    note: "Both voices, written by the solver just now",
  }));
}
