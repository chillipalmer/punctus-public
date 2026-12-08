/**
 * Opening an elaborate exercise (docs/linking-species.md §3): the exercise is shown only once
 * the solver has found a way to keep every frame note without an error. Shared by the exercise
 * picker and the step-by-step chain through the species.
 */
import { withoutOpeningRest } from "../counterpoint/linkSolve";
import type { Position, Starter } from "../library/exercises";
import {
  elaborateExercise,
  type FloridSpecies,
  type Frame,
  type FrameOrigin,
} from "../library/linking";
import type { ProfileRef } from "../model/types";
import { run } from "../solver/client";
import type { Loaded } from "./ExercisePicker";

export const ORDINAL_NAME: Record<number, string> = {
  1: "first",
  2: "second",
  3: "third",
  4: "fourth",
  5: "fifth",
};

/** An elaborate exercise's picker settings, kept in the work record's source. */
export function elaborateSource(cantusId: string, position: Position, origin: FrameOrigin) {
  return `${cantusId}|${position}|${origin}`;
}

export function parseElaborate(src: string): {
  cantusId: string;
  position: Position;
  origin: FrameOrigin;
} {
  const [cantusId = "", position = "above", origin = "fux"] = src.split("|");
  return {
    cantusId,
    position: position === "below" ? "below" : "above",
    origin: origin === "own" || origin === "punctus" ? origin : "fux",
  };
}

/**
 * The elaborate exercise, checked by the solver first: the exercise to load, or why it is not
 * offered. Throws `Cancelled` if a newer solver job replaces this one.
 */
export async function prepareElaborate(
  cantus: Starter,
  position: Position,
  species: FloridSpecies,
  frame: Frame,
  profile?: ProfileRef,
): Promise<{ loaded: Loaded } | { message: string }> {
  const built = elaborateExercise(cantus, position, species, frame);
  const score = profile ? { ...built, profile } : built;
  const r = await run({ kind: "elaborate", score });
  if (r.outcome !== "solved")
    return {
      message:
        r.outcome === "unsolvable"
          ? `This frame cannot be elaborated into ${ORDINAL_NAME[species]} species without breaking a rule somewhere: some pair of its notes has no way between them. Try another species, side or frame.`
          : `No way to elaborate this frame into ${ORDINAL_NAME[species]} species was found within the search limit, so it is not offered. Try another species, side or frame.`,
    };
  return {
    loaded: {
      score: r.noRest ? withoutOpeningRest(score) : score,
      kind: "elaborate",
      source: elaborateSource(cantus.id, position, frame.origin),
      ...(r.noRest
        ? {
            note: "With the opening rest this frame cannot be elaborated without breaking a rule (in Fux’s frames, the first note would be repeated into bar 2), so this exercise begins on the downbeat.",
          }
        : {}),
    },
  };
}
