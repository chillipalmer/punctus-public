/**
 * Messages between the app and the solver worker (architecture.md §5). Everything here is plain
 * data, so it survives structured cloning.
 */
import type { Change, Correction, Place } from "../counterpoint/corrections";
import type { RankedSolution, SeedJob, SeedResult } from "../counterpoint/solutions";
import type { Elaboration } from "../counterpoint/linkSolve";
import type { Score } from "../model/types";
import type { Drill } from "../library/drills";
import type { Position, Starter } from "../library/exercises";
import type { Generated, GeneratorConfig } from "../library/generator";
import type { DrillStage } from "../library/tonalDrills";
import type { ThreeDrillStage } from "../library/threeDrills";

export type Job =
  | { kind: "corrections"; score: Score; findingId: string; max: number }
  | { kind: "generate"; config: GeneratorConfig }
  | { kind: "drill"; cantus: Starter; position: Position; seed: number }
  /** A tonal spot-the-error drill (rulebook-tonal-drills.md §1) on a library cantus. */
  | { kind: "tonal-drill"; cantusId: string; stage: DrillStage; seed: number }
  /** A three-voice spot-the-error drill (rulebook-tonal-drills.md §6). */
  | { kind: "three-drill"; cantusId: string; stage: ThreeDrillStage; seed: number }
  | { kind: "dead-end"; score: Score }
  | { kind: "solutions"; score: Score; count: number; tries?: number }
  /** One of the searches behind other solutions; the app runs several side by side. */
  | { kind: "solution-seed"; score: Score; job: SeedJob }
  | { kind: "elaborate"; score: Score };

export interface CorrectionResult {
  changes: Change[];
  completable: Correction["completable"];
}

export type JobResult =
  | { kind: "corrections"; corrections: CorrectionResult[] }
  | { kind: "generate"; generated: Generated | null }
  | { kind: "drill"; drill: Drill | null }
  | { kind: "tonal-drill"; drill: Drill | null }
  | { kind: "three-drill"; drill: Drill | null }
  | { kind: "dead-end"; deadEnd: Place | null }
  | { kind: "solutions"; solutions: RankedSolution[] }
  | { kind: "solution-seed"; found: SeedResult }
  | { kind: "elaborate"; outcome: Elaboration["outcome"]; noRest: boolean };

export interface Request {
  id: number;
  job: Job;
}
export type Reply =
  { id: number; ok: true; result: JobResult } | { id: number; ok: false; error: string };
