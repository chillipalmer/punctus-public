/**
 * Four voices, the species combined (rulebook-four-voice-combined.md §8, Fux Fig.204, Mann
 * p.137): one of Fux's cantus in any part, and in the other three half notes, quarters and
 * ligatures, one voice each, in any order (Q167). Judged by Fux's rules (fux-literal) or the
 * strict ones. Fig.204 is the model beside its own arrangement, and Punctus keeps one clean
 * answer for every arrangement it offers.
 */
import { midi, parsePitch, pitchName, type Pitch } from "../music/pitch";
import type { Voice4 } from "../counterpoint/four/params";
import { withFourAnswer } from "../counterpoint/four/solve";
import { movingEvents } from "../model/threeSpecies";
import { PARTS4 } from "../model/fourLoader";
import type { Score, Voice } from "../model/types";
import type { CantusEntry } from "./cantus";
import { CANTUS_AT4, fourJudged, fourVoiceExercise } from "./four";
import { FOUR_COMBINED_ANSWERS } from "./fourCombinedAnswers";
import { FOUR_MODELS } from "./fourModels";
import type { HistoricalModel } from "./models";

/** The arrangement of a combined exercise: the cantus part and the half-note and quarter parts
 * (the ligatures take the remaining one). */
export interface Combined4 {
  part: Voice4;
  halves: Voice4;
  quarters: Voice4;
}

/** The part left for the ligatures. */
export const ligaturesOf = (c: Combined4): Voice4 =>
  PARTS4.find((v) => v !== c.part && v !== c.halves && v !== c.quarters) as Voice4;

export const fourCombinedId = (cantusId: string, c: Combined4) =>
  `${cantusId}-4v-${c.part}-combined-${c.halves}-${c.quarters}`;

/** Every arrangement with the cantus in `part`. */
export function combinedArrangements(part: Voice4): Combined4[] {
  const others = PARTS4.filter((v) => v !== part);
  return others.flatMap((halves) =>
    others.filter((q) => q !== halves).map((quarters) => ({ part, halves, quarters })),
  );
}

/** Fux's setting for this arrangement, if he wrote it (Fig.204). */
export function fourCombinedModelFor(cantusId: string, c: Combined4): HistoricalModel | null {
  return (
    FOUR_MODELS.find(
      (m) =>
        m.cantusId === cantusId &&
        m.four?.cf === c.part &&
        m.four.halves === c.halves &&
        m.four.quarters === c.quarters,
    ) ?? null
  );
}

/** A combined exercise on a cantus. */
export function fourCombinedExercise(e: CantusEntry, c: Combined4, profileId: string): Score {
  const lig = ligaturesOf(c);
  const base = fourVoiceExercise(e, c.part, profileId, 4, lig);
  const n = base.voices.find((v) => v.id === c.part)?.events.length ?? 0;
  const values = (dur: "2" | "4") =>
    Array.from({ length: n }, (_, i) =>
      i === n - 1 ? "_/1" : dur === "2" ? "_/2 _/2" : "_/4 _/4 _/4 _/4",
    ).join(" | ");
  // where Fux set this cantus in this place, it sits in his octave (Fig.204)
  const fux = fourCombinedModelFor(e.id, c)?.cf.split(" ").map(parsePitch);
  const cantus = base.voices.find((v) => v.id === c.part);
  const fuxCf =
    fux &&
    cantus &&
    fux.length === cantus.events.length &&
    cantus.events.every((x, i) => x.kind === "note" && x.pitch.step === fux[i]?.step)
      ? fux
      : null;
  const id = fourCombinedId(e.id, c);
  const voices = base.voices.map((v): Voice => {
    if (v.id === c.halves || v.id === c.quarters) {
      const evs = movingEvents(values(v.id === c.halves ? "2" : "4")) ?? [];
      return { ...v, events: evs.map((x) => ({ ...x, id: `${v.id[0]}${x.id}` })) };
    }
    if (v.id === c.part && fuxCf)
      return {
        ...v,
        range: {
          low: fuxCf.reduce((a, b) => (midi(b) < midi(a) ? b : a)),
          high: fuxCf.reduce((a, b) => (midi(b) > midi(a) ? b : a)),
        },
        events: v.events.map((x, i) =>
          x.kind === "note" ? { ...x, pitch: fuxCf[i] as Pitch } : x,
        ),
      };
    return v;
  });
  const text = `Write half notes in the ${c.halves}, quarters in the ${c.quarters} and ligatures in the ${lig}, all at once over the cantus (Fux's species combined). Each voice keeps the rules of its own species against the cantus; where two moving voices strike together they agree, a quarter or half note clashes with a held note only as a passing note, and a tied note dissonant against any voice falls a step. The voices may begin after a rest (R) and tie (T). Begin and end on the final in the bass. Press V to move to the next voice.`;
  return {
    ...base,
    id,
    title: `Four voices, the species combined, ${CANTUS_AT4[c.part].toLowerCase()}, ${e.name}`,
    voices,
    context: {
      ...(base.context as NonNullable<Score["context"]>),
      exerciseId: id,
      species: 4,
      movingVoiceId: lig,
      halvesVoiceId: c.halves,
      quartersVoiceId: c.quarters,
      instructions: { text },
    },
  };
}

/** The arrangements offered for a cantus: where Punctus keeps an answer or Fux wrote one. */
export function fourCombinedOffered(e: CantusEntry, profileId: string | undefined): Combined4[] {
  if (!fourJudged(e, profileId)) return [];
  return PARTS4.flatMap((part) =>
    combinedArrangements(part).filter(
      (c) =>
        Object.hasOwn(FOUR_COMBINED_ANSWERS, fourCombinedId(e.id, c)) ||
        fourCombinedModelFor(e.id, c),
    ),
  );
}

/** Does Punctus keep its own answer for this exercise (else Fux's setting stands in)? */
export const fourCombinedKept = (score: Score): boolean =>
  Object.hasOwn(FOUR_COMBINED_ANSWERS, score.context?.exerciseId ?? "");

/** The answer Punctus keeps for an exercise, or Fux's own setting, written into it. */
export function fourCombinedAnswer(score: Score): Score | null {
  const id = score.context?.exerciseId ?? "";
  const kept = FOUR_COMBINED_ANSWERS[id];
  if (kept) return withFourAnswer(score, { voices: kept, remarks: 0, motion: 0 });
  const m = /^(.+)-4v-(\w+)-combined-(\w+)-(\w+)$/.exec(id);
  if (!m) return null;
  const c = { part: m[2], halves: m[3], quarters: m[4] } as Combined4;
  const model = fourCombinedModelFor(m[1] as string, c);
  const cf = score.voices.find((v) => v.id === score.context?.cantusVoiceId);
  const line = cf?.events.map((e) => (e.kind === "note" ? pitchName(e.pitch) : "")).join(" ");
  if (!model?.four || line !== model.cf) return null;
  const { soprano, alto, tenor, bass } = model.four;
  const voices = Object.fromEntries(
    Object.entries({ soprano, alto, tenor, bass }).filter(([v]) => v !== c.part),
  ) as Partial<Record<Voice4, string>>;
  return withFourAnswer(score, { voices, remarks: 0, motion: 0 });
}
