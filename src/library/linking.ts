/**
 * Exercises that link the species (docs/linking-species.md). Elaborate: a first-species frame
 * kept while the student writes second, third, fourth or fifth species on the same cantus.
 * Reduce: a florid passage by Fux whose note-against-note frame the student finds. The checks
 * are in counterpoint/link.ts; this file builds the exercises.
 */
import { frameText, type FrameConstraint, type PassageConstraint } from "../counterpoint/link";
import { parsePitch, type Pitch } from "../music/pitch";
import type { MusicEvent, Score } from "../model/types";
import { LIBRARY } from "./cantus";
import {
  counterpointExercise,
  fifthSpeciesExercise,
  fourthSpeciesExercise,
  secondSpeciesExercise,
  thirdSpeciesExercise,
  type Position,
  type Starter,
} from "./exercises";
import { MODELS, modelCitation, type HistoricalModel } from "./models";

export type FloridSpecies = 2 | 3 | 4 | 5;
/** Where an elaborate exercise's frame comes from. */
export type FrameOrigin = "fux" | "own" | "punctus";

export interface Frame {
  origin: FrameOrigin;
  pitches: Pitch[];
  /** Shown with the exercise: "Fux, Fig.5 (Mann p.29)". */
  label: string;
}

const ORDINAL: Record<FloridSpecies, string> = {
  2: "second",
  3: "third",
  4: "fourth",
  5: "fifth",
};

/** Fux's own first-species counterpoint on this cantus and side, as a frame, if he wrote one. */
export function fuxFrame(cantusId: string, position: Position): Frame | null {
  const m = MODELS.find(
    (x) => x.cantusId === cantusId && x.species === 1 && x.position === position,
  );
  return m
    ? {
        origin: "fux",
        pitches: m.cpt.split(" ").map(parsePitch),
        label: `Fux's ${m.figure} (Mann 1965, p.${m.page})`,
      }
    : null;
}

const INSTRUCTIONS: Record<FloridSpecies, (position: Position) => string> = {
  2: (p) =>
    `Elaborate the frame into second species ${p} the cantus. Its notes are already on the downbeats from bar 2 on, except in the second-last bar, where the cadence puts the frame note on the second half; in bar 1 it may come after the half rest. Fill each second half with a passing note, a consonant skip or a consonant neighbour, so that the line moves on to the next frame note.`,
  3: (p) =>
    `Elaborate the frame into third species ${p} the cantus. Its notes are already on the downbeats from bar 2 on, except in the second-last bar, where the cadence puts the frame note on the last quarter; in bar 1 it may come after the quarter rest. Fill the other three quarters of each bar with passing notes, neighbours and consonant skips that lead to the next frame note.`,
  4: (p) =>
    `Delay the frame by half a bar to make fourth species ${p} the cantus: enter each frame note on the second half of its bar (in bar 1 after the half rest), and it is tied over into the next downbeat, where it becomes a suspension or a consonant syncopation. Where a suspension cannot resolve, break the tie (T) and strike a consonance on the downbeat; the second halves stay the frame.`,
  5: (p) =>
    `Write a florid line ${p} the cantus that keeps the frame: in each bar, the frame note is struck as a consonance on the downbeat or the half-bar, or is the note a suspension resolves to. Everything else is yours: mix the values of the earlier species.`,
};

/**
 * An elaborate exercise: the species' usual exercise on this cantus, with the frame as a lesson
 * constraint. In second and third species the frame notes are entered, and locked, on the
 * downbeats from bar 2 to the end; bar 1 is left to the student because the line may start with
 * a rest.
 */
export function elaborateExercise(
  s: Starter,
  position: Position,
  species: FloridSpecies,
  frame: Frame,
): Score {
  const base =
    species === 2
      ? secondSpeciesExercise(s, position)
      : species === 3
        ? thirdSpeciesExercise(s, position)
        : species === 4
          ? fourthSpeciesExercise(s, position)
          : fifthSpeciesExercise(s, position);
  const constraint: FrameConstraint = {
    id: "link.frame",
    params: { frame: frameText(frame.pitches), origin: frame.label },
  };
  const voices =
    species === 2 || species === 3
      ? base.voices.map((v) =>
          v.role === "counterpoint" ? { ...v, events: lockDownbeats(v.events, frame.pitches) } : v,
        )
      : base.voices;
  const context = base.context as NonNullable<Score["context"]>;
  return {
    ...base,
    id: `${s.id}-${position}-e${species}-${frame.origin}`,
    title: `Elaborate into ${ORDINAL[species]} species ${position}, ${s.name}`,
    voices,
    context: {
      ...context,
      type: "elaborate",
      instructions: { text: INSTRUCTIONS[species](position), lessonConstraints: [constraint] },
    },
  };
}

/**
 * The frame's notes as locked notes on the downbeats of bars 2 to n, except the penultimate bar,
 * where the species' cadence puts the frame's note last (link.ts, the cadence clause).
 */
function lockDownbeats(events: readonly MusicEvent[], frame: readonly Pitch[]): MusicEvent[] {
  return events.map((e) => {
    const bar = e.onset.n / e.onset.d;
    const p = frame[bar];
    if (!Number.isInteger(bar) || bar === 0 || bar === frame.length - 2 || !p) return e;
    return {
      id: e.id,
      onset: e.onset,
      duration: e.duration,
      locked: true,
      kind: "note",
      pitch: p,
      tieToNext: false,
    };
  });
}

/** Fux's florid figures (second to fifth species) that a reduce exercise can use. */
export const REDUCIBLE: readonly HistoricalModel[] = MODELS.filter(
  (m) => m.species > 1 && LIBRARY.some((c) => c.id === m.cantusId),
);

/** "Fig.33: second species above, D mode". */
export function reducibleName(m: HistoricalModel): string {
  const c = LIBRARY.find((x) => x.id === m.cantusId);
  const mode = c ? `${c.final} mode` : m.final;
  return `${m.figure}: ${ORDINAL[m.species as FloridSpecies]} species ${m.position}, ${mode}`;
}

/**
 * A reduce exercise: a first-species exercise on the figure's cantus, whose answer is the
 * figure's frame, one whole note per bar from the notes Fux's counterpoint sounds in that bar.
 */
export function reduceExercise(m: HistoricalModel): Score {
  const c = LIBRARY.find((x) => x.id === m.cantusId);
  if (!c) throw new RangeError(`${m.id}: no library cantus ${m.cantusId}`);
  const base = counterpointExercise(c, m.position);
  const constraint: PassageConstraint = {
    id: "link.passage",
    params: {
      species: m.species as FloridSpecies,
      cpt: m.cpt,
      origin: `Fux, ${m.figure} (${ORDINAL[m.species as FloridSpecies]} species)`,
    },
  };
  const context = base.context as NonNullable<Score["context"]>;
  return {
    ...base,
    id: `reduce-${m.id}`,
    title: `Reduce Fux's ${m.figure} to its frame`,
    context: {
      ...context,
      type: "reduce",
      instructions: {
        text: `Find the note-against-note frame of Fux's ${m.figure}, shown above the exercise: one whole note in each bar, chosen from the notes his counterpoint sounds in that bar. Leave out the passing notes, neighbours and suspensions; keep the consonance each bar is built on.`,
        lessonConstraints: [constraint],
      },
      provenance: { origin: "curated", sourceCitation: modelCitation(m) },
    },
  };
}
