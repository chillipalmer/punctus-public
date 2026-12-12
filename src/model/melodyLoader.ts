/**
 * Kennan's single melodic line (docs/rulebook-tonal-melody.md) as a Score: one voice on the pulse
 * grid of divided activity (dividedLoader.ts), `grid` pulses a beat, written by the student. The
 * last bar holds the final alone, struck on its downbeat, as in every tonal exercise.
 *
 * A melody is given in the format of fixtures/tonal-melody.json: one token a pulse ("C4" strikes a
 * note, "-" holds it, "_" an empty pulse), bars separated by "|", a short first bar an anacrusis
 * of whole beats. The last bar's holds are dropped: the final lasts its bar.
 */
import { parsePitch, type Pitch } from "../music/pitch";
import { rat, ZERO } from "../music/rational";
import { parseKey } from "../counterpoint/tonal/key";
import { beatsPerBar } from "../counterpoint/tonal/rhythm";
import { defaultGrid } from "../counterpoint/tonal/melody";
import { pulseEvents } from "./dividedLoader";
import { fitRegister } from "./fixtureLoader";
import { beatTimes, parseMetre } from "./tonalLoader";
import { SCHEMA_VERSION, type Score, type Voice } from "./types";

export interface MelodySpec {
  id: string;
  title: string;
  key: string;
  metre: string;
  /** Pulses a beat (default two in simple metre, three in compound). */
  grid?: number;
  /** Bars, the final's bar included, not counting an anacrusis. */
  bars: number;
  /** Beats in the anacrusis (0: none). */
  pickup?: number;
  /** The melody, in the fixture format; without it the exercise starts empty. */
  melody?: string;
  /** The staff's range when the melody starts empty. */
  range?: [string, string];
  /** Is the melody a subject (TML.OPEN.DEGREE)? */
  subject?: boolean;
  instructions?: string;
}

const barsOf = (s: string) => s.split("|").map((b) => b.trim().split(/\s+/).filter(Boolean));

/** The tokens of a melody with the final alone in the last bar. */
export function melodyTokens(melody: string): string[][] {
  const b = barsOf(melody);
  const last = b[b.length - 1] ?? [];
  if (last.slice(1).some((t) => t !== "-"))
    throw new RangeError("the final is struck on the downbeat of the last bar, and held");
  return [...b.slice(0, -1), last.slice(0, 1)];
}

/** The note at the start of each beat (the pulse grid's beats, which the editor counts). */
function beatNotes(toks: readonly string[], grid: number, n: number): string[] {
  const out: string[] = [];
  let held = "_";
  for (let t = 0; t < (n - 1) * grid + 1; t++) {
    const x = toks[t] ?? "_";
    if (x === "_") held = "_";
    else if (x !== "-") held = x;
    if (t % grid === 0) out.push(held);
  }
  return out;
}

export function melodyScore(spec: MelodySpec, profileVersion = "0.6.0"): Score {
  const metre = parseMetre(spec.metre);
  const beats = beatsPerBar(spec.metre);
  const grid = spec.grid ?? defaultGrid(spec.metre);
  const pickup = spec.pickup ?? 0;
  if (pickup > 0) metre.pickup = rat(pickup, metre.beats);
  // beats a bar; the last bar holds the final alone
  const shape = [
    ...(pickup > 0 ? [pickup] : []),
    ...Array.from({ length: spec.bars - 1 }, () => beats),
    1,
  ];
  const times = beatTimes(shape, metre.beats);
  const n = times.length;
  const total = (n - 1) * grid + 1;
  const toks = spec.melody
    ? melodyTokens(spec.melody).flat()
    : Array.from({ length: total }, () => "_");
  if (toks.length !== total)
    throw new RangeError(`${spec.id}: the melody has ${toks.length} pulses, not ${total}`);
  const pitches: Pitch[] = toks.filter((t) => t !== "-" && t !== "_").map(parsePitch);
  const voice: Voice = {
    id: "mel",
    name: "Melody",
    role: "counterpoint",
    ...fitRegister(pitches.length ? pitches : (spec.range ?? ["C4", "G5"]).map(parsePitch)),
    editable: true,
    events: pulseEvents(toks, times, grid, "mel"),
  };
  const stamp = "1970-01-01T00:00:00.000Z";
  return {
    schemaVersion: SCHEMA_VERSION,
    id: `melody-${spec.id}`,
    title: spec.title,
    voices: [voice],
    frame: parseKey(spec.key),
    metre,
    tempi: [{ onset: ZERO, beatsPerMinute: 60, beatUnit: metre.beatUnit }],
    profile: { id: "kennan-tonal-1to1", version: profileVersion },
    context: {
      exerciseId: spec.id,
      type: "compose-melody",
      species: "mixed",
      ratio: [grid, 1],
      basis: { upper: beatNotes(toks, grid, n), lower: [] },
      melody: spec.subject ? { subject: true } : {},
      fragment: false,
      practiceMode: "guided",
      instructions: { text: spec.instructions ?? "" },
      provenance: { origin: "curated" },
    },
    createdAt: stamp,
    modifiedAt: stamp,
  };
}

/** A melody in the fixture format as a score: its bars and anacrusis read from the string. */
export function melodyFromFixture(f: {
  id: string;
  title: string;
  key: string;
  metre: string;
  melody: string;
  grid?: number;
  subject?: boolean;
}): Score {
  const grid = f.grid ?? defaultGrid(f.metre);
  const perBar = beatsPerBar(f.metre) * grid;
  const b = barsOf(f.melody);
  const first = (b[0] ?? []).length;
  const pickup = b.length > 1 && first < perBar ? first / grid : 0;
  if (!Number.isInteger(pickup)) throw new RangeError(`${f.id}: the anacrusis must be whole beats`);
  return melodyScore({
    id: f.id,
    title: f.title,
    key: f.key,
    metre: f.metre,
    grid,
    bars: b.length - (pickup ? 1 : 0),
    ...(pickup ? { pickup } : {}),
    melody: f.melody,
    ...(f.subject ? { subject: true } : {}),
  });
}
