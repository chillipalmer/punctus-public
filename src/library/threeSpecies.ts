/**
 * Three-voice exercises with one voice moving in the second to fifth species
 * (rulebook-three-voice-species.md §8): a modal cantus in one voice, one added voice in whole
 * notes and the other in the species. Fux, Gradus Part II chs.2-5 (Mann pp.86-106): the student
 * writes both added voices, as Fux's pupil does. Judged by Fux's rules (fux-literal) or the
 * strict ones; Fux's own settings (Figs.121-159) are the model solutions where he wrote one, and
 * Punctus keeps one clean answer for every exercise it offers.
 */
import type { Voice3 } from "../counterpoint/three/params";
import type { MovingSpecies } from "../counterpoint/three/species";
import { withSpeciesAnswer } from "../counterpoint/three/solveSpecies";
import { movingEvents, movingTemplate } from "../model/threeSpecies";
import { PART_LABEL, PARTS } from "../model/threeLoader";
import type { Score, Voice } from "../model/types";
import type { CantusEntry } from "./cantus";
import { CANTUS_AT, threeParts, threeVoiceExercise } from "./three";
import { THREE_SPECIES_ANSWERS } from "./threeSpeciesAnswers";
import { THREE_SPECIES_MODELS } from "./threeSpeciesModels";
import type { HistoricalModel } from "./models";

/** Fux's setting for this exercise, if he wrote one (Figs.121-159). */
export function threeSpeciesModelFor(
  cantusId: string,
  part: Voice3,
  species: MovingSpecies,
  moving: Voice3,
): HistoricalModel | null {
  return (
    THREE_SPECIES_MODELS.find(
      (m) =>
        m.cantusId === cantusId &&
        m.species === species &&
        m.three?.cf === part &&
        m.three[moving].includes("/"),
    ) ?? null
  );
}

export const MOVING_SPECIES: readonly MovingSpecies[] = [2, 3, 4, 5];

/** "second species", for titles and instructions. */
export const SPECIES_NAME: Record<MovingSpecies, string> = {
  2: "second species",
  3: "third species",
  4: "fourth species",
  5: "fifth species",
};

/** The exercise's id: the cantus, its part, the species and the moving part. */
export const threeSpeciesId = (
  cantusId: string,
  part: Voice3,
  species: MovingSpecies,
  moving: Voice3,
) => `${cantusId}-3v-${part}-s${species}-${moving}`;

const HOW: Record<MovingSpecies, string> = {
  2: "two half notes against each whole note (you may begin after a half rest, and tie into the next-to-last bar to avoid a bad unison or an empty octave)",
  3: "four quarters against each whole note (you may begin after a quarter rest)",
  4: "a syncopated line: each second half tied over into the next bar, a dissonance on the downbeat resolving down by step",
  5: "a florid line mixing the values of the earlier species (press 2, 4, 8, . or 1 to change a value, T to tie)",
};

/** A three-voice exercise with the cantus in `part` and `moving` in the given species. */
export function threeSpeciesExercise(
  e: CantusEntry,
  part: Voice3,
  species: MovingSpecies,
  moving: Voice3,
  profileId: string,
): Score {
  const base = threeVoiceExercise(e, part, profileId);
  const n = base.voices[0]?.events.length ?? 0;
  const events = movingEvents(movingTemplate(species, n)) ?? [];
  const id = threeSpeciesId(e.id, part, species, moving);
  const whole = PARTS.find((v) => v !== part && v !== moving) as Voice3;
  return {
    ...base,
    id,
    title: `Three voices, ${SPECIES_NAME[species]} in the ${PART_LABEL[moving].toLowerCase()}, ${CANTUS_AT[part].toLowerCase()}, ${e.name}`,
    voices: base.voices.map((v): Voice => (v.id === moving ? { ...v, events } : v)),
    context: {
      ...(base.context as NonNullable<Score["context"]>),
      exerciseId: id,
      species,
      movingVoiceId: moving,
      instructions: {
        text: `Write the ${PART_LABEL[whole].toLowerCase()} in whole notes, and in the ${PART_LABEL[moving].toLowerCase()} ${HOW[species]}. Keep full triads on the notes that carry each bar's harmony, begin and end on the final in the lowest voice, and let two of the voices close by step onto the final. Press V to move to the other voice.`,
      },
    },
  };
}

/** The moving parts and species offered for a cantus in `part`: where Punctus keeps an answer. */
export function threeSpeciesOffered(
  e: CantusEntry,
  part: Voice3,
  profileId: string | undefined,
): { species: MovingSpecies; moving: Voice3 }[] {
  if (!threeParts(e, profileId).includes(part) || e.style !== "modal") return [];
  const out: { species: MovingSpecies; moving: Voice3 }[] = [];
  for (const species of MOVING_SPECIES)
    for (const moving of PARTS)
      if (
        moving !== part &&
        (THREE_SPECIES_ANSWERS[threeSpeciesId(e.id, part, species, moving)] ||
          threeSpeciesModelFor(e.id, part, species, moving))
      )
        out.push({ species, moving });
  return out;
}

/** The answer Punctus keeps for an exercise, written into it. */
export function threeSpeciesAnswer(score: Score): Score | null {
  const kept = THREE_SPECIES_ANSWERS[score.context?.exerciseId ?? ""];
  return kept ? withSpeciesAnswer(score, { voices: kept, remarks: 0, motion: 0 }) : null;
}
