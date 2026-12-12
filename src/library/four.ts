/**
 * Four-voice exercises after Fux (rulebook-four-voice.md §8): one of Fux's modal cantus in the
 * soprano, alto, tenor or bass, and three voices to write; in species 2-5 one of them moves in
 * the species and the other two are in whole notes. Judged by Fux's rules (fux-literal) or the
 * strict ones; Fux's own settings (Gradus Part III, Figs.160-203) are the model solutions where
 * he wrote one, and Punctus keeps one clean answer for every exercise it offers.
 */
import { midi, parsePitch, pitchName, type Pitch } from "../music/pitch";
import { rat, ZERO } from "../music/rational";
import { PROFILES } from "../counterpoint/profiles";
import { judgesFour, type Voice4 } from "../counterpoint/four/params";
import type { MovingSpecies } from "../counterpoint/three/species";
import { withFourAnswer } from "../counterpoint/four/solve";
import { movingEvents, movingTemplate } from "../model/threeSpecies";
import { PART_LABEL4, PARTS4 } from "../model/fourLoader";
import { SCHEMA_VERSION, type MusicEvent, type Score, type Voice } from "../model/types";
import type { CantusEntry } from "./cantus";
import { FOUR_ANSWERS } from "./fourAnswers";
import { FOUR_MODELS } from "./fourModels";
import type { HistoricalModel } from "./models";

/** Where each written part may go (Fux's four-voice settings, SATB). */
export const PART_RANGES4: Readonly<Record<Voice4, { low: string; high: string }>> = {
  soprano: { low: "C4", high: "A5" },
  alto: { low: "F3", high: "D5" },
  tenor: { low: "C3", high: "G4" },
  bass: { low: "E2", high: "D4" },
};

const CLEF4 = { soprano: "treble", alto: "treble", tenor: "treble-8vb", bass: "bass" } as const;

/** "Cantus in the soprano", for the picker. */
export const CANTUS_AT4: Record<Voice4, string> = {
  soprano: "Cantus in the soprano",
  alto: "Cantus in the alto",
  tenor: "Cantus in the tenor",
  bass: "Cantus in the bass",
};

/** Fux's own cantus: the four-voice exercises use these (Part III). */
export const FOUR_CANTUS: readonly string[] = [
  "fux-d",
  "fux-e",
  "fux-f",
  "fux-g",
  "fux-a",
  "fux-c",
];

export const FOUR_SPECIES: readonly (1 | MovingSpecies)[] = [1, 2, 3, 4, 5];

export const SPECIES_NAME4: Record<1 | MovingSpecies, string> = {
  1: "note against note",
  2: "second species",
  3: "third species",
  4: "fourth species",
  5: "fifth species",
};

const HOW4: Record<MovingSpecies, string> = {
  2: "two half notes against each whole note (you may begin after a half rest)",
  3: "four quarters against each whole note (you may begin after a quarter rest)",
  4: "a syncopated line: each second half tied over into the next bar, a dissonance on the downbeat resolving down by step",
  5: "a florid line mixing the values of the earlier species (press 2, 4, 8, . or 1 to change a value, T to tie)",
};

const mid = (r: { low: string; high: string }) =>
  (midi(parsePitch(r.low)) + midi(parsePitch(r.high))) / 2;

/** The cantus moved by octaves to sit best in its part: every note inside, nearest the middle. */
export function placeCantus4(notes: readonly Pitch[], part: Voice4): Pitch[] {
  const r = PART_RANGES4[part];
  const lo = midi(parsePitch(r.low));
  const hi = midi(parsePitch(r.high));
  const mean = notes.reduce((s, x) => s + midi(x), 0) / notes.length;
  let best = 0;
  let bestKey: [number, number] = [-1, 0];
  for (let k = -2; k <= 2; k++) {
    const inside = notes.filter((x) => midi(x) + 12 * k >= lo && midi(x) + 12 * k <= hi).length;
    const key: [number, number] = [inside, -Math.abs(mean + 12 * k - mid(r))];
    if (key[0] > bestKey[0] || (key[0] === bestKey[0] && key[1] > bestKey[1])) {
      best = k;
      bestKey = key;
    }
  }
  return notes.map((x) => ({ ...x, octave: x.octave + best }));
}

/** The exercise's id: the cantus, four voices, its part, and the species and moving part. */
export const fourId = (
  cantusId: string,
  part: Voice4,
  species: 1 | MovingSpecies = 1,
  moving?: Voice4 | null,
) => `${cantusId}-4v-${part}${species > 1 && moving ? `-s${species}-${moving}` : ""}`;

/** A four-voice exercise on a cantus, with the cantus in `part` (and `moving` in the species). */
export function fourVoiceExercise(
  e: CantusEntry,
  part: Voice4,
  profileId: string,
  species: 1 | MovingSpecies = 1,
  moving: Voice4 | null = null,
): Score {
  const raw = e.cf.replaceAll("|", " ").split(/\s+/).filter(Boolean).map(parsePitch);
  const mv = species > 1 && moving && moving !== part ? moving : null;
  // where Fux set this cantus in this place, it sits in his octave (Figs.166, 175)
  const fux = fourModelFor(e.id, part, species, mv)?.cf.split(" ").map(parsePitch);
  const cf =
    fux && fux.length === raw.length && fux.every((x, i) => x.step === raw[i]?.step)
      ? fux
      : placeCantus4(raw, part);
  const n = cf.length;
  const voices = PARTS4.map((v): Voice => {
    const cantus = v === part;
    const r = PART_RANGES4[v];
    const range = cantus
      ? {
          low: cf.reduce((a, b) => (midi(b) < midi(a) ? b : a)),
          high: cf.reduce((a, b) => (midi(b) > midi(a) ? b : a)),
        }
      : { low: parsePitch(r.low), high: parsePitch(r.high) };
    const events: MusicEvent[] =
      v === mv
        ? (movingEvents(movingTemplate(species as MovingSpecies, n)) ?? []).map((x) => ({
            ...x,
            id: `${v[0]}${x.id}`,
          }))
        : cf.map((x, i): MusicEvent => {
            const base = { id: `${v[0]}${i + 1}`, onset: rat(i), duration: rat(1) };
            return cantus
              ? { ...base, locked: true, kind: "note", pitch: x, tieToNext: false }
              : { ...base, locked: false, kind: "slot" };
          });
    return {
      id: v,
      name: cantus ? "Cantus" : PART_LABEL4[v],
      role: cantus ? "cantus" : "counterpoint",
      register: v,
      range,
      clef: CLEF4[v],
      editable: !cantus,
      events,
    };
  });
  const id = fourId(e.id, part, species, mv);
  const others = PARTS4.filter((v) => v !== part && v !== mv).map((v) => v);
  const stamp = new Date(0).toISOString();
  const metre = { beats: 2, beatUnit: rat(1, 2) };
  const text = mv
    ? `Write the ${others.join(" and the ")} in whole notes, and in the ${mv} ${HOW4[species as MovingSpecies]}. Use full triads on the notes that carry each bar's harmony, the fourth voice doubling one of their notes; begin and end on the final in the bass, and let two voices close by step onto the final.${species === 4 || species === 5 ? " Where the harmony needs it, a whole note may be divided into two halves (2; 1 joins them again), as Fux allows here." : ""} Press V to move to the next voice.`
    : `Write the ${others.slice(0, -1).join(", the ")} and the ${others.at(-1) as string}, one whole note against each cantus note. Each chord is a triad with one note doubled (by preference the octave, else the third); begin and end on the final in the bass, and let two voices close by step onto the final. Press V to move to the next voice.`;
  return {
    schemaVersion: SCHEMA_VERSION,
    id,
    title: `Four voices, ${SPECIES_NAME4[mv ? species : 1]}${mv ? ` in the ${mv}` : ""}, ${CANTUS_AT4[part].toLowerCase()}, ${e.name}`,
    voices,
    frame: { kind: "mode", final: e.final, transposition: 0 },
    metre,
    tempi: [{ onset: ZERO, beatsPerMinute: 120, beatUnit: metre.beatUnit }],
    profile: { id: profileId, version: PROFILES[profileId]?.version ?? "" },
    context: {
      exerciseId: id,
      type: "compose-counterpoint",
      ...(mv
        ? { species: species as MovingSpecies, movingVoiceId: mv }
        : { species: 1 as const, ratio: [1, 1] as [number, number] }),
      cantusVoiceId: part,
      fragment: false,
      practiceMode: "guided",
      instructions: { text },
      provenance: { origin: "curated", sourceCitation: e.source },
    },
    createdAt: stamp,
    modifiedAt: stamp,
  };
}

/** Fux's setting for this exercise, if he wrote one (Figs.160-203). */
export function fourModelFor(
  cantusId: string,
  part: Voice4,
  species: 1 | MovingSpecies,
  moving: Voice4 | null,
): HistoricalModel | null {
  return (
    FOUR_MODELS.find(
      (m) =>
        m.cantusId === cantusId &&
        m.species === species &&
        m.four?.cf === part &&
        !m.four.quarters &&
        (species === 1 || m.four?.moving === moving),
    ) ?? null
  );
}

/** Does a profile judge four-voice exercises on this cantus? */
export const fourJudged = (e: CantusEntry, profileId: string | undefined): boolean =>
  !!profileId && judgesFour(profileId) && e.style === "modal" && FOUR_CANTUS.includes(e.id);

/** The arrangements offered for a cantus: where Punctus keeps an answer or Fux wrote a setting. */
export function fourOffered(
  e: CantusEntry,
  profileId: string | undefined,
): { part: Voice4; species: 1 | MovingSpecies; moving: Voice4 | null }[] {
  if (!fourJudged(e, profileId)) return [];
  const out: { part: Voice4; species: 1 | MovingSpecies; moving: Voice4 | null }[] = [];
  for (const part of PARTS4)
    for (const species of FOUR_SPECIES)
      for (const moving of species === 1 ? [null] : PARTS4.filter((v) => v !== part))
        if (
          FOUR_ANSWERS[fourId(e.id, part, species, moving)] ||
          fourModelFor(e.id, part, species, moving)
        )
          out.push({ part, species, moving });
  return out;
}

/** Does Punctus keep its own answer for this exercise (else Fux's setting stands in)? */
export const fourKept = (score: Score): boolean =>
  Object.hasOwn(FOUR_ANSWERS, score.context?.exerciseId ?? "");

/** The answer Punctus keeps for an exercise, written into it. */
export function fourAnswer(score: Score): Score | null {
  const id = score.context?.exerciseId ?? "";
  const kept = FOUR_ANSWERS[id];
  if (kept) return withFourAnswer(score, { voices: kept, remarks: 0, motion: 0 });
  // none kept: Fux's own setting, when he wrote one on the same cantus in the same place
  const m = /^(.+)-4v-(soprano|alto|tenor|bass)(?:-s([2-5])-(soprano|alto|tenor|bass))?$/.exec(id);
  if (!m) return null;
  const model = fourModelFor(
    m[1] as string,
    m[2] as Voice4,
    (m[3] ? Number(m[3]) : 1) as 1 | MovingSpecies,
    (m[4] as Voice4 | undefined) ?? null,
  );
  const cf = score.voices.find((v) => v.id === score.context?.cantusVoiceId);
  const line = cf?.events.map((e) => (e.kind === "note" ? pitchName(e.pitch) : "")).join(" ");
  if (!model?.four || line !== model.cf) return null;
  const { soprano, alto, tenor, bass } = model.four;
  const voices = Object.fromEntries(
    Object.entries({ soprano, alto, tenor, bass }).filter(([v]) => v !== m[2]),
  ) as Partial<Record<Voice4, string>>;
  return withFourAnswer(score, { voices, remarks: 0, motion: 0 });
}
