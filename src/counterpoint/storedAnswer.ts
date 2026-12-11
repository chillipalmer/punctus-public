/**
 * An answer Punctus keeps for an exercise (ExerciseContext.answer for a generated cantus, or the
 * library's own, library/libraryAnswers.ts) put back into the score. Kept only while it still
 * has no error under the rules in force: the student may have changed profile or rules since.
 * Warnings it raises are counted as remarks, as for the answers the search finds; the answers
 * Punctus keeps have none, except the few library exercises listed in
 * fixtures/library-answers.json where no warning-free answer has been found.
 */
import type { Score, Voice } from "../model/types";
import type { Pitch } from "../music/pitch";
import { analyse } from "./analysis";
import { counterpointIndex, counterpointLine, lineBars } from "./solver";
import type { RankedSolution } from "./solutions";

export function storedAnswer(
  score: Score,
  answer: Voice | null | undefined = score.context?.answer,
): RankedSolution | null {
  const ci = counterpointIndex(score);
  if (!answer || ci < 0 || score.voices[ci]?.id !== answer.id) return null;
  const filled: Score = {
    ...score,
    voices: score.voices.map((v, i) => (i === ci ? { ...v, events: answer.events } : v)),
  };
  const findings = analyse(filled).findings;
  if (findings.some((f) => f.severity === "error")) return null;
  const line = counterpointLine(filled).filter((p): p is Pitch => p !== null);
  return {
    line,
    score: filled,
    ...(score.context?.species === 5 ? { bars: lineBars(filled) } : {}),
    preference: 0,
    remarks: findings.filter((f) => f.severity !== "info").length,
  };
}
