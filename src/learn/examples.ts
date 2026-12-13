/**
 * Turns lesson examples and drill questions into ordinary scores, so the Learn section uses the
 * same engraving and playback as the workspace. Every note is locked. A voice is one whole note
 * per bar, or, with bar lines ("r A4 | D5 C5 | D5"), one, two or four notes per bar as in second
 * and third species, where "r" is an opening rest. A third-species counterpoint of a single bar
 * needs no bar line ("A4 G4 A4 B4"). A fifth-species voice gives each note its value
 * ("r/2 A4/2 | ~/4 B4/8 C5/8 D5/2"), "~" being the note before tied over.
 */
import { fitRegister } from "../model/fixtureLoader";
import { SCHEMA_VERSION, type MusicEvent, type Score, type Voice } from "../model/types";
import { interval, melodic, type Interval } from "../music/intervals";
import { parsePitch, type Pitch } from "../music/pitch";
import { rat, ZERO } from "../music/rational";
import type { Example, ExampleVoice } from "./content";
import { TERNARY_METRE, THIRD } from "../model/ternary";
import { tonalFixtureToScore } from "../model/tonalLoader";
import { dividedFixtureToScore } from "../model/dividedLoader";
import { mixedFixtureToScore, rhythmFixtureToScore } from "../model/rhythmLoader";
import { melodyFromFixture } from "../model/melodyLoader";
import { kennan3FixtureToScore } from "../model/kennan3Loader";
import { threeFixtureToScore } from "../model/threeLoader";
import { combinedFixtureToScore, fourFixtureToScore } from "../model/fourLoader";

const STAMP = "1970-01-01T00:00:00.000Z";
const VALUE5: Record<string, number> = { "1": 8, "2.": 6, "2": 4, "4": 2, "8": 1 };

/**
 * The bars of a voice: each one token (a whole note), two (half notes) or four (quarters), "r"
 * being a rest. `oneBar`: without bar lines, all the tokens make one bar.
 */
export const barsOf = (notes: string, oneBar = false): string[][] =>
  oneBar && !notes.includes("|")
    ? [notes.trim().split(/\s+/)]
    : notes.includes("|")
      ? notes.split("|").map((b) => b.trim().split(/\s+/))
      : notes
          .trim()
          .split(/\s+/)
          .map((t) => [t]);

/** Does this voice divide its bars (second species)? */
export const isDivided = (v: ExampleVoice): boolean => barsOf(v.notes).some((b) => b.length > 1);

function voiceFrom(
  v: ExampleVoice,
  i: number,
  count: number,
  cantusIndex: number,
  oneBar: boolean,
): Voice {
  const events: MusicEvent[] = [];
  const florid = v.notes.includes("/");
  barsOf(v.notes, oneBar).forEach((bar, b) => {
    // fifth species: "x/d" tokens, d the value (1, 2., 2, 4 or 8)
    if (florid) {
      let pos = 0;
      for (const t of bar) {
        const [tok = "", d = ""] = t.split("/");
        const len = VALUE5[d];
        if (!len) throw new RangeError(`bar ${b + 1}: unknown value ${t}`);
        const base = {
          id: `v${i}-${events.length}`,
          onset: rat(8 * b + pos, 8),
          duration: rat(len, 8),
          locked: true,
        };
        pos += len;
        if (tok === "~") {
          const prev = events[events.length - 1];
          if (prev?.kind !== "note") throw new RangeError(`bar ${b + 1} ties from nothing`);
          events[events.length - 1] = { ...prev, tieToNext: true };
          events.push({ ...base, kind: "note", pitch: prev.pitch, tieToNext: false });
        } else
          events.push(
            tok === "r"
              ? { ...base, kind: "rest" }
              : { ...base, kind: "note", pitch: parsePitch(tok), tieToNext: false },
          );
      }
      if (pos !== 8) throw new RangeError(`bar ${b + 1} holds ${pos} eighths, not 8`);
      return;
    }
    const per = bar.length;
    // three is 3:1, counted in thirds of the bar (model/ternary.ts)
    if (per !== 1 && per !== 2 && per !== 3 && per !== 4)
      throw new RangeError(`bar ${b + 1} holds ${per} notes, not one, two, three or four`);
    bar.forEach((tok, k) => {
      const base = {
        id: `v${i}-${events.length}`,
        onset: rat(per * b + k, per),
        duration: rat(1, per),
        locked: true,
      };
      // fourth species: "~" is the note before, tied over
      if (tok === "~") {
        const prev = events[events.length - 1];
        if (prev?.kind !== "note") throw new RangeError(`bar ${b + 1} ties from nothing`);
        events[events.length - 1] = { ...prev, tieToNext: true };
        events.push({ ...base, kind: "note", pitch: prev.pitch, tieToNext: false });
        return;
      }
      events.push(
        tok === "r"
          ? { ...base, kind: "rest" }
          : { ...base, kind: "note", pitch: parsePitch(tok), tieToNext: false },
      );
    });
  });
  const pitches = events.flatMap((e) => (e.kind === "note" ? [e.pitch] : []));
  const fit = fitRegister(pitches);
  return {
    id: `v${i}`,
    name: v.name ?? (count === 1 ? "Voice" : i === 0 ? "Upper voice" : "Lower voice"),
    // two voices read as counterpoint against cantus, so the score can label the intervals
    role: count === 2 ? (i === cantusIndex ? "cantus" : "counterpoint") : "free",
    ...fit,
    clef: v.clef ?? fit.clef,
    editable: false,
    events,
  };
}

/**
 * A read-only score for an example: top voice first. `cantus` names the cantus voice when the
 * example says so (a third-species counterpoint of one bar needs it); otherwise the divided voice
 * is the counterpoint, or the lower voice is the cantus.
 */
export function exampleScore(
  id: string,
  voices: ExampleVoice[],
  title = "",
  cantus?: "upper" | "lower",
  quarters = false,
): Score {
  const divided = voices.findIndex(isDivided);
  const cantusIndex = cantus ? (cantus === "upper" ? 0 : 1) : divided < 0 ? 1 : 1 - divided;
  const oneBar = (i: number) => quarters && i !== cantusIndex;
  const vs = voices.map((v, i) => voiceFrom(v, i, voices.length, cantusIndex, oneBar(i)));
  const bars = barsOf(voices[0]?.notes ?? "", oneBar(0)).length;
  if (voices.some((v, i) => barsOf(v.notes, oneBar(i)).length !== bars))
    throw new RangeError(`${id}: voices differ in length`);
  // three plain notes in a bar is 3:1; a fifth-species bar ("x/d" values) of three notes is not
  const ternary = voices.some(
    (v, i) => !v.notes.includes("/") && barsOf(v.notes, oneBar(i)).some((b) => b.length === 3),
  );
  return {
    schemaVersion: SCHEMA_VERSION,
    id: `learn-${id}`,
    title,
    voices: vs,
    frame: { kind: "mode", final: "C", transposition: 0 },
    ...(ternary
      ? {
          metre: TERNARY_METRE,
          tempi: [{ onset: ZERO, beatsPerMinute: 120, beatUnit: THIRD }],
        }
      : {
          metre: { beats: 2, beatUnit: rat(1, 2) },
          tempi: [{ onset: ZERO, beatsPerMinute: 120, beatUnit: rat(1, 2) }],
        }),
    profile: { id: "strict-fux-2v", version: "1.0.0" },
    createdAt: STAMP,
    modifiedAt: STAMP,
  };
}

/** A Course B example: two voices in a key, one note per beat (or `ratio`), every note locked. */
export function tonalExampleScore(ex: Example): Score {
  const t = ex.tonal;
  if (!t) throw new RangeError(`${ex.id} is not a tonal example`);
  const [upper = "", lower = ""] = ex.voices.map((v) => v.notes);
  const score = t.melody
    ? melodyFromFixture({ id: ex.id, title: ex.caption, key: t.key, metre: t.metre, melody: upper })
    : t.figures
      ? mixedFixtureToScore({
          id: ex.id,
          description: ex.caption,
          key: t.key,
          metre: t.metre,
          cfPosition: t.cantus,
          cf: t.cantus === "upper" ? upper : lower,
          cpt: t.cantus === "upper" ? lower : upper,
          fragment: t.fragment ?? false,
        })
      : t.rhythm
        ? rhythmFixtureToScore({
            id: ex.id,
            description: ex.caption,
            key: t.key,
            metre: t.metre,
            ratio: t.ratio ?? 2,
            cfPosition: t.cantus,
            cf: t.cantus === "upper" ? upper : lower,
            cpt: t.cantus === "upper" ? lower : upper,
            fragment: t.fragment ?? false,
          })
        : t.divided
          ? dividedFixtureToScore({
              id: ex.id,
              description: ex.caption,
              key: t.key,
              metre: t.metre,
              pulse: t.divided.pulse,
              basis: { upper: t.divided.upper, lower: t.divided.lower },
              cfPosition: t.cantus,
              upper,
              lower,
              fragment: t.fragment ?? false,
            })
          : tonalFixtureToScore({
              id: ex.id,
              description: ex.caption,
              key: t.key,
              metre: t.metre,
              cfPosition: t.cantus,
              cf: t.cantus === "upper" ? upper : lower,
              cpt: t.cantus === "upper" ? lower : upper,
              ...(t.pins ? { harmony: t.pins } : {}),
              fragment: t.fragment ?? false,
              ...(t.ratio ? { ratio: t.ratio } : {}),
              ...(t.sync ? { sync: true } : {}),
              ...(t.chromatic ? { chromatic: true } : {}),
              ...(t.keys ? { keys: t.keys } : {}),
              ...(t.phrases ? { phrases: t.phrases } : {}),
            });
  return {
    ...score,
    id: `learn-${ex.id}`,
    ...(t.sequence && score.context
      ? {
          context: {
            ...score.context,
            sequence: { kind: "complete" as const, statementBeats: t.sequence },
          },
        }
      : {}),
    voices: score.voices.map((v, i) => ({
      ...v,
      name: ex.voices[i]?.name ?? v.name,
      editable: false,
      events: v.events.map((e) => ({ ...e, locked: true })),
    })),
  };
}

/** A three-voice example, every note locked. */
export function threeExampleScore(ex: Example): Score {
  const t = ex.three;
  if (!t) throw new RangeError(`${ex.id} is not a three-voice example`);
  const [upper = "", middle = "", lower = ""] = ex.voices.map((v) => v.notes);
  const k = t.kennan;
  const score = k
    ? kennan3FixtureToScore({
        id: ex.id,
        description: ex.caption,
        key: t.key ?? "C major",
        metre: t.metre ?? "4/4",
        kind: k.kind,
        pulse: k.pulse,
        cf: t.cantus,
        ...(k.basis ? { basis: k.basis, basis_cf: t.cantus } : {}),
        ...(k.numerals ? { harmony: k.numerals } : {}),
        ...(k.edit ? { edit: k.edit } : {}),
        voices: { upper, middle, lower },
        ...(t.fragment ? { fragment: true } : {}),
      })
    : threeFixtureToScore({
        id: ex.id,
        description: ex.caption,
        profile: t.profile,
        ...(t.final ? { final: t.final } : {}),
        ...(t.key ? { key: t.key, metre: t.metre ?? "4/4" } : {}),
        cf: t.cantus,
        voices: { upper, middle, lower },
        ...(t.pins ? { harmony: t.pins } : {}),
        ...(t.fragment ? { fragment: true } : {}),
        ...(t.species ? { species: t.species } : {}),
      });
  return {
    ...score,
    id: `learn-${ex.id}`,
    voices: score.voices.map((v, i) => ({
      ...v,
      name: ex.voices[i]?.name ?? v.name,
      clef: ex.voices[i]?.clef ?? (i === 0 ? "treble" : i === 1 ? v.clef : "bass"),
      editable: false,
      events: v.events.map((e) => ({ ...e, locked: true })),
    })),
  };
}

/** A four-voice example, every note locked. */
export function fourExampleScore(ex: Example): Score {
  const t = ex.four;
  if (!t) throw new RangeError(`${ex.id} is not a four-voice example`);
  const [soprano = "", alto = "", tenor = "", bass = ""] = ex.voices.map((v) => v.notes);
  const base = {
    id: ex.id,
    description: ex.caption,
    profile: t.profile,
    final: t.final,
    cf: t.cantus,
    voices: { soprano, alto, tenor, bass },
    ...(t.fragment ? { fragment: true } : {}),
  };
  const score =
    t.halves && t.quarters && t.moving
      ? combinedFixtureToScore({
          ...base,
          species: { [t.halves]: 2, [t.quarters]: 3, [t.moving]: 4 },
        })
      : fourFixtureToScore({
          ...base,
          species: t.species ?? 1,
          ...(t.moving ? { moving: t.moving } : {}),
        });
  return {
    ...score,
    id: `learn-${ex.id}`,
    voices: score.voices.map((v, i) => ({
      ...v,
      name: ex.voices[i]?.name ?? v.name,
      clef: ex.voices[i]?.clef ?? v.clef,
      editable: false,
      events: v.events.map((e) => ({ ...e, locked: true })),
    })),
  };
}

export const scoreOfExample = (ex: Example): Score =>
  ex.four
    ? fourExampleScore(ex)
    : ex.three
      ? threeExampleScore(ex)
      : ex.tonal
        ? tonalExampleScore(ex)
        : exampleScore(ex.id, ex.voices, ex.caption, ex.duo?.cantus, ex.duo?.species === 3);

const notesOf = (v: ExampleVoice): Pitch[] => v.notes.trim().split(/\s+/).map(parsePitch);

/** The intervals an example shows: per bar for two voices, per move for one (whole notes only). */
export function exampleIntervals(ex: Example): Interval[] {
  if (ex.voices.some(isDivided)) throw new RangeError(`${ex.id}: intervals need whole notes`);
  const [first, second] = ex.voices.map(notesOf);
  if (!first) return [];
  if (!second) return first.slice(1).map((p, k) => melodic(first[k] as Pitch, p));
  return first.flatMap((p, k) => {
    const lo = second[k];
    return lo ? [interval(p, lo)] : [];
  });
}
