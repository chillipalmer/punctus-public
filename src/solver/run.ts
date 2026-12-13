/** Runs one solver job. The worker calls this; so do tests and browsers without workers. */
import { analyse } from "../counterpoint/analysis";
import { corrections, deadEnd } from "../counterpoint/corrections";
import { otherSolutions, runSeed } from "../counterpoint/solutions";
import { verifyElaboration } from "../counterpoint/linkSolve";
import { isDivided } from "../counterpoint/tonal/dividedScore";
import { isRhythm } from "../counterpoint/tonal/rhythmScore";
import { isModulating } from "../counterpoint/tonal/score";
import { isKennan3 } from "../counterpoint/three/kennanScore";
import { isThree } from "../counterpoint/three/score";
import { isCombined4, isFour } from "../counterpoint/four/score";
import { fourCombinedSolutions } from "../counterpoint/four/solveCombined";
import { fourSolutions } from "../counterpoint/four/solve";
import { threeSolutions } from "../counterpoint/three/solve";
import { threeSpeciesSolutions } from "../counterpoint/three/solveSpecies";
import { threeMixedSolutions } from "../counterpoint/three/solveMixed";
import { errorDrill } from "../library/drills";
import { findCantus } from "../library/cantus";
import { tonalErrorDrill } from "../library/tonalDrills";
import { threeErrorDrill } from "../library/threeDrills";
import { generateExercise } from "../library/generator";
import type { Score } from "../model/types";
import type { Job, JobResult } from "./protocol";

/**
 * The score of the last seed job, by its content: each job arrives as a fresh copy, and reusing
 * one object lets the solver's caches (kept by score object) serve every seed of a request.
 */
let lastScore: { key: string; score: Score } | null = null;
function sameScore(score: Score): Score {
  const key = JSON.stringify(score);
  if (lastScore?.key !== key) lastScore = { key, score };
  return lastScore.score;
}

export function runJob(job: Job): JobResult {
  // divided activity (stage V) rewrites both voices: the one-line solver does not apply. A
  // modulating exercise is read only once complete, so the solver cannot prune: its kept answer
  // stands in (library/kennan.ts KENNAN_MODULATION_ANSWERS). Freer rhythm has no solver yet:
  // its kept answer stands in too (library/kennanRhythm.ts)
  if (
    "score" in job &&
    (isDivided(job.score) || isKennan3(job.score) || isModulating(job.score) || isRhythm(job.score))
  ) {
    if (job.kind === "corrections") return { kind: "corrections", corrections: [] };
    if (job.kind === "dead-end") return { kind: "dead-end", deadEnd: null };
    if (job.kind === "solutions") return { kind: "solutions", solutions: [] };
  }
  // four voices: the added voices written together (four/solve.ts); no repairs yet
  if ("score" in job && isFour(job.score)) {
    if (job.kind === "corrections") return { kind: "corrections", corrections: [] };
    if (job.kind === "dead-end") return { kind: "dead-end", deadEnd: null };
    if (job.kind === "solutions")
      return {
        kind: "solutions",
        solutions: isCombined4(job.score)
          ? fourCombinedSolutions(job.score, job.count)
          : fourSolutions(job.score, job.count),
      };
  }
  // three voices: the two added voices are written together (three/solve.ts); no repairs yet
  if ("score" in job && isThree(job.score)) {
    if (job.kind === "corrections") return { kind: "corrections", corrections: [] };
    if (job.kind === "dead-end") return { kind: "dead-end", deadEnd: null };
    if (job.kind === "solutions") {
      const sp = job.score.context?.species;
      return {
        kind: "solutions",
        solutions: job.score.context?.halvesVoiceId
          ? threeMixedSolutions(job.score, job.count)
          : sp === 2 || sp === 3 || sp === 4 || sp === 5
            ? threeSpeciesSolutions(job.score, job.count)
            : threeSolutions(job.score, job.count),
      };
    }
  }
  switch (job.kind) {
    case "corrections": {
      const f = analyse(job.score).findings.find((x) => x.id === job.findingId);
      const found = f ? corrections(job.score, f, { max: job.max }) : [];
      return {
        kind: "corrections",
        corrections: found.map((c) => ({ changes: c.changes, completable: c.completable })),
      };
    }
    case "dead-end":
      return { kind: "dead-end", deadEnd: deadEnd(job.score) };
    case "generate":
      return { kind: "generate", generated: generateExercise(job.config) };
    case "drill":
      return { kind: "drill", drill: errorDrill(job.cantus, job.position, job.seed) };
    case "tonal-drill": {
      const e = findCantus(job.cantusId);
      return { kind: "tonal-drill", drill: e ? tonalErrorDrill(e, job.stage, job.seed) : null };
    }
    case "three-drill": {
      const e = findCantus(job.cantusId);
      return { kind: "three-drill", drill: e ? threeErrorDrill(e, job.stage, job.seed) : null };
    }
    case "solutions":
      return {
        kind: "solutions",
        solutions: otherSolutions(job.score, {
          count: job.count,
          ...(job.tries ? { tries: job.tries } : {}),
        }),
      };
    case "solution-seed":
      return { kind: "solution-seed", found: runSeed(sameScore(job.score), job.job) };
    case "elaborate": {
      const r = verifyElaboration(job.score);
      return { kind: "elaborate", outcome: r.outcome, noRest: r.noRest ?? false };
    }
  }
}
