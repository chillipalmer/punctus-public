/**
 * Turns the compact fixture format into a Score (data model §9): two voices in 2/2, one
 * whole note per bar, the cantus locked, "_" as a slot, the upper voice notated first.
 */
import { midi, parsePitch, type Pitch, type Step } from "../music/pitch";
import { rat, ZERO } from "../music/rational";
import { TERNARY_METRE, THIRD } from "./ternary";
import { SCHEMA_VERSION, type Clef, type MusicEvent, type Score, type Voice } from "./types";

export interface FirstSpeciesFixture {
  id: string;
  description: string;
  final: string;
  cfPosition: string;
  cf: string;
  cpt: string;
  fragment?: boolean;
}

type Register = Voice["register"];

/** Default ranges: Jeppesen p.110 (open-questions Q10), each the staff plus one ledger line. */
export const REGISTER_RANGES: Readonly<
  Record<Exclude<Register, "custom">, { low: Pitch; high: Pitch; clef: Clef }>
> = {
  soprano: { low: parsePitch("C4"), high: parsePitch("A5"), clef: "treble" },
  alto: { low: parsePitch("D3"), high: parsePitch("B4"), clef: "treble" },
  tenor: { low: parsePitch("C3"), high: parsePitch("A4"), clef: "treble-8vb" },
  bass: { low: parsePitch("F2"), high: parsePitch("D4"), clef: "bass" },
};

/** The first register whose range holds every note, else a custom range around the notes. */
export function fitRegister(pitches: Pitch[]): Pick<Voice, "register" | "range" | "clef"> {
  if (pitches.length === 0) {
    const { low, high, clef } = REGISTER_RANGES.alto;
    return { register: "alto", range: { low, high }, clef };
  }
  const lo = pitches.reduce((a, b) => (midi(b) < midi(a) ? b : a));
  const hi = pitches.reduce((a, b) => (midi(b) > midi(a) ? b : a));
  for (const [register, r] of Object.entries(REGISTER_RANGES) as [
    Exclude<Register, "custom">,
    (typeof REGISTER_RANGES)["alto"],
  ][]) {
    if (midi(r.low) <= midi(lo) && midi(hi) <= midi(r.high))
      return { register, range: { low: r.low, high: r.high }, clef: r.clef };
  }
  return {
    register: "custom",
    range: { low: lo, high: hi },
    clef: midi(lo) >= 55 ? "treble" : "bass",
  };
}

const FINALS = new Set(["C", "D", "E", "F", "G", "A"]);

export function fixtureToScore(f: FirstSpeciesFixture): Score {
  if (!FINALS.has(f.final)) throw new RangeError(`${f.id}: unsupported final ${f.final}`);
  if (f.cfPosition !== "upper" && f.cfPosition !== "lower")
    throw new RangeError(`${f.id}: bad cfPosition`);
  const whole = rat(1);
  const line = (s: string, prefix: string, locked: boolean): MusicEvent[] =>
    s.split(" ").map((tok, i): MusicEvent => {
      const base = { id: `${prefix}${i + 1}`, onset: rat(i), duration: whole, locked };
      return tok === "_"
        ? { ...base, kind: "slot" }
        : { ...base, kind: "note", pitch: parsePitch(tok), tieToNext: false };
    });
  const voice = (id: string, role: Voice["role"], events: MusicEvent[]): Voice => ({
    id,
    name: role === "cantus" ? "Cantus" : "Counterpoint",
    role,
    ...fitRegister(events.flatMap((e) => (e.kind === "note" ? [e.pitch] : []))),
    editable: role !== "cantus",
    events,
  });
  const cantus = voice("cf", "cantus", line(f.cf, "cf", true));
  const cpt = voice("cpt", "counterpoint", line(f.cpt, "cpt", false));
  if (cantus.events.length !== cpt.events.length)
    throw new RangeError(`${f.id}: voices differ in length`);
  const stamp = "1970-01-01T00:00:00.000Z";
  return {
    schemaVersion: SCHEMA_VERSION,
    id: `fixture-${f.id}`,
    title: f.description,
    voices: f.cfPosition === "lower" ? [cpt, cantus] : [cantus, cpt],
    frame: { kind: "mode", final: f.final as Step, transposition: 0 },
    metre: { beats: 2, beatUnit: rat(1, 2) },
    tempi: [{ onset: ZERO, beatsPerMinute: 120, beatUnit: rat(1, 2) }],
    profile: { id: "strict-fux-2v", version: "1.0.0" },
    context: {
      exerciseId: f.id,
      type: "compose-counterpoint",
      species: 1,
      ratio: [1, 1],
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

export interface CantusFixture {
  id: string;
  description: string;
  final: string;
  cf: string;
}

/** A compose-cantus exercise: one editable cantus voice, "_" as a slot. */
export function cantusFixtureToScore(f: CantusFixture): Score {
  const base = fixtureToScore({
    id: f.id,
    description: f.description,
    final: f.final,
    cfPosition: "lower",
    cf: f.cf.replaceAll("_", "C4"),
    cpt: f.cf.replaceAll(/\S+/g, "_"),
  });
  const tokens = f.cf.split(" ");
  const cantus = base.voices.find((v) => v.role === "cantus") as Voice;
  const events: MusicEvent[] = cantus.events.map((e, i) =>
    tokens[i] === "_"
      ? { id: e.id, onset: e.onset, duration: e.duration, locked: false, kind: "slot" }
      : { ...e, locked: false },
  );
  return {
    ...base,
    voices: [{ ...cantus, editable: true, events }],
    context: {
      ...(base.context as NonNullable<Score["context"]>),
      type: "compose-cantus",
      ratio: [1, 1],
    },
  };
}

export interface SecondSpeciesFixture extends FirstSpeciesFixture {
  profile?: string;
  /** [3, 1]: a ternary 3:1 exercise (rulebook-second-species.md §8). */
  ratio?: [number, number];
}

/**
 * A 2:1 exercise from the second-species fixture format: bars separated by "|", each holding two
 * half notes or one whole note; "r" is the opening half rest and "_" a note not yet entered.
 */
export function secondFixtureToScore(f: SecondSpeciesFixture): Score {
  const cfTokens = f.cf.split(" ");
  const base = fixtureToScore({ ...f, cpt: cfTokens.map(() => "_").join(" ") });
  // 3:1 counts its half notes as thirds of the bar (model/ternary.ts)
  const per = f.ratio?.[0] === 3 ? 3 : 2;
  const events: MusicEvent[] = [];
  f.cpt.split("|").forEach((bar, i) => {
    const toks = bar.trim().split(/\s+/);
    toks.forEach((tok, beat) => {
      const base = {
        id: `cpt${i + 1}${toks.length === 1 ? "" : "abc"[beat]}`,
        onset: toks.length === 1 ? rat(i) : rat(per * i + beat, per),
        duration: toks.length === 1 ? rat(1) : rat(1, per),
        locked: false,
      };
      events.push(
        tok === "_"
          ? { ...base, kind: "slot" }
          : tok === "r"
            ? { ...base, kind: "rest" }
            : { ...base, kind: "note", pitch: parsePitch(tok), tieToNext: false },
      );
    });
  });
  const cpt = base.voices.find((v) => v.role === "counterpoint") as Voice;
  const voice: Voice = {
    ...cpt,
    ...fitRegister(events.flatMap((e) => (e.kind === "note" ? [e.pitch] : []))),
    events,
  };
  return {
    ...base,
    voices: base.voices.map((v) => (v.role === "counterpoint" ? voice : v)),
    profile: { id: f.profile ?? "strict-fux-2v", version: "1.0.0" },
    ...(per === 3
      ? { metre: TERNARY_METRE, tempi: [{ onset: ZERO, beatsPerMinute: 120, beatUnit: THIRD }] }
      : {}),
    context: {
      ...(base.context as NonNullable<Score["context"]>),
      species: 2,
      ratio: [per, 1],
    },
  };
}

/**
 * A 4:1 exercise from the third-species fixture format: bars separated by "|", each holding four
 * quarters, two half notes or one whole note; "r" is an opening quarter rest and "_" a note not
 * yet entered.
 */
export function thirdFixtureToScore(f: SecondSpeciesFixture): Score {
  const cfTokens = f.cf.split(" ");
  const base = fixtureToScore({ ...f, cpt: cfTokens.map(() => "_").join(" ") });
  const events: MusicEvent[] = [];
  f.cpt.split("|").forEach((bar, i) => {
    const toks = bar.trim().split(/\s+/);
    const per = toks.length === 1 ? 1 : toks.length === 2 ? 2 : 4;
    toks.forEach((tok, beat) => {
      const base = {
        id: `cpt${i + 1}${per === 1 ? "" : "abcd"[beat]}`,
        onset: rat(per * i + beat, per),
        duration: rat(1, per),
        locked: false,
      };
      events.push(
        tok === "_"
          ? { ...base, kind: "slot" }
          : tok === "r"
            ? { ...base, kind: "rest" }
            : { ...base, kind: "note", pitch: parsePitch(tok), tieToNext: false },
      );
    });
  });
  const cpt = base.voices.find((v) => v.role === "counterpoint") as Voice;
  const voice: Voice = {
    ...cpt,
    ...fitRegister(events.flatMap((e) => (e.kind === "note" ? [e.pitch] : []))),
    events,
  };
  return {
    ...base,
    voices: base.voices.map((v) => (v.role === "counterpoint" ? voice : v)),
    profile: { id: f.profile ?? "strict-fux-2v", version: "1.0.0" },
    context: {
      ...(base.context as NonNullable<Score["context"]>),
      species: 3,
      ratio: [4, 1],
    },
  };
}

/**
 * A syncopated exercise from the fourth-species fixture format: bars separated by "|", each
 * holding two half notes or one whole note; "r" is the opening half rest, "~" the previous note
 * tied over and "_" a note not yet entered. Returns null for a fixture the score model cannot
 * hold (a tie from nothing, or from a rest or empty slot).
 */
export function fourthFixtureToScore(f: SecondSpeciesFixture): Score | null {
  const cfTokens = f.cf.split(" ");
  const base = fixtureToScore({ ...f, cpt: cfTokens.map(() => "_").join(" ") });
  const events: MusicEvent[] = [];
  let ok = true;
  f.cpt.split("|").forEach((bar, i) => {
    const toks = bar.trim().split(/\s+/);
    const per = toks.length === 1 ? 1 : 2;
    toks.forEach((tok, beat) => {
      const base = {
        id: `cpt${i + 1}${per === 1 ? "" : "ab"[beat]}`,
        onset: rat(per * i + beat, per),
        duration: rat(1, per),
        locked: false,
      };
      if (tok === "~") {
        const prev = events[events.length - 1];
        if (prev?.kind !== "note") {
          ok = false;
          return;
        }
        events[events.length - 1] = { ...prev, tieToNext: true };
        events.push({ ...base, kind: "note", pitch: prev.pitch, tieToNext: false });
        return;
      }
      events.push(
        tok === "_"
          ? { ...base, kind: "slot" }
          : tok === "r"
            ? { ...base, kind: "rest" }
            : { ...base, kind: "note", pitch: parsePitch(tok), tieToNext: false },
      );
    });
  });
  if (!ok) return null;
  // a fragment shorter than the cantus: the bars still to write are empty
  for (let i = f.cpt.split("|").length; i < cfTokens.length; i++) {
    const last = i === cfTokens.length - 1 && !f.fragment;
    for (let beat = 0; beat < (last ? 1 : 2); beat++)
      events.push({
        id: `cpt${i + 1}${last ? "" : "ab"[beat]}`,
        onset: last ? rat(i) : rat(2 * i + beat, 2),
        duration: last ? rat(1) : rat(1, 2),
        locked: false,
        kind: "slot",
      });
  }
  const cpt = base.voices.find((v) => v.role === "counterpoint") as Voice;
  const voice: Voice = {
    ...cpt,
    ...fitRegister(events.flatMap((e) => (e.kind === "note" ? [e.pitch] : []))),
    events,
  };
  return {
    ...base,
    voices: base.voices.map((v) => (v.role === "counterpoint" ? voice : v)),
    profile: { id: f.profile ?? "strict-fux-2v", version: "1.0.0" },
    context: {
      ...(base.context as NonNullable<Score["context"]>),
      species: 4,
      ratio: [2, 1],
    },
  };
}

/** The fifth-species value tokens and their length in eighths of a bar. */
const VALUE5: Readonly<Record<string, number>> = { "1": 8, "2.": 6, "2": 4, "4": 2, "8": 1 };

/** The id of a fifth-species counterpoint event: its bar (1-based) and position in eighths. */
export const id5 = (bar: number, pos: number) => `cpt${bar + 1}p${pos}`;

/**
 * A florid exercise from the fifth-species fixture format: bars separated by "|", each holding
 * tokens "x/d", where x is a pitch, "r" (a rest), "~" (the previous note tied over) or "_" (a note
 * not yet entered), and d the value (1, 2., 2, 4 or 8). Bars still to write in a fragment are
 * empty half-note slots. Returns null for a fixture the score model cannot hold (a tie from
 * nothing, a value it does not know, or a bar that does not add up to a whole note).
 */
export function fifthFixtureToScore(f: SecondSpeciesFixture): Score | null {
  const cfTokens = f.cf.split(" ");
  const base = fixtureToScore({ ...f, cpt: cfTokens.map(() => "_").join(" ") });
  const events: MusicEvent[] = [];
  let ok = true;
  const bars = f.cpt.split("|");
  bars.forEach((bar, i) => {
    let pos = 0;
    for (const tok of bar.trim().split(/\s+/)) {
      const [x, d] = tok.split("/");
      const len = VALUE5[d ?? ""];
      if (!x || !len) {
        ok = false;
        return;
      }
      const base = {
        id: id5(i, pos),
        onset: rat(8 * i + pos, 8),
        duration: rat(len, 8),
        locked: false,
      };
      pos += len;
      if (x === "~") {
        const k = events.length - 1;
        const prev = events[k];
        if (prev?.kind !== "note") {
          ok = false;
          return;
        }
        events[k] = { ...prev, tieToNext: true };
        events.push({ ...base, kind: "note", pitch: prev.pitch, tieToNext: false });
        continue;
      }
      events.push(
        x === "_"
          ? { ...base, kind: "slot" }
          : x === "r"
            ? { ...base, kind: "rest" }
            : { ...base, kind: "note", pitch: parsePitch(x), tieToNext: false },
      );
    }
    if (pos !== 8) ok = false;
  });
  if (!ok) return null;
  for (let i = bars.length; i < cfTokens.length; i++) {
    const last = i === cfTokens.length - 1 && !f.fragment;
    for (const pos of last ? [0] : [0, 4])
      events.push({
        id: id5(i, pos),
        onset: rat(8 * i + pos, 8),
        duration: last ? rat(1) : rat(1, 2),
        locked: false,
        kind: "slot",
      });
  }
  const cpt = base.voices.find((v) => v.role === "counterpoint") as Voice;
  const voice: Voice = {
    ...cpt,
    ...fitRegister(events.flatMap((e) => (e.kind === "note" ? [e.pitch] : []))),
    events,
  };
  const context = { ...(base.context as NonNullable<Score["context"]>), species: 5 as const };
  delete context.ratio;
  return {
    ...base,
    voices: base.voices.map((v) => (v.role === "counterpoint" ? voice : v)),
    profile: { id: f.profile ?? "strict-fux-2v", version: "1.0.0" },
    context,
  };
}
