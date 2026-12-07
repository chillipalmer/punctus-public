/**
 * Help from the solver (mvp-plan M6): repairs for a finding, the "leads nowhere" check and other
 * solutions. Each runs in the solver worker; a newer request of the same kind cancels the older
 * one, and an answer for a score that has since changed is ignored.
 */
import { useEffect, useState } from "react";
import type { Analysis } from "../counterpoint/analysis";
import type { Place } from "../counterpoint/corrections";
import type { RankedSolution } from "../counterpoint/solutions";
import { counterpointLine } from "../counterpoint/solver";
import type { Score } from "../model/types";
import { Cancelled, run } from "../solver/client";
import type { CorrectionResult } from "../solver/protocol";

/** undefined: working; null: the search failed. */
export type Pending<T> = T | undefined | null;

interface Keyed<T> {
  score: Score;
  key: string;
  value: Pending<T>;
}

function useJob<T>(
  score: Score,
  key: string | null,
  start: (score: Score) => Promise<T>,
  delay = 0,
): Pending<T> | "idle" {
  const [got, setGot] = useState<Keyed<T> | null>(null);
  useEffect(() => {
    if (key === null) return;
    let live = true;
    const t = setTimeout(() => {
      start(score).then(
        (value) => live && setGot({ score, key, value }),
        (err: unknown) => {
          if (live && !(err instanceof Cancelled)) setGot({ score, key, value: null });
        },
      );
    }, delay);
    return () => {
      live = false;
      clearTimeout(t);
    };
    // start is a fresh closure each render; key and score say when to rerun
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [score, key, delay]);
  if (key === null) return "idle";
  return got && got.score === score && got.key === key ? got.value : undefined;
}

/** Repairs for one finding, best first. */
export function useFixes(
  score: Score,
  findingId: string | null,
): Pending<CorrectionResult[]> | "idle" {
  return useJob(score, findingId, (s) =>
    run({ kind: "corrections", score: s, findingId: findingId ?? "", max: 3 }).then(
      (r) => r.corrections,
    ),
  );
}

/**
 * The "leads nowhere" check, for an unfinished exercise whose notes so far break no rule. Waits
 * a moment after the last edit so that typing stays smooth.
 */
export function useDeadEnd(score: Score, analysis: Analysis, enabled: boolean): Place | null {
  const line = counterpointLine(score);
  const applies =
    enabled &&
    line.some((p) => p !== null) &&
    line.some((p) => p === null) &&
    !analysis.findings.some((f) => f.severity === "error");
  const r = useJob(
    score,
    applies ? "dead-end" : null,
    (s) => run({ kind: "dead-end", score: s }).then((x) => x.deadEnd),
    250,
  );
  return r && r !== "idle" ? r : null;
}

/** Other solutions for the same cantus, once asked for. */
export function useSolutions(score: Score, asked: boolean): Pending<RankedSolution[]> | "idle" {
  return useJob(score, asked ? "solutions" : null, (s) =>
    run({ kind: "solutions", score: s, count: 5 }).then((r) => r.solutions),
  );
}
