/**
 * The four-voice fixture format (fixtures/four-voice.json, rulebook-four-voice.md §6) as a Score:
 * the soprano, alto, tenor and bass written parts, top first, one of them the cantus. Whole-note
 * voices give one pitch per bar; a voice with values (the moving voice, or a whole-note voice Fux
 * divides) is written "x/d" by bar.
 */
import { parsePitch, type Pitch, type Step } from "../music/pitch";
import { rat, ZERO } from "../music/rational";
import type { Voice4 } from "../counterpoint/four/params";
import { fitRegister } from "./fixtureLoader";
import { movingEvents } from "./threeSpecies";
import { SCHEMA_VERSION, type MusicEvent, type Score, type Voice } from "./types";

export const PARTS4: readonly Voice4[] = ["soprano", "alto", "tenor", "bass"];
export const PART_LABEL4: Record<Voice4, string> = {
  soprano: "Soprano",
  alto: "Alto",
  tenor: "Tenor",
  bass: "Bass",
};

export interface FourFixture {
  id: string;
  description: string;
  /** fux-literal or strict (strict-fux-2v). */
  profile: string;
  final: string;
  species: 1 | 2 | 3 | 4 | 5;
  cf: Voice4;
  moving?: Voice4;
  voices: Record<Voice4, string>;
  fragment?: boolean;
  /** Changes to the profile's four-voice settings (four/params.ts). */
  params?: Record<string, unknown>;
}

const PROFILE_OF: Record<string, { id: string; version: string }> = {
  "fux-literal": { id: "fux-literal", version: "1.1.0" },
  strict: { id: "strict-fux-2v", version: "1.0.0" },
  "strict-fux-2v": { id: "strict-fux-2v", version: "1.0.0" },
};

/** One voice's events: whole notes ("D4 F4 ...") or values by bar ("r/2 A3/2 | ..."). */
export function fourVoiceEvents(s: string, part: Voice4, locked: boolean): MusicEvent[] | null {
  if (s.includes("/")) {
    const events = movingEvents(s);
    return events ? events.map((e) => ({ ...e, id: `${part[0]}${e.id}`, locked })) : null;
  }
  return s
    .replaceAll("|", " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((tok, i): MusicEvent => {
      const base = { id: `${part[0]}${i + 1}`, onset: rat(i), duration: rat(1), locked };
      return tok === "_" || tok === "?"
        ? { ...base, kind: "slot" }
        : tok === "r"
          ? { ...base, kind: "rest" }
          : { ...base, kind: "note", pitch: parsePitch(tok), tieToNext: false };
    });
}

export function fourFixtureToScore(f: FourFixture): Score {
  const voices = PARTS4.map((part): Voice => {
    const cantus = part === f.cf;
    const events = fourVoiceEvents(f.voices[part], part, cantus);
    if (!events) throw new RangeError(`${f.id}: the ${part} voice does not add up`);
    return {
      id: part,
      name: cantus ? "Cantus" : PART_LABEL4[part],
      role: cantus ? "cantus" : "counterpoint",
      ...fitRegister(events.flatMap((e) => (e.kind === "note" ? [e.pitch as Pitch] : []))),
      editable: !cantus,
      events,
    };
  });
  const stamp = "1970-01-01T00:00:00.000Z";
  const metre = { beats: 2, beatUnit: rat(1, 2) };
  return {
    schemaVersion: SCHEMA_VERSION,
    id: `fixture-${f.id}`,
    title: f.description,
    voices,
    frame: { kind: "mode", final: f.final as Step, transposition: 0 },
    metre,
    tempi: [{ onset: ZERO, beatsPerMinute: 120, beatUnit: metre.beatUnit }],
    profile: {
      ...(PROFILE_OF[f.profile] ?? { id: f.profile, version: "0.0.0" }),
      ...(f.params ? { overrides: { species: { "4v": f.params } } } : {}),
    },
    context: {
      exerciseId: f.id,
      type: "compose-counterpoint",
      ...(f.moving && f.species > 1
        ? { species: f.species, movingVoiceId: f.moving }
        : { species: 1 as const, ratio: [1, 1] as [number, number] }),
      cantusVoiceId: f.cf,
      fragment: f.fragment ?? false,
      practiceMode: "guided",
      instructions: { text: "" },
      provenance: { origin: "curated" },
    },
    createdAt: stamp,
    modifiedAt: stamp,
  };
}

/** A combined-species fixture (fixtures/four-voice-combined.json, Fux Fig.204): each added
 * voice's species (2 half notes, 3 quarters, 4 ligatures). */
export interface CombinedFixture extends Omit<FourFixture, "species" | "moving"> {
  species: Partial<Record<Voice4, 2 | 3 | 4>>;
}

export function combinedFixtureToScore(f: CombinedFixture): Score {
  const part = (sp: 2 | 3 | 4) =>
    (Object.entries(f.species).find(([, x]) => x === sp)?.[0] ?? null) as Voice4 | null;
  const [h, q, l] = [part(2), part(3), part(4)];
  if (!h || !q || !l) throw new RangeError(`${f.id}: a species is missing`);
  const score = fourFixtureToScore({ ...f, species: 4, moving: l });
  return {
    ...score,
    context: {
      ...(score.context as NonNullable<Score["context"]>),
      halvesVoiceId: h,
      quartersVoiceId: q,
    },
  };
}
