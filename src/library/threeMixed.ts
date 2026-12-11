/**
 * Fux's mixed values in three voices (rulebook-three-voice-mixed.md §8, Gradus Part II ch.3,
 * Mann p.93, Fig.134): a modal cantus in one voice, quarters in another added voice, half notes
 * in the third. "Take the cantus firmi of all six modes again ... and work them out in such a way
 * that in one part quarters are set, in another half notes, and in the third, whole notes."
 * Judged by Fux's rules (fux-literal) or the strict ones; Fig.134 is the model solution of its
 * exercise, and Punctus keeps one clean answer for every exercise it offers.
 */
import type { Voice3 } from "../counterpoint/three/params";
import { movingEvents, movingTemplate } from "../model/threeSpecies";
import { PART_LABEL, PARTS } from "../model/threeLoader";
import type { Score, Voice } from "../model/types";
import { withSpeciesAnswer } from "../counterpoint/three/solveSpecies";
import type { CantusEntry } from "./cantus";
import type { HistoricalModel } from "./models";
import { CANTUS_AT, threeParts, threeVoiceExercise } from "./three";
import { THREE_MIXED_ANSWERS } from "./threeMixedAnswers";

/** Fux's Fig.134 (Gotham's CC0 encoding, checked note by note against Mann p.93: exact). */
export const THREE_MIXED_MODELS: readonly HistoricalModel[] = [
  {
    id: "X-FUX3-FIG134",
    cantusId: "fux-d",
    species: 3,
    position: "above",
    figure: "Fig.134",
    page: 93,
    final: "D",
    cf: "D3 F3 E3 D3 G3 F3 A3 G3 F3 E3 D3",
    cpt: "",
    note: 'Fux: "I can hardly describe how great the beauty and grace are that are given the composition by this threefold variety of note values."',
    three: {
      cf: "lower",
      upper:
        "D4/4 E4/4 F4/4 G4/4 | A4/4 G4/4 F4/4 A4/4 | G4/4 F4/4 E4/4 G4/4 | F4/4 A4/4 F4/4 E4/4 | D4/4 Bb3/4 D4/4 E4/4 | F4/4 A4/4 G4/4 F4/4 | E4/4 C4/4 E4/4 F4/4 | G4/4 F4/4 D4/4 E4/4 | F4/4 E4/4 C4/4 D4/4 | E4/4 D4/4 B3/4 C#4/4 | D4/1",
      middle:
        "A3/2 D4/2 | C4/2 A3/2 | B3/2 C#4/2 | D4/2 A3/2 | Bb3/2 G3/2 | A3/2 B3/2 | C4/2 A3/2 | E4/2 B3/2 | D4/2 A3/2 | G3/1 | A3/1",
      lower: "D3 F3 E3 D3 G3 F3 A3 G3 F3 E3 D3",
    },
  },
];

/** The exercise's id: the cantus, its part and the part in quarters. */
export const threeMixedId = (cantusId: string, part: Voice3, quarters: Voice3) =>
  `${cantusId}-3v-${part}-mixed-q${quarters}`;

/** The other added voice, in half notes. */
export const halvesPart = (part: Voice3, quarters: Voice3) =>
  PARTS.find((v) => v !== part && v !== quarters) as Voice3;

/** Fig.134 for this exercise, if it is Fux's. */
export function threeMixedModelFor(
  cantusId: string,
  part: Voice3,
  quarters: Voice3,
): HistoricalModel | null {
  return (
    THREE_MIXED_MODELS.find(
      (m) => m.cantusId === cantusId && m.three?.cf === part && /\/4\b/.test(m.three[quarters]),
    ) ?? null
  );
}

/** A three-voice exercise with the cantus in `part`, quarters in `quarters`, half notes in the
 * third voice. */
export function threeMixedExercise(
  e: CantusEntry,
  part: Voice3,
  quarters: Voice3,
  profileId: string,
): Score {
  const base = threeVoiceExercise(e, part, profileId);
  const n = base.voices[0]?.events.length ?? 0;
  const h = halvesPart(part, quarters);
  const qEvents = movingEvents(movingTemplate(3, n)) ?? [];
  const hEvents = movingEvents(movingTemplate(2, n)) ?? [];
  const id = threeMixedId(e.id, part, quarters);
  return {
    ...base,
    id,
    title: `Three voices, quarters in the ${PART_LABEL[quarters].toLowerCase()} and half notes in the ${PART_LABEL[h].toLowerCase()}, ${CANTUS_AT[part].toLowerCase()}, ${e.name}`,
    voices: base.voices.map((v): Voice =>
      v.id === quarters ? { ...v, events: qEvents } : v.id === h ? { ...v, events: hEvents } : v,
    ),
    context: {
      ...(base.context as NonNullable<Score["context"]>),
      exerciseId: id,
      species: 3,
      movingVoiceId: quarters,
      halvesVoiceId: h,
      instructions: {
        text: `Write four quarters against each whole note in the ${PART_LABEL[quarters].toLowerCase()} and two half notes in the ${PART_LABEL[h].toLowerCase()} (each may begin after a rest; the half notes may hold a whole note, or tie, into the next-to-last bar). Where the two moving voices strike together they agree; a quarter against a held half note passes by step, as against the cantus. Begin and end on the final in the lowest voice. Press V to move to the other voice.`,
      },
    },
  };
}

/** The parts that may take the quarters for a cantus in `part`: where Punctus keeps an answer. */
export function threeMixedOffered(
  e: CantusEntry,
  part: Voice3,
  profileId: string | undefined,
): Voice3[] {
  if (!threeParts(e, profileId).includes(part) || e.style !== "modal") return [];
  return PARTS.filter(
    (q) =>
      q !== part &&
      (THREE_MIXED_ANSWERS[threeMixedId(e.id, part, q)] || threeMixedModelFor(e.id, part, q)),
  );
}

/** The answer Punctus keeps for an exercise, written into it. */
export function threeMixedAnswer(score: Score): Score | null {
  const kept = THREE_MIXED_ANSWERS[score.context?.exerciseId ?? ""];
  return kept ? withSpeciesAnswer(score, { voices: kept, remarks: 0, motion: 0 }) : null;
}
