/**
 * "Show other solutions" (Brief §16, §33; mvp-plan M6): several distinct valid counterpoints for
 * the same cantus, ranked by what the textbooks ask of a good counterpoint (rulebook §4.1). The
 * ranking never decides what is correct, only the order in which valid answers are shown.
 */
import { interval, melodic, motion, perfectClass } from "../music/intervals";
import { midi, pitchName, type Pitch } from "../music/pitch";
import type { MusicEvent, Score } from "../model/types";
import { fifthRhythm, withRhythm } from "./fifth/rhythms";
import { analyse } from "./analysis";
import { linkOf, parseFrame } from "./link";
import { withFrame } from "./linkSolve";
import { resolveProfile, type ResolvedProfile } from "./profiles";
import { assessQuality } from "./quality";
import {
  counterpointIndex,
  counterpointLine,
  lineBars,
  lineEvents,
  seeded,
  solve,
  tiePositions,
  withLine,
} from "./solver";

export interface RankedSolution {
  line: Pitch[];
  /**
   * Fifth species: the answer with its own rhythm, and the bar of each line position. Other
   * species keep the exercise's rhythm, so the line alone is the answer.
   */
  score?: Score;
  bars?: number[];
  /** Preference score, higher first. */
  preference: number;
  /** Warnings and suggestions it still raises (0 for a fully clean answer). */
  remarks: number;
}

/**
 * What the textbooks ask of a good first-species counterpoint, in the order of how many of them
 * say it and how firmly (docs/counterpoint-rulebook.md §4.1). Each measure is 0 to 1, higher is
 * better. The ingredients are stated by the sources [S]; the order and the weights are Punctus's
 * reading of them [I] until a teacher has ranked a sample blind (Q14).
 */
export interface Qualities {
  /** No warnings or suggestions left: each is already a rule with its own sources. */
  clean: number;
  /**
   * The musical-shape reading (docs/quality-analysis.md, Q69): 1 when every measure reads well,
   * less for each "mixed" (half) and "worth another look" (a whole), shared over the measures.
   */
  shape: number;
  /** Thirds and sixths rather than perfect consonances inside the exercise. */
  imperfect: number;
  /** Contrary motion between the voices. */
  contrary: number;
  /** Few repeated notes. */
  noRepeats: number;
  /** One highest note, reached once. */
  climax: number;
  /** Stepwise motion in the counterpoint. */
  stepwise: number;
  /** No one pitch used so often that it dominates. */
  noDominant: number;
}

/** Weights in priority order; each step down halves, so an earlier quality usually wins. */
export const WEIGHTS: Readonly<Record<keyof Qualities, number>> = {
  clean: 128,
  shape: 64,
  imperfect: 32,
  contrary: 16,
  noRepeats: 8,
  climax: 4,
  stepwise: 2,
  noDominant: 1,
};

export function qualities(
  score: Score,
  full: readonly Pitch[],
  profile?: ResolvedProfile,
): Qualities & { remarks: number } {
  let line = full;
  const ci = counterpointIndex(score);
  const cantus = score.voices[1 - ci];
  const cf = cantus?.events.map((e) => (e.kind === "note" ? e.pitch : null)) ?? [];
  const bars = cf.length;
  const above = ci === 0;
  const fourth = score.context?.species === 4;
  const fifth = score.context?.species === 5;
  // vertical measures read the downbeats: the first note of each bar (every note in first
  // species; in second species the weak-beat notes are judged by the rules, not ranked) [I].
  // Fourth species reads its reduction instead: the second halves, with the ties left out
  // (rulebook-fourth-species.md T4.REDUCTION), and its melody is the struck notes [I].
  const down: (Pitch | null)[] = new Array<Pitch | null>(bars).fill(null);
  const allBars = lineBars(score);
  if (fifth) {
    // fifth species: the note sounding on each downbeat (tied over or struck) [I]; the melody is
    // the struck notes
    const evs = lineEvents(withLine(score, full));
    const struck: Pitch[] = [];
    evs.forEach((e: MusicEvent, i) => {
      const p = full[i] as Pitch;
      if (e.onset.n % e.onset.d === 0) down[allBars[i] as number] = p;
      const prev = evs[i - 1];
      if (!(prev?.kind === "note" && prev.tieToNext)) struck.push(p);
    });
    line = struck;
  } else if (fourth)
    line.forEach((p, i) => {
      down[allBars[i] as number] = p;
    });
  else for (let i = line.length - 1; i >= 0; i--) down[allBars[i] as number] = line[i] as Pitch;
  if (fourth) {
    const ties = tiePositions(score);
    line = line.filter(
      (p, i) => !(ties.has(i) && line[i - 1] && pitchName(line[i - 1] as Pitch) === pitchName(p)),
    );
  }
  const n = line.length;
  let imperfect = 0;
  let contrary = 0;
  let steps = 0;
  let repeats = 0;
  for (let b = 0; b < bars; b++) {
    const c = cf[b];
    const p = down[b];
    if (!c || !p) continue;
    const iv = above ? interval(c, p) : interval(p, c);
    if (b > 0 && b < bars - 1 && perfectClass(iv) === null) imperfect++;
    const c2 = cf[b + 1];
    const p2 = down[b + 1];
    if (c2 && p2 && motion(c, p, c2, p2) === "contrary") contrary++;
  }
  for (let i = 0; i + 1 < n; i++) {
    const p = line[i] as Pitch;
    const p2 = line[i + 1] as Pitch;
    if (melodic(p, p2).size === 2) steps++;
    if (pitchName(p) === pitchName(p2)) repeats++;
  }
  const counts = new Map<string, number>();
  for (const p of line) counts.set(pitchName(p), (counts.get(pitchName(p)) ?? 0) + 1);
  const high = Math.max(...line.map(midi));
  const atTop = line.filter((p) => midi(p) === high).length;
  const report = assessQuality(withLine(score, full), profile);
  const shape = report?.observations.length
    ? 1 -
      report.observations.reduce(
        (t, o) => t + (o.level === "look" ? 2 : o.level === "mixed" ? 1 : 0),
        0,
      ) /
        (2 * report.observations.length)
    : 0.5;
  const remarks = analyse(withLine(score, full), profile ? { profile } : {}).findings.filter(
    (f) => f.severity === "warning" || f.severity === "suggestion",
  ).length;
  const moves = Math.max(1, n - 1);
  const barMoves = Math.max(1, bars - 1);
  const inner = Math.max(1, bars - 2);
  return {
    remarks,
    clean: 1 / (1 + remarks),
    shape,
    imperfect: imperfect / inner,
    contrary: contrary / barMoves,
    stepwise: steps / moves,
    climax: atTop === 1 ? 1 : 0,
    noRepeats: 1 - repeats / moves,
    // the most-used pitch's share of the line, against an even spread
    noDominant: 1 - Math.max(...counts.values()) / n,
  };
}

/** The preference score: the weighted sum of the qualities. */
const weigh = (q: Qualities): number =>
  (Object.keys(WEIGHTS) as (keyof Qualities)[]).reduce((t, k) => t + WEIGHTS[k] * q[k], 0);

export function preference(
  score: Score,
  line: readonly Pitch[],
  profile?: ResolvedProfile,
): number {
  return weigh(qualities(score, line, profile));
}

/** Bars where two lines differ by note name: a line moved by an octave counts as the same. */
const name = (p: Pitch) => `${p.step}${p.alter}`;
const differ = (a: readonly Pitch[], b: readonly (Pitch | null)[]) =>
  a.filter((p, i) => !b[i] || name(p) !== name(b[i] as Pitch)).length;

/**
 * Up to `count` valid counterpoints that differ from each other, and from the student's own
 * line, in at least `minDifference` bars. Clean answers come first; valid ones with remarks fill
 * in when there are too few.
 */
/** For an exercise that elaborates a frame, the score with the frame entered and kept. */
function frameOf(score: Score): { score: Score; keep?: boolean[] } {
  const c = linkOf(score);
  return c?.id === "link.frame" ? withFrame(score, parseFrame(c.params.frame)) : { score };
}

/** Nodes for the one longer search when the short ones find nothing [P]. */
export const FALLBACK_NODES = 200_000;

export function otherSolutions(
  score: Score,
  options: {
    count?: number;
    minDifference?: number;
    tries?: number;
    profile?: ResolvedProfile;
  } = {},
): RankedSolution[] {
  if (counterpointIndex(score) < 0) return [];
  if (score.context?.species === 5) return fifthSolutions(score, options);
  const profile = options.profile ?? resolveProfile(score.profile);
  const count = options.count ?? 5;
  const minDiff = options.minDifference ?? 3;
  const own = counterpointLine(score);
  // an exercise that elaborates a frame: the frame's notes stay, and only the rest is searched
  const framed = frameOf(
    withLine(
      score,
      own.map(() => null),
    ),
  );
  const blank = framed.score;
  const pool = new Map<string, Pitch[]>();
  const tries = options.tries ?? 24;
  // third species: a seed that does not find an answer quickly rarely finds one at all, and each
  // node costs more (four notes a bar), so give each seed less and stop once the pool is full
  const quarters = score.context?.species === 3;
  for (const avoid of [["error", "warning", "suggestion"], ["error"]] as const) {
    for (let seed = 1; seed <= tries; seed++) {
      if (quarters && pool.size >= count * 3) break;
      const r = solve({
        score: blank,
        ...(framed.keep ? { keep: framed.keep } : {}),
        seed,
        avoid: [...avoid],
        maxNodes: quarters ? 1_500 : 4_000,
        profile,
        flats: "corrective",
      });
      if (r.outcome !== "solved") continue;
      for (const s of r.solutions) pool.set(s.map(pitchName).join(" "), s);
    }
    if (pool.size >= count * 3) break;
  }
  // reliability pass (2026-12-08): some library exercises (fourth species below a low cantus)
  // have answers that the short searches above miss; one longer search still finds one, so the
  // student who asks for a solution is never told there is none when there is
  if (pool.size === 0) {
    const r = solve({
      score: blank,
      ...(framed.keep ? { keep: framed.keep } : {}),
      seed: 1,
      avoid: ["error"],
      maxNodes: FALLBACK_NODES,
      profile,
      flats: "corrective",
    });
    if (r.outcome === "solved")
      for (const s of r.solutions) pool.set(s.map(pitchName).join(" "), s);
  }
  const ranked = [...pool.entries()]
    .map(([key, line]) => {
      const q = qualities(score, line, profile);
      return { key, line, remarks: q.remarks, preference: weigh(q) };
    })
    .sort((a, b) => b.preference - a.preference || a.key.localeCompare(b.key));
  const picked: RankedSolution[] = [];
  for (const r of ranked) {
    if (picked.length >= count) break;
    if (differ(r.line, own) < minDiff) continue;
    if (picked.some((p) => differ(r.line, p.line) < minDiff)) continue;
    picked.push({ line: r.line, preference: r.preference, remarks: r.remarks });
  }
  return picked;
}

/** The pitch sounding on each downbeat, by note name (null: none yet). */
function downbeats(score: Score): (string | null)[] {
  const v = score.voices[counterpointIndex(score)];
  const out: (string | null)[] = [];
  for (const e of v?.events ?? [])
    if (e.onset.n % e.onset.d === 0)
      out[Math.floor(e.onset.n / e.onset.d)] = e.kind === "note" ? name(e.pitch) : null;
  return out;
}
/** The rhythm of each bar, as text. */
function rhythmOf(score: Score): string[] {
  const v = score.voices[counterpointIndex(score)];
  const out: string[] = [];
  v?.events.forEach((e, i) => {
    const b = Math.floor(e.onset.n / e.onset.d);
    const prev = v.events[i - 1];
    const tie = prev?.kind === "note" && prev.tieToNext ? "~" : "";
    out[b] = `${out[b] ?? ""}${tie}${(e.duration.n * 8) / e.duration.d},`;
  });
  return out;
}
/** Bars where two fifth-species answers differ: in the downbeat note or in the rhythm. */
function differ5(a: Score, b: Score): number {
  const [da, db, ra, rb] = [downbeats(a), downbeats(b), rhythmOf(a), rhythmOf(b)];
  let n = 0;
  for (let i = 0; i < Math.max(da.length, db.length); i++)
    if (!da[i] || da[i] !== db[i] || ra[i] !== rb[i]) n++;
  return n;
}

/**
 * Fifth species: each answer brings its own rhythm. Each seed builds a rhythm (fifth/rhythms.ts)
 * and asks the solver for pitches in it; the answers are ranked as in the other species.
 */
function fifthSolutions(
  score: Score,
  options: { count?: number; minDifference?: number; tries?: number; profile?: ResolvedProfile },
): RankedSolution[] {
  const ci = counterpointIndex(score);
  const profile = options.profile ?? resolveProfile(score.profile);
  const count = options.count ?? 5;
  const minDiff = options.minDifference ?? 3;
  const bars = score.voices[1 - ci]?.events.length ?? 0;
  const tries = options.tries ?? 24;
  const pool = new Map<string, { line: Pitch[]; score: Score }>();
  for (const avoid of [["error", "warning", "suggestion"], ["error"]] as const) {
    for (let seed = 1; seed <= tries; seed++) {
      if (pool.size >= count * 3) break;
      const framed = frameOf(withRhythm(score, ci, fifthRhythm(bars, seeded(seed * 7919))));
      const blank = framed.score;
      const r = solve({
        score: blank,
        ...(framed.keep ? { keep: framed.keep } : {}),
        seed,
        avoid: [...avoid],
        maxNodes: 3_000,
        profile,
        flats: "corrective",
      });
      if (r.outcome !== "solved") continue;
      for (const s of r.solutions) {
        const sol = withLine(blank, s);
        pool.set(`${rhythmOf(sol).join("|")} ${s.map(pitchName).join(" ")}`, {
          line: s,
          score: sol,
        });
      }
    }
    if (pool.size >= count * 3) break;
  }
  const ranked = [...pool.entries()]
    .map(([key, x]) => {
      const q = qualities(x.score, x.line, profile);
      return { key, ...x, remarks: q.remarks, preference: weigh(q) };
    })
    .sort((a, b) => b.preference - a.preference || a.key.localeCompare(b.key));
  const picked: (RankedSolution & { score: Score })[] = [];
  for (const r of ranked) {
    if (picked.length >= count) break;
    if (differ5(r.score, score) < minDiff) continue;
    if (picked.some((p) => differ5(r.score, p.score) < minDiff)) continue;
    picked.push({
      line: r.line,
      score: r.score,
      bars: lineBars(r.score),
      preference: r.preference,
      remarks: r.remarks,
    });
  }
  return picked;
}
