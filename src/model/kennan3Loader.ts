/**
 * Kennan's later three-voice exercises (docs/rulebook-three-voice-kennan.md) as a Score: three
 * written parts on a grid of `pulse` notes a beat, as in two-voice divided activity
 * (dividedLoader.ts). The given voices are locked; the voices the student writes start as the
 * basis, one note a beat (suspension, convert), or as one empty slot a beat (middle, below).
 *
 * A voice may be given one token per pulse ("C4" strikes a note, "-" holds it, "r" rests at the
 * opening, "_" an empty pulse), as in fixtures/three-voice-kennan.json.
 */
import { parsePitch, type Pitch } from "../music/pitch";
import { rat, ZERO } from "../music/rational";
import { parseKey } from "../counterpoint/tonal/key";
import type { Voice3 } from "../counterpoint/three/params";
import { EDITED, type KennanKind } from "../counterpoint/three/kennan";
import { pulseEvents } from "./dividedLoader";
import { fitRegister } from "./fixtureLoader";
import { PART_LABEL, PARTS } from "./threeLoader";
import { beatTimes, parseMetre } from "./tonalLoader";
import { SCHEMA_VERSION, type MusicEvent, type Score, type Voice } from "./types";

export interface Kennan3Fixture {
  id: string;
  description: string;
  key: string;
  metre: string;
  kind: KennanKind;
  pulse: number;
  /** The cantus of the 1:1 reading (middle, below). Default upper. */
  cf?: Voice3;
  /** suspension, convert: the given 1:1 setting, one note a beat, bars separated by "|". */
  basis?: Record<Voice3, string>;
  basis_cf?: Voice3;
  /** middle: the given numerals. */
  harmony?: string;
  /** The voices the student writes (default by kind). */
  edit?: Voice3[];
  /** The voices, one token per pulse; a voice left out starts as described above. */
  voices?: Partial<Record<Voice3, string>>;
  fragment?: boolean;
}

const bars = (s: string) => s.split("|").map((b) => b.trim().split(/\s+/).filter(Boolean));
const tokens = (s: string) => s.split(/\s+/).filter((t) => t !== "" && t !== "|");

/** The pitch each beat starts with, in a voice written one token per pulse. */
function beatNotes(s: string, pulse: number, n: number): string[] {
  const t = tokens(s);
  const out: string[] = [];
  let held = "";
  for (let i = 0; i < n; i++)
    for (let j = 0; j < (i === n - 1 ? 1 : pulse); j++) {
      const x = t[i * pulse + j] ?? "_";
      if (x !== "-" && x !== "r" && x !== "_") held = x;
      if (j === 0) out.push(x === "-" || x === "r" || x === "_" ? held : x);
    }
  return out;
}

export function kennan3FixtureToScore(f: Kennan3Fixture, profileVersion = "0.6.0"): Score {
  const metre = parseMetre(f.metre);
  const p = f.pulse;
  const top = f.basis?.upper ?? f.voices?.upper;
  if (!top) throw new RangeError(`${f.id}: no top voice to take the bars from`);
  const shape = f.basis
    ? bars(f.basis.upper).map((b) => b.length)
    : bars(top).map((b) => (b.length === 1 ? 1 : Math.floor(b.length / p)));
  const first = shape[0] ?? 0;
  if (first < metre.beats) metre.pickup = rat(first, metre.beats);
  const times = beatTimes(shape, metre.beats);
  const n = times.length;
  const edit = f.edit ?? [...EDITED[f.kind]];
  const cf = f.basis_cf ?? f.cf ?? "upper";
  const basisOf = (v: Voice3): string[] =>
    f.basis ? bars(f.basis[v]).flat() : f.voices?.[v] ? beatNotes(f.voices[v] as string, p, n) : [];
  const voices = PARTS.map((part): Voice => {
    const given = f.voices?.[part];
    const writes = edit.includes(part);
    const basis = basisOf(part);
    let events: MusicEvent[];
    if (given) events = pulseEvents(tokens(given), times, p, part[0] as string);
    else if (basis.length)
      events = times.map((t, i) => ({
        id: `${part[0]}${i + 1}.0`,
        ...t,
        locked: false,
        kind: "note",
        pitch: parsePitch(basis[i] as string),
        tieToNext: false,
      }));
    else
      events = times.map((t, i) => ({
        id: `${part[0]}${i + 1}.0`,
        ...t,
        locked: false,
        kind: "slot",
      }));
    if (!writes) events = events.map((e) => ({ ...e, locked: true }));
    const pitches = events.flatMap((e) => (e.kind === "note" ? [e.pitch as Pitch] : []));
    const reg = pitches.length
      ? fitRegister(pitches)
      : fitRegister([parsePitch(part === "lower" ? "C3" : part === "middle" ? "G3" : "E4")]);
    return {
      id: part,
      name: part === cf && !writes ? "Cantus" : PART_LABEL[part],
      role: part === cf ? "cantus" : "counterpoint",
      ...reg,
      editable: writes,
      events,
    };
  });
  const stamp = "1970-01-01T00:00:00.000Z";
  return {
    schemaVersion: SCHEMA_VERSION,
    id: `fixture-${f.id}`,
    title: f.description,
    voices,
    frame: parseKey(f.key),
    metre,
    tempi: [{ onset: ZERO, beatsPerMinute: 60, beatUnit: metre.beatUnit }],
    profile: { id: "kennan-tonal-1to1", version: profileVersion },
    context: {
      exerciseId: f.id,
      type: "compose-counterpoint",
      species: "mixed",
      ratio: [p, 1],
      basis: { upper: basisOf("upper"), middle: basisOf("middle"), lower: basisOf("lower") },
      kennan3: {
        kind: f.kind,
        edit,
        ...(f.harmony ? { harmony: tokens(f.harmony) } : {}),
      },
      cantusVoiceId: cf,
      fragment: f.fragment ?? false,
      practiceMode: "guided",
      instructions: { text: "" },
      provenance: { origin: "curated" },
    },
    createdAt: stamp,
    modifiedAt: stamp,
  };
}
