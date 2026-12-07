/**
 * Corrections (Brief §16; exercise-generation.md §6) on the solver's engine. For one finding,
 * keep everything outside a small window and try every replacement inside it: one note, then two
 * adjacent notes, then three. A candidate is offered only if the target finding is gone, no new
 * error appears anywhere, and an unfinished exercise can still be completed. Candidates are
 * ranked by notes changed, then contour kept, then the warnings and suggestions they leave, then
 * accidentals, then how far the notes move. Every candidate is
 * a full analysis, so a correction is never unverified.
 */
import { direction } from "../music/intervals";
import { midi, pitchName, type Pitch } from "../music/pitch";
import type { MusicEvent, Score } from "../model/types";
import { analyse, type Analysis } from "./analysis";
import { resolveProfile, type ResolvedProfile } from "./profiles";
import {
  candidatePitches,
  counterpointIndex,
  counterpointLine,
  domains,
  lineBars,
  lineEvents,
  solve,
  withLine,
} from "./solver";
import type { Finding } from "./types";

export interface Change {
  /** 0-based bar. */
  bar: number;
  /** In a bar of two half notes, which half; absent for a whole note. */
  half?: "first" | "second";
  /** The counterpoint event changed. */
  eventId: string;
  from: Pitch;
  to: Pitch;
}

export interface Correction {
  changes: Change[];
  score: Score;
  analysis: Analysis;
  /** For an unfinished exercise: can the empty bars still be filled without an error? */
  completable: "yes" | "unknown" | "complete";
}

export interface CorrectionOptions {
  /** How many to return, best first (default 3). */
  max?: number;
  /** Largest window, in notes (default 3). */
  maxNotes?: number;
  profile?: ResolvedProfile;
  /** Solver nodes for the completion check of each candidate (default 5,000). */
  completionNodes?: number;
}

const overlaps = (a: readonly [number, number], b: readonly [number, number]) =>
  a[0] <= b[1] && b[0] <= a[1];

/** Does this analysis still contain the target finding (same rule, overlapping bars)? */
const stillThere = (a: Analysis, target: Finding) =>
  a.findings.some((f) => f.ruleId === target.ruleId && overlaps(f.bars, target.bars));

/** Directions of the counterpoint's moves, for "keeps the contour". */
function contour(line: readonly (Pitch | null)[]): (number | null)[] {
  const out: (number | null)[] = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i];
    const b = line[i + 1];
    out.push(a && b ? direction(a, b) : null);
  }
  return out;
}

/** Every combination of one pitch from each list, in order. */
function* product(lists: readonly (readonly Pitch[])[]): Generator<Pitch[]> {
  const pick = lists.map(() => 0);
  if (lists.some((l) => l.length === 0)) return;
  for (;;) {
    yield pick.map((j, k) => (lists[k] as Pitch[])[j] as Pitch);
    let k = lists.length - 1;
    while (k >= 0) {
      pick[k] = (pick[k] as number) + 1;
      if ((pick[k] as number) < (lists[k] as Pitch[]).length) break;
      pick[k] = 0;
      k--;
    }
    if (k < 0) return;
  }
}

const SOFT = { error: 0, warning: 3, suggestion: 1, info: 0 } as const;

/** Where an event is, for a change: its bar, and the half in a bar of two half notes. */
function where(e: MusicEvent): Pick<Change, "bar" | "half" | "eventId"> {
  const bar = Math.floor(e.onset.n / e.onset.d);
  if (e.duration.n * 2 !== e.duration.d) return { bar, eventId: e.id };
  return { bar, half: e.onset.n % e.onset.d === 0 ? "first" : "second", eventId: e.id };
}

export function corrections(
  score: Score,
  target: Finding,
  options: CorrectionOptions = {},
): Correction[] {
  const ci = counterpointIndex(score);
  if (ci < 0) return [];
  const voice = score.voices[ci];
  if (!voice) return [];
  const events = lineEvents(score);
  const barOf = lineBars(score);
  const profile = options.profile ?? resolveProfile(score.profile);
  const maxNotes = options.maxNotes ?? 3;
  const line = counterpointLine(score);
  const n = line.length;
  const before = analyse(score, { profile });
  const oldErrors = new Set(before.findings.filter((f) => f.severity === "error").map((f) => f.id));
  const editable = (i: number) => line[i] !== null && !events[i]?.locked;
  // the line positions in the finding's bars: one per bar in first species, up to two in second
  const [b0, b1] = [target.bars[0] - 1, target.bars[1] - 1];
  const inTarget = (i: number) => (barOf[i] as number) >= b0 && (barOf[i] as number) <= b1;
  const targetBars: number[] = [];
  for (let i = 0; i < n; i++) if (inTarget(i) && editable(i)) targetBars.push(i);
  if (targetBars.length === 0) return [];
  const p0 = targetBars[0] as number;
  const p1 = targetBars[targetBars.length - 1] as number;

  const cands = candidatePitches(voice.range);
  const domCache = new Map<number, Pitch[]>();
  const domain = (i: number): Pitch[] => {
    let d = domCache.get(i);
    if (!d) {
      // single-bar filtering only: the neighbours are fixed, so arc consistency adds nothing
      d = domains(score, [i], cands, profile).get(i) ?? [];
      domCache.set(i, d);
    }
    return d;
  };
  const complete = line.every((p) => p !== null);
  const oldContour = contour(line);

  const found: (Correction & { rank: number[] })[] = [];
  const seen = new Set<string>();
  for (let w = 1; w <= maxNotes && found.length === 0; w++) {
    // every run of w editable positions that touches the finding's bars
    for (let start = Math.max(0, p0 - w + 1); start <= Math.min(p1, n - w); start++) {
      const bars = Array.from({ length: w }, (_, k) => start + k);
      if (!bars.every(editable) || !bars.some((b) => targetBars.includes(b))) continue;
      const doms = bars.map((b) =>
        domain(b).filter((p) => pitchName(p) !== pitchName(line[b] as Pitch)),
      );
      if (doms.some((d) => d.length === 0)) continue;
      for (const choice of product(doms)) {
        const trial = line.slice();
        bars.forEach((b, k) => (trial[b] = choice[k] as Pitch));
        const key = trial.map((p) => (p ? pitchName(p) : "_")).join(" ");
        if (!seen.has(key)) {
          seen.add(key);
          const s = withLine(score, trial);
          const a = analyse(s, { profile });
          let ok =
            !stillThere(a, target) &&
            a.findings.every((f) => f.severity !== "error" || oldErrors.has(f.id));
          let completable: Correction["completable"] = "complete";
          if (ok && !complete) {
            const errs = new Set(a.findings.filter((f) => f.severity === "error").map((f) => f.id));
            const r = solve({
              score: s,
              keep: trial.map((p) => p !== null),
              ignore: errs,
              maxNodes: options.completionNodes ?? 5_000,
              profile,
            });
            // a change that leaves no way to finish the exercise is no correction
            completable = r.outcome === "solved" ? "yes" : "unknown";
            if (r.outcome === "unsolvable") ok = false;
          }
          if (ok) {
            const newContour = contour(trial);
            const contourKept = newContour.filter((d, k) => d === oldContour[k]).length;
            const soft = a.findings.reduce((t, f) => t + SOFT[f.severity], 0);
            const accidentals = bars.filter((b) => (trial[b] as Pitch).alter !== 0).length;
            const distance = bars.reduce(
              (t, b) => t + Math.abs(midi(trial[b] as Pitch) - midi(line[b] as Pitch)),
              0,
            );
            found.push({
              changes: bars.map((b) => ({
                ...where(events[b] as MusicEvent),
                from: line[b] as Pitch,
                to: trial[b] as Pitch,
              })),
              score: s,
              analysis: a,
              completable,
              rank: [w, -contourKept, soft, accidentals, distance],
            });
          }
        }
      }
    }
  }
  found.sort((x, y) => {
    for (let k = 0; k < x.rank.length; k++) {
      const d = (x.rank[k] as number) - (y.rank[k] as number);
      if (d !== 0) return d;
    }
    return 0;
  });
  return found.slice(0, options.max ?? 3).map((c) => ({
    changes: c.changes,
    score: c.score,
    analysis: c.analysis,
    completable: c.completable,
  }));
}

/**
 * The "locally legal but leads nowhere" check (Brief §16): for an unfinished exercise, can the
 * empty bars still be filled with the student's notes kept? Returns the first written note whose
 * note makes completion impossible (its 0-based bar, and its half in a bar of two half notes), or
 * null when completion is possible or the budget ran out.
 */
export function deadEnd(
  score: Score,
  options: { profile?: ResolvedProfile; maxNodes?: number } = {},
): { bar: number; half?: "first" | "second" } | null {
  const line = counterpointLine(score);
  if (line.every((p) => p !== null) || line.every((p) => p === null)) return null;
  const profile = options.profile ?? resolveProfile(score.profile);
  const a = analyse(score, { profile });
  const ignore = new Set(a.findings.filter((f) => f.severity === "error").map((f) => f.id));
  const maxNodes = options.maxNodes ?? 20_000;
  const run = (upto: number) =>
    solve({
      score,
      keep: line.map((p, i) => p !== null && i <= upto),
      ignore,
      maxNodes,
      profile,
    }).outcome;
  if (run(line.length) !== "unsolvable") return null;
  // the earliest written note from which no ending works
  for (let i = 0; i < line.length; i++) {
    if (line[i] === null) continue;
    if (run(i) === "unsolvable") {
      const { bar, half } = where(lineEvents(score)[i] as MusicEvent);
      return half ? { bar, half } : { bar };
    }
  }
  return null;
}
