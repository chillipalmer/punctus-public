/**
 * The three-voice fixture format (fixtures/three-voice-first.json, rulebook-three-voice.md §6)
 * as a Score: the upper, middle and lower written parts, top first, one of them the cantus.
 * Modal fixtures give a final and one whole note per bar; tonal ones a key and a metre, one
 * note per beat, bars separated by "|". Pinned numerals become label annotations on the cantus.
 */
import { parsePitch, type Pitch, type Step } from "../music/pitch";
import { rat, ZERO, type Rational } from "../music/rational";
import { parseKey } from "../counterpoint/tonal/key";
import type { Voice3 } from "../counterpoint/three/params";
import { fitRegister } from "./fixtureLoader";
import { movingEvents } from "./threeSpecies";
import { beatTimes, parseMetre } from "./tonalLoader";
import { SCHEMA_VERSION, type MusicEvent, type Score, type Voice } from "./types";

export interface ThreeFixture {
  id: string;
  description: string;
  /** fux-literal, strict (strict-fux-2v) or kennan-tonal-1to1. */
  profile: string;
  final?: string;
  key?: string;
  metre?: string;
  cf: Voice3;
  voices: Record<Voice3, string>;
  harmony?: string;
  fragment?: boolean;
  /** Changes to the profile's three-voice settings (three/params.ts). */
  params?: Record<string, unknown>;
  /** Species 2-5 (fixtures/three-voice-species.json): one voice moves, written "x/d" by bar. */
  species?: 2 | 3 | 4 | 5;
}

export const PARTS: readonly Voice3[] = ["upper", "middle", "lower"];
export const PART_LABEL: Record<Voice3, string> = {
  upper: "Upper voice",
  middle: "Middle voice",
  lower: "Lower voice",
};
const PROFILE_OF: Record<string, { id: string; version: string }> = {
  "fux-literal": { id: "fux-literal", version: "1.1.0" },
  strict: { id: "strict-fux-2v", version: "1.0.0" },
  "strict-fux-2v": { id: "strict-fux-2v", version: "1.0.0" },
  "kennan-tonal-1to1": { id: "kennan-tonal-1to1", version: "0.6.0" },
};

const bars = (s: string) => s.split("|").map((b) => b.trim().split(/\s+/).filter(Boolean));

export function threeFixtureToScore(f: ThreeFixture): Score {
  const tonal = f.key !== undefined;
  const cfBars = bars(f.voices[f.cf]);
  const shape = cfBars.map((b) => b.length);
  const metre = tonal ? parseMetre(f.metre ?? "4/4") : { beats: 2, beatUnit: rat(1, 2) };
  if (tonal && (shape[0] ?? 0) < metre.beats) metre.pickup = rat(shape[0] ?? 0, metre.beats);
  const n = shape.reduce((a, b) => a + b, 0);
  const times: { onset: Rational; duration: Rational }[] = tonal
    ? beatTimes(shape, metre.beats)
    : Array.from({ length: n }, (_, i) => ({ onset: rat(i), duration: rat(1) }));
  const pins = f.harmony
    ? bars(f.harmony)
        .flat()
        .map((x) => (x === "_" || x === "?" ? null : x))
    : [];
  const movingParts = PARTS.filter((v) => f.voices[v].includes("/"));
  // mixed values (Fig.134): the quarters are the moving voice, the half notes the second one
  const halves =
    movingParts.length === 2 ? movingParts.find((v) => !/\/(4|8)\b/.test(f.voices[v])) : undefined;
  const moving = movingParts.find((v) => v !== halves);
  const voices = PARTS.map((part): Voice => {
    if (part === moving || part === halves) {
      const events = movingEvents(f.voices[part]);
      if (
        !events ||
        events.length === 0 ||
        Math.floor((events.at(-1)?.onset.n ?? 0) / (events.at(-1)?.onset.d ?? 1)) !== n - 1
      )
        throw new RangeError(`${f.id}: the ${part} voice does not fill ${n} bars`);
      return {
        id: part,
        name: PART_LABEL[part],
        role: "counterpoint",
        ...fitRegister(events.flatMap((e) => (e.kind === "note" ? [e.pitch as Pitch] : []))),
        editable: true,
        events,
      };
    }
    const tokens = bars(f.voices[part]).flat();
    if (tokens.length !== n)
      throw new RangeError(`${f.id}: the ${part} voice has ${tokens.length} notes, not ${n}`);
    const cantus = part === f.cf;
    const events = tokens.map((tok, i): MusicEvent => {
      const t = times[i] as { onset: Rational; duration: Rational };
      const pin = cantus ? pins[i] : null;
      const base = {
        id: `${part[0]}${i + 1}`,
        ...t,
        locked: cantus,
        ...(pin
          ? { annotations: [{ kind: "label" as const, value: pin, source: "user" as const }] }
          : {}),
      };
      return tok === "_"
        ? { ...base, kind: "slot" }
        : tok === "r"
          ? { ...base, kind: "rest" }
          : { ...base, kind: "note", pitch: parsePitch(tok), tieToNext: false };
    });
    return {
      id: part,
      name: cantus ? "Cantus" : PART_LABEL[part],
      role: cantus ? "cantus" : "counterpoint",
      ...fitRegister(events.flatMap((e) => (e.kind === "note" ? [e.pitch as Pitch] : []))),
      editable: !cantus,
      events,
    };
  });
  const stamp = "1970-01-01T00:00:00.000Z";
  return {
    schemaVersion: SCHEMA_VERSION,
    id: `fixture-${f.id}`,
    title: f.description,
    voices,
    frame: tonal
      ? parseKey(f.key as string)
      : { kind: "mode", final: f.final as Step, transposition: 0 },
    metre,
    tempi: [{ onset: ZERO, beatsPerMinute: tonal ? 72 : 120, beatUnit: metre.beatUnit }],
    profile: {
      ...(PROFILE_OF[f.profile] ?? { id: f.profile, version: "0.0.0" }),
      ...(f.params ? { overrides: { species: { "3v": f.params } } } : {}),
    },
    context: {
      exerciseId: f.id,
      type: "compose-counterpoint",
      ...(moving
        ? {
            species: halves ? 3 : (f.species ?? 2),
            movingVoiceId: moving,
            ...(halves ? { halvesVoiceId: halves } : {}),
          }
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
