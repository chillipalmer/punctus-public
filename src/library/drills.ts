/**
 * The other MVP exercise types (mvp-plan M7): compose a cantus, and spot the error.
 *
 * A spot-the-error drill starts from a verified clean answer, changes one note, and is kept only
 * if exactly one intended error appears (nothing else above a note) and a one-note repair exists
 * (exercise-generation.md §4.1, "Error-detection drills"; Brief §17).
 */
import { analyse } from "../counterpoint/analysis";
import { corrections } from "../counterpoint/corrections";
import {
  candidatePitches,
  counterpointIndex,
  seeded,
  solve,
  withLine,
} from "../counterpoint/solver";
import type { Finding } from "../counterpoint/types";
import { cantusFixtureToScore, REGISTER_RANGES } from "../model/fixtureLoader";
import type { Score, Voice } from "../model/types";
import { pitchName, type Pitch, type Step } from "../music/pitch";
import { counterpointExercise, type Position, type Starter } from "./exercises";
import { GENERATOR_VERSION } from "./generator";

/** Errors worth drilling: the classic first-species mistakes, each with a clear explanation. */
export const DRILL_RULES: readonly string[] = [
  "CP1.PERFECT.SIMILAR",
  "CP1.VERT.DISSONANCE",
  "CP1.VERT.UNISON_INTERIOR",
  "CP1.PERFECT.LEAP_INTO_OCTAVE",
  "MEL.INTERVAL.FORBIDDEN",
  "MEL.REPEAT.TRIPLE",
  "CP1.CROSS_RELATION.CHROMATIC",
];

/** A blank compose-a-cantus exercise in a comfortable register for the final. */
export function cantusExercise(final: Step, length: number): Score {
  const base = cantusFixtureToScore({
    id: `cantus-${final}-${length}`,
    description: `Compose a cantus firmus in ${final}`,
    final,
    cf: Array.from({ length }, () => "_").join(" "),
  });
  const register = final === "C" || final === "D" || final === "E" ? "alto" : "tenor";
  const r = REGISTER_RANGES[register];
  const ctx = base.context;
  if (!ctx) return base;
  return {
    ...base,
    title: `Compose a cantus firmus in the ${final} mode`,
    voices: base.voices.map((v): Voice => ({
      ...v,
      register,
      clef: r.clef,
      range: { low: r.low, high: r.high },
    })),
    context: {
      ...ctx,
      instructions: {
        text: `Write a cantus firmus of ${length} notes in the ${final} mode. Begin and end on ${final}, end by step down from the note above it, move mostly by step, and give the line a single high point.`,
      },
      provenance: { origin: "curated" },
    },
  };
}

export interface Drill {
  score: Score;
  /** The one error the drill contains. */
  answer: Finding;
}

/**
 * A spot-the-error drill on a cantus, or null if no suitable mutation is found. The seed chooses
 * the clean answer and the note to change.
 */
export function errorDrill(cantus: Starter, position: Position, seed: number): Drill | null {
  const base = counterpointExercise(cantus, position);
  const rand = seeded(seed);
  const pool = solve({
    score: base,
    avoid: ["error", "warning", "suggestion"],
    seed,
    limit: 1,
    maxNodes: 20_000,
  });
  if (pool.outcome !== "solved") return null;
  const good = pool.solutions[0] as Pitch[];
  const ci = counterpointIndex(base);
  const voice = base.voices[ci] as Voice;
  const cands = candidatePitches(voice.range);
  // every one-note change, in seeded order; interior bars first, where the classic errors live
  const moves: [number, Pitch][] = [];
  for (let bar = 1; bar < good.length - 1; bar++)
    for (const p of cands) if (pitchName(p) !== pitchName(good[bar] as Pitch)) moves.push([bar, p]);
  for (let j = moves.length - 1; j > 0; j--) {
    const r = Math.floor(rand() * (j + 1));
    [moves[j], moves[r]] = [moves[r] as [number, Pitch], moves[j] as [number, Pitch]];
  }
  for (const [bar, p] of moves.slice(0, 400)) {
    const line = good.slice();
    line[bar] = p;
    const s = withLine(base, line);
    const found = analyse(s).findings.filter((f) => f.severity !== "info");
    if (found.length !== 1) continue;
    const answer = found[0] as Finding;
    if (answer.severity !== "error" || !DRILL_RULES.includes(answer.ruleId)) continue;
    if (corrections(s, answer, { maxNotes: 1, max: 1 }).length === 0) continue;
    const ctx = s.context;
    if (!ctx) return null;
    return {
      answer,
      score: {
        ...s,
        id: `drill-${cantus.id}-${position}-${seed}`,
        title: `Spot the error: ${cantus.name}, counterpoint ${position}`,
        context: {
          ...ctx,
          type: "error-detection",
          practiceMode: "traditional",
          instructions: {
            text: "This counterpoint breaks one rule. Find the bar where it goes wrong, then fix it.",
          },
          provenance: {
            origin: "generated",
            generator: {
              id: "punctus-error-drill",
              version: GENERATOR_VERSION,
              seed: String(seed),
              config: { cantus: cantus.id, position },
            },
            ...(cantus.source ? { sourceCitation: cantus.source } : {}),
          },
        },
      },
    };
  }
  return null;
}
