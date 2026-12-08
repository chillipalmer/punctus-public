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

/** Where a reduce exercise's passage comes from. */
export type PassageOrigin = "fux" | "punctus" | "own";

/**
 * A reduce exercise: a first-species exercise on the cantus, whose answer is the passage's frame,
 * one whole note per bar from the notes the passage's counterpoint sounds in that bar. The
 * passage is in the fixture notation of its species (link.ts `passageText`).
 */
export function reducePassageExercise(
  c: Starter,
  position: Position,
  passage: {
    id: string;
    species: FloridSpecies;
    cpt: string;
    /** How the passage is named: "Fux, Fig.33 (second species)". */
    origin: string;
    /** The exercise's title and the passage's name in the instructions. */
    title: string;
    name: string;
    citation?: string;
  },
): Score {
  const base = counterpointExercise(c, position);
  const constraint: PassageConstraint = {
    id: "link.passage",
    params: { species: passage.species, cpt: passage.cpt, origin: passage.origin },
  };
  const context = base.context as NonNullable<Score["context"]>;
  return {
    ...base,
    id: passage.id,
    title: passage.title,
    context: {
      ...context,
      type: "reduce",
      instructions: {
        text: `Find the note-against-note frame of ${passage.name}, shown above the exercise: one whole note in each bar, chosen from the notes its counterpoint sounds in that bar. Leave out the passing notes, neighbours and suspensions; keep the consonance each bar is built on.`,
        lessonConstraints: [constraint],
      },
      ...(passage.citation
        ? { provenance: { origin: "curated" as const, sourceCitation: passage.citation } }
        : {}),
    },
  };
}

/** A reduce exercise on one of Fux's florid figures. */
export function reduceExercise(m: HistoricalModel): Score {
  const c = LIBRARY.find((x) => x.id === m.cantusId);
  if (!c) throw new RangeError(`${m.id}: no library cantus ${m.cantusId}`);
  const species = m.species as FloridSpecies;
  return reducePassageExercise(c, m.position, {
    id: `reduce-${m.id}`,
    species,
    cpt: m.cpt,
    origin: `Fux, ${m.figure} (${ORDINAL[species]} species)`,
    title: `Reduce Fux's ${m.figure} to its frame`,
    name: `Fux's ${m.figure}`,
    citation: modelCitation(m),
  });
}

/**
 * A reduce exercise on a florid line that is not Fux's: one Punctus's solver wrote for this
 * cantus, or the student's own finished counterpoint in that species.
 */
export function reduceLineExercise(
  c: Starter,
  position: Position,
  species: FloridSpecies,
  cpt: string,
  origin: Exclude<PassageOrigin, "fux">,
): Score {
  const whose = origin === "own" ? "your own" : "Punctus's";
  return reducePassageExercise(c, position, {
    id: `reduce-${origin}-${c.id}-${position}-${species}`,
    species,
    cpt,
    origin:
      origin === "own"
        ? `your own ${ORDINAL[species]} species ${position} this cantus`
        : `a ${ORDINAL[species]}-species line Punctus wrote ${position} this cantus`,
    title: `Reduce ${whose} ${ORDINAL[species]} species ${position} ${c.name} to its frame`,
    name: origin === "own" ? "your own counterpoint" : "the line Punctus wrote",
  });
}

// ---------------------------------------------------------------------------------------------
// Step by step through the species (docs/linking-species.md §6): one frame, elaborated in turn
// into second, third, fourth and fifth species. Each step is an ordinary exercise; this names
// them, so the app can find which steps the student has finished.

export const CHAIN: readonly (1 | FloridSpecies)[] = [1, 2, 3, 4, 5];

/**
 * The exercise id of one step: the first-species exercise itself when the frame is the student's
 * own, else the elaborate exercise on that frame.
 */
export function chainStepId(
  cantusId: string,
  position: Position,
  origin: FrameOrigin,
  species: 1 | FloridSpecies,
): string | null {
  if (species === 1) {
    const c = LIBRARY.find((x) => x.id === cantusId);
    return origin === "own" && c ? counterpointExercise(c, position).id : null;
  }
  return `${cantusId}-${position}-e${species}-${origin}`;
}
