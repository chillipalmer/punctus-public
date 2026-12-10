/**
 * The tonal fixture format (fixtures/tonal-first.json, rulebook-tonal.md §6) as a Score: a key,
 * a metre, one note per beat, bars separated by "|", an incomplete first bar as an anacrusis and
 * a last bar of one note held for the whole bar. Pinned numerals ("harmony", "_" for none) become
 * the student's label annotations on the cantus.
 */
import { parsePitch, type Pitch } from "../music/pitch";
import { add, div, mul, rat, ZERO, type Rational } from "../music/rational";
import { parseKey } from "../counterpoint/tonal/key";
import { fitRegister } from "./fixtureLoader";
import { SCHEMA_VERSION, type Metre, type MusicEvent, type Score, type Voice } from "./types";

export interface TonalFixture {
  id: string;
  description: string;
  key: string;
  metre: string;
  cfPosition: string;
  cf: string;
  cpt: string;
  harmony?: string;
  fragment?: boolean;
  /**
   * Florid counterpoint (rulebook-tonal-florid.md): the counterpoint's notes per cantus beat,
   * 2, 3 or 4, and one against the last; its "|" are only for reading. Omitted: 1:1.
   */
  ratio?: number;
}

/** "4/4", "3/4", "2/2", "4/2", "C" as a metre counted in bars (model/types.ts Metre). */
export function parseMetre(s: string): Metre {
  const [top, bottom] = s === "C" ? [4, 4] : s.split("/").map(Number);
  if (!top || !bottom) throw new RangeError(`Not a metre: ${s}`);
  return { beats: top, beatUnit: rat(1, top), written: { top, bottom } };
}

const bars = (s: string) => s.split("|").map((b) => b.trim().split(/\s+/).filter(Boolean));

/** Onset and duration of each note, in bars. */
export function beatTimes(
  shape: readonly number[],
  beats: number,
): { onset: Rational; duration: Rational }[] {
  const out: { onset: Rational; duration: Rational }[] = [];
  shape.forEach((count, b) => {
    const pickup = b === 0 && count < beats;
    const last = b === shape.length - 1 && count === 1;
    for (let k = 0; k < count; k++) {
      const pos = pickup ? beats - count + k : k;
      // bar b starts at b, except that an anacrusis is bar 0 and the next bar starts at 1
      out.push({
        onset: rat(b * beats + pos, beats),
        duration: last ? rat(1) : rat(1, beats),
      });
    }
  });
  return out;
}

export function tonalFixtureToScore(f: TonalFixture, profileVersion = "0.4.0"): Score {
  const metre = parseMetre(f.metre);
  const cfBars = bars(f.cf);
  const cptBars = bars(f.cpt);
  const shape = cfBars.map((b) => b.length);
  const ratio = f.ratio ?? 1;
  if (ratio === 1 && cptBars.map((b) => b.length).join() !== shape.join())
    throw new RangeError(`${f.id}: the voices have different bars`);
  const beatsN = shape.reduce((a, b) => a + b, 0);
  if (ratio > 1 && cptBars.flat().length !== (beatsN - 1) * ratio + 1)
    throw new RangeError(
      `${f.id}: the counterpoint needs ${ratio} notes a beat and one at the end`,
    );
  const first = shape[0] ?? 0;
  if (first < metre.beats) metre.pickup = rat(first, metre.beats);
  const times = beatTimes(shape, metre.beats);
  const pins = f.harmony
    ? bars(f.harmony)
        .flat()
        .map((x) => (x === "_" || x === "?" ? null : x))
    : [];
  const line = (
    tokens: string[],
    prefix: string,
    locked: boolean,
    withPins: boolean,
  ): MusicEvent[] =>
    tokens.map((tok, i): MusicEvent => {
      const t = times[i] as { onset: Rational; duration: Rational };
      const pin = withPins ? pins[i] : null;
      const base = {
        id: `${prefix}${i + 1}`,
        ...t,
        locked,
        ...(pin
          ? { annotations: [{ kind: "label" as const, value: pin, source: "user" as const }] }
          : {}),
      };
      return tok === "_"
        ? { ...base, kind: "slot" }
        : { ...base, kind: "note", pitch: parsePitch(tok), tieToNext: false };
    });
  const voice = (id: string, role: Voice["role"], events: MusicEvent[]): Voice => ({
    id,
    name: role === "cantus" ? "Cantus" : "Counterpoint",
    role,
    ...fitRegister(events.flatMap((e) => (e.kind === "note" ? [e.pitch as Pitch] : []))),
    editable: role !== "cantus",
    events,
  });
  const cantus = voice("cf", "cantus", line(cfBars.flat(), "cf", true, true));
  const cpt = voice(
    "cpt",
    "counterpoint",
    ratio === 1 ? line(cptBars.flat(), "cpt", false, false) : florid(cptBars.flat(), times, ratio),
  );
  const stamp = "1970-01-01T00:00:00.000Z";
  return {
    schemaVersion: SCHEMA_VERSION,
    id: `fixture-${f.id}`,
    title: f.description,
    voices: f.cfPosition === "lower" ? [cpt, cantus] : [cantus, cpt],
    frame: parseKey(f.key),
    metre,
    tempi: [{ onset: ZERO, beatsPerMinute: 72, beatUnit: metre.beatUnit }],
    profile: { id: "kennan-tonal-1to1", version: profileVersion },
    context: {
      exerciseId: f.id,
      type: "compose-counterpoint",
      species: ratio === 1 ? 1 : ratio === 4 ? 3 : 2,
      ratio: [ratio, 1],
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

/**
 * The florid counterpoint's events: `ratio` equal notes in each cantus beat, and one note held
 * as long as the last cantus note. "_" is an empty slot.
 */
function florid(
  tokens: readonly string[],
  times: readonly { onset: Rational; duration: Rational }[],
  ratio: number,
): MusicEvent[] {
  const out: MusicEvent[] = [];
  let k = 0;
  times.forEach((t, i) => {
    const parts = i === times.length - 1 ? 1 : ratio;
    const d = div(t.duration, rat(parts));
    for (let j = 0; j < parts; j++) {
      const tok = tokens[k++] ?? "_";
      const base = {
        id: `cpt${i + 1}${parts > 1 ? `.${j + 1}` : ""}`,
        onset: add(t.onset, mul(d, rat(j))),
        duration: d,
        locked: false,
      };
      out.push(
        tok === "_"
          ? { ...base, kind: "slot" }
          : { ...base, kind: "note", pitch: parsePitch(tok), tieToNext: false },
      );
    }
  });
  return out;
}
