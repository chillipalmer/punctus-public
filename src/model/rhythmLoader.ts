/**
 * Freer rhythm (docs/rulebook-tonal-rhythm.md) as a Score: a cantus in mixed values and a
 * counterpoint at a fixed ratio, both on a grid of `ratio` pulses a beat, as in divided activity
 * (dividedLoader.ts). The cantus is locked; the counterpoint is written one note a pulse, may
 * hold a note and may open with a rest.
 *
 * Both voices are given one token per pulse ("C4" strikes a note, "-" holds it, "r" rests at the
 * opening, "_" an empty pulse), bars separated by "|", as in fixtures/tonal-rhythm.json; the last
 * token is the final, which lasts its bar. A counterpoint left out starts as empty pulses.
 */
import { parsePitch, type Pitch } from "../music/pitch";
import { rat, ZERO } from "../music/rational";
import { parseKey } from "../counterpoint/tonal/key";
import { pulseEvents } from "./dividedLoader";
import { fitRegister } from "./fixtureLoader";
import { beatTimes, parseMetre } from "./tonalLoader";
import { SCHEMA_VERSION, type Score, type Voice } from "./types";

export interface RhythmFixture {
  id: string;
  description: string;
  key: string;
  metre: string;
  /** The counterpoint's notes a beat, 2, 3 or 4: the pulses a beat. */
  ratio: number;
  /** Where the cantus is. */
  cfPosition: "upper" | "lower";
  cf: string;
  cpt?: string;
  /** The counterpoint's range, for its staff when it starts empty. */
  range?: [string, string];
  fragment?: boolean;
}

const bars = (s: string) => s.split("|").map((b) => b.trim().split(/\s+/).filter(Boolean));
const tokens = (s: string) => s.split(/\s+/).filter((t) => t !== "" && t !== "|");

/** The pitch sounding at the start of each beat of a voice written one token a pulse. */
function beatNotes(toks: readonly string[], pulse: number, n: number): string[] {
  const out: string[] = [];
  let held = "_";
  for (let t = 0; t < (n - 1) * pulse + 1; t++) {
    const x = toks[t] ?? "_";
    if (x === "r" || x === "_") held = "_";
    else if (x !== "-") held = x;
    if (t % pulse === 0) out.push(held);
  }
  return out;
}

export function rhythmFixtureToScore(f: RhythmFixture, profileVersion = "0.6.0"): Score {
  const metre = parseMetre(f.metre);
  const p = f.ratio;
  const cfBars = bars(f.cf);
  const last = cfBars.length - 1;
  // beats per bar; the last bar holds the final alone
  const shape = cfBars.map((b, i) => (i === last && b.length === 1 ? 1 : Math.ceil(b.length / p)));
  const first = shape[0] ?? 0;
  if (first < metre.beats) metre.pickup = rat(first, metre.beats);
  const times = beatTimes(shape, metre.beats);
  const n = times.length;
  const total = (n - 1) * p + 1;
  const cfToks = tokens(f.cf);
  if (cfToks.length !== total)
    throw new RangeError(`${f.id}: the cantus has ${cfToks.length} pulses, not ${total}`);
  const cpToks = f.cpt ? tokens(f.cpt) : Array.from({ length: total }, () => "_");
  if (cpToks.length !== total)
    throw new RangeError(`${f.id}: the counterpoint has ${cpToks.length} pulses, not ${total}`);
  const cfUpper = f.cfPosition === "upper";
  const cfEvents = pulseEvents(cfToks, times, p, "cf").map((e) => ({ ...e, locked: true }));
  const cpEvents = pulseEvents(cpToks, times, p, "cpt");
  const pitchesOf = (toks: readonly string[]): Pitch[] =>
    toks.filter((t) => !["-", "r", "_"].includes(t)).map(parsePitch);
  const cfPitches = pitchesOf(cfToks);
  const cpPitches = pitchesOf(cpToks);
  const cf: Voice = {
    id: "cf",
    name: "Cantus",
    role: "cantus",
    ...fitRegister(cfPitches),
    editable: false,
    events: cfEvents,
  };
  const cpt: Voice = {
    id: "cpt",
    name: "Counterpoint",
    role: "counterpoint",
    ...fitRegister(
      cpPitches.length ? cpPitches : f.range ? f.range.map(parsePitch) : [parsePitch("C4")],
    ),
    editable: true,
    events: cpEvents,
  };
  const cfBeats = beatNotes(cfToks, p, n);
  const cpBeats = beatNotes(cpToks, p, n);
  const stamp = "1970-01-01T00:00:00.000Z";
  return {
    schemaVersion: SCHEMA_VERSION,
    id: `fixture-${f.id}`,
    title: f.description,
    voices: cfUpper ? [cf, cpt] : [cpt, cf],
    frame: parseKey(f.key),
    metre,
    tempi: [{ onset: ZERO, beatsPerMinute: 60, beatUnit: metre.beatUnit }],
    profile: { id: "kennan-tonal-1to1", version: profileVersion },
    context: {
      exerciseId: f.id,
      type: "compose-counterpoint",
      species: "mixed",
      ratio: [p, 1],
      // the note at each beat: the pulse grid's beats (editor, describe) count these
      basis: cfUpper ? { upper: cfBeats, lower: cpBeats } : { upper: cpBeats, lower: cfBeats },
      rhythm: true,
      cantusVoiceId: "cf",
      fragment: f.fragment ?? false,
      practiceMode: "guided",
      instructions: { text: "" },
      provenance: { origin: "curated" },
    },
    createdAt: stamp,
    modifiedAt: stamp,
  };
}
