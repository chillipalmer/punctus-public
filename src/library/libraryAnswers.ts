/**
 * A clean answer (no error, no warning) for every library exercise under every profile that
 * offers it, or where none has been found the error-free one with the fewest warnings (fixtures/library-answers.json, built by libraryAnswers.build.test.ts). "Show
 * solutions" lists it first, so a student who asks is never told there is none. The answers are
 * Punctus's own [P], found by the solver; each is re-checked against the rules in force before it
 * is shown (counterpoint/storedAnswer.ts), so a later rule change can only hide one, never show
 * one that breaks a rule.
 */
import { fifthRhythm, withRhythm } from "../counterpoint/fifth/rhythms";
import { counterpointIndex, seeded, withLine } from "../counterpoint/solver";
import type { Score, Voice } from "../model/types";
import { parsePitch } from "../music/pitch";

/** The profiles a library exercise is offered under (the tonal stage keeps its own answers). */
export const ANSWER_PROFILES = [
  "strict-fux-2v",
  "fux-literal",
  "renaissance-vocal",
  "gran-lectures",
  "salzer-schachter",
  "prout",
] as const;

export type Kind = 1 | 2 | "3:1" | 3 | 4 | 5;
export const KINDS: readonly Kind[] = [1, 2, "3:1", 3, 4, 5];

export interface Entry {
  line: string;
  /** Fifth species: the seed of the rhythm (fifthRhythm), as other solutions builds it. */
  seed?: number;
  /**
   * The warnings it still raises, where long searches found no answer without one (listed for
   * the project owner to judge: the rules may be stricter than the sources there). Absent: 0.
   */
  warnings?: number;
}

/**
 * The answers, loaded on first use: the file is large (about 230 kB) and only "Show solutions"
 * needs it, so it is a separate chunk of the app rather than part of the first load.
 */
let ANSWERS: Record<string, Entry> | null = null;
let loading: Promise<void> | null = null;
export function loadLibraryAnswers(): Promise<void> {
  loading ??= import("../../fixtures/library-answers.json").then((m) => {
    ANSWERS = (m.default as { answers: Record<string, Entry> }).answers;
  });
  return loading;
}

/** The entry kept for a library exercise under the score's profile. */
export const libraryEntry = (score: Score): Entry | undefined =>
  ANSWERS?.[`${score.profile.id} ${score.id}`];

/**
 * The kept answer for a library exercise under the score's profile, as its counterpoint voice
 * (null until loadLibraryAnswers has finished).
 */
export function libraryAnswer(score: Score): Voice | null {
  const entry = libraryEntry(score);
  if (!entry) return null;
  const ci = counterpointIndex(score);
  if (ci < 0) return null;
  let blank = score;
  if (score.context?.species === 5) {
    if (entry.seed === undefined) return null;
    const bars = score.voices[1 - ci]?.events.length ?? 0;
    blank = withRhythm(score, ci, fifthRhythm(bars, seeded(entry.seed * 7919)));
  }
  const line = entry.line.split(" ").map(parsePitch);
  const filled = withLine(blank, line);
  return filled.voices[ci] ?? null;
}
