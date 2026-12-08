/** Runs one solver job. The worker calls this; so do tests and browsers without workers. */
import { analyse } from "../counterpoint/analysis";
import { corrections, deadEnd } from "../counterpoint/corrections";
import { otherSolutions } from "../counterpoint/solutions";
import { verifyElaboration } from "../counterpoint/linkSolve";
import { errorDrill } from "../library/drills";
import { generateExercise } from "../library/generator";
import type { Job, JobResult } from "./protocol";

export function runJob(job: Job): JobResult {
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
    case "solutions":
      return {
        kind: "solutions",
        solutions: otherSolutions(job.score, {
          count: job.count,
          ...(job.tries ? { tries: job.tries } : {}),
        }),
      };
    case "elaborate": {
      const r = verifyElaboration(job.score);
      return { kind: "elaborate", outcome: r.outcome, noRest: r.noRest ?? false };
    }
  }
}
