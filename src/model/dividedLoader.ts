/**
 * Divided activity (docs/rulebook-tonal-divided.md) as a Score: a given 1:1 setting (the basis)
 * that the student converts, both voices editable, on a grid of `pulse` notes a beat. Each event
 * lies inside one beat; a note held across a beat is two events tied. The last beat holds the
 * final, as long as the last note of a tonal exercise.
 *
 * A voice may be given one token per pulse ("C4" strikes a note, "-" holds it, "r" rests at the
 * opening, "_" an empty pulse), as in fixtures/tonal-divided.json; without one, the voice starts
 * as its basis, one note a beat.
 */
import { parsePitch } from "../music/pitch";
import { add, mul, rat, sub, ZERO, type Rational } from "../music/rational";
import { parseKey } from "../counterpoint/tonal/key";
import { fitRegister } from "./fixtureLoader";
import { beatTimes, parseMetre } from "./tonalLoader";
import { SCHEMA_VERSION, type MusicEvent, type Score, type Voice } from "./types";

export interface DividedFixture {
  id: string;
  description: string;
  key: string;
  metre: string;
  pulse: number;
  /** The basis, one note per beat, bars separated by "|". */
  basis: { upper: string; lower: string };
  /** Which basis voice is the cantus (shown as such); both are edited. Default "upper". */
  cfPosition?: "upper" | "lower";
  upper?: string;
  lower?: string;
  fragment?: boolean;
}

const bars = (s: string) => s.split("|").map((b) => b.trim().split(/\s+/).filter(Boolean));

/** A voice's events from its pulse tokens: each note cut at the beats, tied across them. */
export function pulseEvents(
  tokens: readonly string[],
  times: readonly { onset: Rational; duration: Rational }[],
  pulse: number,
  prefix: string,
): MusicEvent[] {
  const n = times.length;
  const out: MusicEvent[] = [];
  let k = 0;
  let current: string | null = null; // the pitch being held
  times.forEach((t, i) => {
    const parts = i === n - 1 ? 1 : pulse;
    const d = i === n - 1 ? t.duration : mul(t.duration, rat(1, pulse));
    for (let j = 0; j < parts; j++) {
      const tok = tokens[k++] ?? "_";
      const onset = add(t.onset, mul(d, rat(j)));
      const id = `${prefix}${i + 1}.${j}`;
      const last = out[out.length - 1];
      if (tok === "-" && current !== null && last?.kind === "note") {
        if (j === 0) {
          // held across the beat: a new event, tied from the last one
          out[out.length - 1] = { ...last, tieToNext: true };
          out.push({
            id,
            onset,
            duration: d,
            locked: false,
            kind: "note",
            pitch: last.pitch,
            tieToNext: false,
          });
        } else out[out.length - 1] = { ...last, duration: add(last.duration, d) };
        continue;
      }
      current = tok === "_" || tok === "r" || tok === "-" ? null : tok;
      const base = { id, onset, duration: d, locked: false };
      out.push(
        tok === "r"
          ? { ...base, kind: "rest" }
          : current === null
            ? { ...base, kind: "slot" }
            : { ...base, kind: "note", pitch: parsePitch(current), tieToNext: false },
      );
    }
  });
  return out;
}

/** The basis as a voice's starting events: one note a beat. */
function basisEvents(
  notes: readonly string[],
  times: readonly { onset: Rational; duration: Rational }[],
  prefix: string,
): MusicEvent[] {
  return times.map((t, i) => ({
    id: `${prefix}${i + 1}.0`,
    ...t,
    locked: false,
    kind: "note",
    pitch: parsePitch(notes[i] as string),
    tieToNext: false,
  }));
}

export function dividedFixtureToScore(f: DividedFixture, profileVersion = "0.6.0"): Score {
  const metre = parseMetre(f.metre);
  const ub = bars(f.basis.upper);
  const lb = bars(f.basis.lower);
  const shape = ub.map((b) => b.length);
  if (lb.map((b) => b.length).join() !== shape.join())
    throw new RangeError(`${f.id}: the basis voices have different bars`);
  const first = shape[0] ?? 0;
  if (first < metre.beats) metre.pickup = rat(first, metre.beats);
  const times = beatTimes(shape, metre.beats);
  const cfPos = f.cfPosition ?? "upper";
  const tokens = (s: string) => s.split(/\s+/).filter((t) => t !== "" && t !== "|");
  const voice = (id: string, upper: boolean, basis: string[], given: string | undefined): Voice => {
    const events = given
      ? pulseEvents(tokens(given), times, f.pulse, id)
      : basisEvents(basis, times, id);
    const cantus = (cfPos === "upper") === upper;
    return {
      id,
      name: upper ? "Upper voice" : "Lower voice",
      role: cantus ? "cantus" : "counterpoint",
      ...fitRegister(basis.map(parsePitch)),
      editable: true,
      events,
    };
  };
  const up = voice(cfPos === "upper" ? "cf" : "cpt", true, ub.flat(), f.upper);
  const lo = voice(cfPos === "upper" ? "cpt" : "cf", false, lb.flat(), f.lower);
  const stamp = "1970-01-01T00:00:00.000Z";
  return {
    schemaVersion: SCHEMA_VERSION,
    id: `fixture-${f.id}`,
    title: f.description,
    voices: [up, lo],
    frame: parseKey(f.key),
    metre,
    tempi: [{ onset: ZERO, beatsPerMinute: 60, beatUnit: metre.beatUnit }],
    profile: { id: "kennan-tonal-1to1", version: profileVersion },
    context: {
      exerciseId: f.id,
      type: "compose-counterpoint",
      species: "mixed",
      ratio: [f.pulse, 1],
      basis: { upper: ub.flat(), lower: lb.flat() },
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

/** The pulse grid of a divided exercise: the pulse length and the start of beat 1, in bars. */
export function pulseGrid(score: Score): { pulse: number; unit: Rational; start: Rational } {
  const pulse = score.context?.ratio?.[0] ?? 2;
  const unit = rat(1, score.metre.beats * pulse);
  const pick = score.metre.pickup;
  const start = pick ? sub(rat(1), pick) : ZERO;
  return { pulse, unit, start };
}
