/**
 * Help from the solver (mvp-plan M6): repairs for a finding, the "leads nowhere" check and other
 * solutions. Each runs in the solver worker; a newer request of the same kind cancels the older
 * one, and an answer for a score that has since changed is ignored.
 */
import { useEffect, useMemo, useState } from "react";
import type { Analysis } from "../counterpoint/analysis";
import type { Place } from "../counterpoint/corrections";
import type { RankedSolution } from "../counterpoint/solutions";
import { counterpointLine, withLine } from "../counterpoint/solver";
import { analyse } from "../counterpoint/analysis";
import { storedAnswer } from "../counterpoint/storedAnswer";
import type { Score } from "../model/types";
import { dividedAnswer, floridAnswer } from "../library/kennan";
import { libraryAnswer, loadLibraryAnswers } from "../library/libraryAnswers";
import { threeAnswer } from "../library/three";
import { fourAnswer, fourKept } from "../library/four";
import { fourCombinedAnswer, fourCombinedKept } from "../library/fourCombined";
import { isCombined4, isFour } from "../counterpoint/four/score";
import { threeSpeciesAnswer } from "../library/threeSpecies";
import { threeMixedAnswer } from "../library/threeMixed";
import { isThree } from "../counterpoint/three/score";
import { isDivided } from "../counterpoint/tonal/dividedScore";
import { isRhythm } from "../counterpoint/tonal/rhythmScore";
import { isMelody } from "../counterpoint/tonal/melodyScore";
import { melodyAnswer } from "../library/melodies";
import { sequenceAnswer } from "../library/sequences";
import { rhythmAnswer } from "../library/kennanRhythm";
import { mixedAnswer } from "../library/kennanMixed";
import { labelAnswer } from "../library/kennanSuspensions";
import { isKennan3 } from "../counterpoint/three/kennanScore";
import { kennan3Answer } from "../library/threeKennan";
import { pitchName, type Pitch } from "../music/pitch";
import { Cancelled, run, runSolutions } from "../solver/client";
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
    !isDivided(score) &&
    !isKennan3(score) &&
    !isRhythm(score) &&
    !isMelody(score) &&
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

/**
 * Other solutions for the same cantus, once asked for. A tonal florid exercise also has the
 * answer Punctus keeps for it (library/kennan.ts), which the search may not reach in time: it is
 * listed after the answers found, or alone when the search finds none.
 */
export function useSolutions(score: Score, asked: boolean): Pending<RankedSolution[]> | "idle" {
  const labels = score.context?.suspensionLabels === true;
  const divided =
    labels || isDivided(score) || isKennan3(score) || isRhythm(score) || isMelody(score);
  // the library's kept answers load alongside the search, so they are there when it ends
  const r = useJob(score, asked && !divided ? "solutions" : null, (s) =>
    Promise.all([runSolutions(s, 5), loadLibraryAnswers().catch(() => {})]).then(([x]) => x),
  );
  // The list must keep its identity between renders: the workspace plays the solution being
  // viewed, and a new list each render (the playhead re-renders every frame) would hand the
  // player a new score every frame, restarting the notes each time.
  return useMemo(() => {
    if (divided) {
      // divided activity: the answer Punctus keeps, both voices rewritten (library/kennan.ts)
      if (!asked) return "idle";
      const answer = labels
        ? labelAnswer(score)
        : score.context?.sequence
          ? sequenceAnswer(score)
          : isMelody(score)
            ? melodyAnswer(score)
            : isKennan3(score)
              ? kennan3Answer(score)
              : isRhythm(score)
                ? score.context?.figures
                  ? mixedAnswer(score)
                  : rhythmAnswer(score)
                : dividedAnswer(score);
      if (!answer) return [];
      const remarks = analyse(answer).findings.filter((f) => f.severity !== "info").length;
      const k3 = score.context?.kennan3;
      const note = score.context?.sequence
        ? "Punctus's answer: the pattern continued exactly"
        : isMelody(score)
          ? "Punctus's model melody (one of many good answers)"
          : isRhythm(score)
            ? "Punctus's answer"
            : k3
              ? `Punctus's answer, the ${k3.edit.length === 1 ? `${k3.edit[0]} voice` : k3.edit.length === 2 ? "two lower voices" : "three voices"} written`
              : undefined;
      return [{ line: [], score: answer, preference: 0, remarks, ...(note ? { note } : {}) }];
    }
    if (isFour(score)) {
      // four voices: the answer Punctus keeps (or Fux's own) first, then the solver's
      const combined = isCombined4(score);
      const answer = combined ? fourCombinedAnswer(score) : fourAnswer(score);
      if (r === "idle" || r === undefined || !answer) return r;
      const remarks = analyse(answer).findings.filter((f) => f.severity !== "info").length;
      const same = (x: RankedSolution) =>
        JSON.stringify(x.score?.voices) === JSON.stringify(answer.voices);
      return [
        {
          line: [],
          score: answer,
          preference: 0,
          remarks,
          note: (combined ? fourCombinedKept(score) : fourKept(score))
            ? "Punctus's answer, every voice"
            : "Fux's own setting",
        },
        ...(r ?? []).filter((x) => !same(x)),
      ];
    }
    if (isThree(score)) {
      // three voices: the answer Punctus keeps comes first, then the ones the solver writes now
      const answer = threeAnswer(score) ?? threeMixedAnswer(score) ?? threeSpeciesAnswer(score);
      if (r === "idle" || r === undefined || !answer) return r;
      const remarks = analyse(answer).findings.filter((f) => f.severity !== "info").length;
      const same = (x: RankedSolution) =>
        JSON.stringify(x.score?.voices) === JSON.stringify(answer.voices);
      const found = (r ?? []).filter((x) => !same(x));
      return [
        { line: [], score: answer, preference: 0, remarks, note: "Punctus's answer, both voices" },
        ...found,
      ];
    }
    // the answer kept when the exercise was made (a generated cantus) or kept for a library
    // exercise, first while it still passes the rules in force, so the list is never empty
    const stored = storedAnswer(score) ?? storedAnswer(score, libraryAnswer(score));
    if (stored && r !== "idle" && r !== undefined) {
      const key = (x: RankedSolution) =>
        JSON.stringify((x.score ?? withLine(score, x.line)).voices);
      const found = (r ?? []).filter((x) => key(x) !== key(stored));
      return [stored, ...found].slice(0, 5);
    }
    const kept = floridAnswer(score);
    if (r === "idle" || r === undefined || !kept) return r;
    const same = (x: RankedSolution) =>
      x.line.length === kept.length &&
      x.line.every((p, i) => pitchName(p) === pitchName(kept[i] as Pitch));
    const list = r ?? [];
    if (list.some(same)) return list;
    const remarks = analyse(withLine(score, kept)).findings.length;
    return [...list, { line: kept, preference: 0, remarks }];
  }, [score, asked, divided, labels, r]);
}
