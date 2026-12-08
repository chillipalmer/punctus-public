/**
 * Starter exercises for the editor until the library arrives (M7): historical cantus first,
 * then Punctus's own (mvp-plan.md §2.1). Each can be set above or below.
 */
import { fixtureToScore, id5, REGISTER_RANGES } from "../model/fixtureLoader";
import { rat } from "../music/rational";
import type { MusicEvent } from "../model/types";
import { dia, midi, parsePitch, type Pitch } from "../music/pitch";
import type { Clef, Score } from "../model/types";
import { TERNARY_METRE, THIRD } from "../model/ternary";

export interface Starter {
  id: string;
  name: string;
  final: string;
  cf: string;
  /** Where the cantus comes from (shown with the exercise). */
  source: string;
}

export const STARTERS: Starter[] = [
  {
    id: "fux-d",
    name: "Fux, D mode",
    final: "D",
    cf: "D4 F4 E4 D4 G4 F4 A4 G4 F4 E4 D4",
    source: "Fux, Gradus ad Parnassum (1725), p.47",
  },
  {
    id: "fux-a",
    name: "Fux, A mode",
    final: "A",
    cf: "A3 C4 B3 D4 C4 E4 F4 E4 D4 C4 B3 A3",
    source: "Fux, Gradus ad Parnassum (1725), p.55",
  },
  {
    id: "cherubini-c",
    name: "Cherubini, C mode",
    final: "C",
    cf: "C4 D4 F4 E4 G4 F4 E4 D4 C4",
    source: "Cherubini, Treatise (Eng. tr.), Ex.113 p.37 (an octave higher)",
  },
  {
    id: "cf1",
    name: "Punctus CF1, D mode",
    final: "D",
    cf: "D4 F4 E4 G4 F4 A4 G4 F4 E4 D4",
    source: "Original",
  },
];

export type Position = "above" | "below";

/** Bottom line of each modern clef, as sounding pitch (treble-8vb sounds an octave lower). */
const BOTTOM_LINE: [Clef, Pitch][] = [
  ["treble", parsePitch("E4")],
  ["treble-8vb", parsePitch("E3")],
  ["bass", parsePitch("G2")],
];

/** The modern clef that needs the fewest ledger lines for these notes (ties keep the earlier one). */
export function clefFor(pitches: Pitch[]): Clef {
  const ledgers = (bottom: Pitch) =>
    pitches.reduce((n, p) => {
      const step = dia(p) - dia(bottom); // 0 = bottom line, 8 = top line
      return n + Math.max(0, Math.ceil((-step - 1) / 2), Math.ceil((step - 9) / 2));
    }, 0);
  return BOTTOM_LINE.reduce((best, c) => (ledgers(c[1]) < ledgers(best[1]) ? c : best))[0];
}

export function starterScore(s: Starter, position: Position): Score {
  const blanks = s.cf
    .split(" ")
    .map(() => "_")
    .join(" ");
  const score = fixtureToScore({
    id: `${s.id}-${position}`,
    description: `Counterpoint ${position}, ${s.name}`,
    final: s.final,
    cfPosition: position === "above" ? "lower" : "upper",
    cf: s.cf,
    cpt: blanks,
  });
  // the counterpoint gets a vocal register on the right side of the cantus (Jeppesen p.110)
  const cantus = score.voices.find((v) => v.role === "cantus");
  const low = cantus
    ? Math.min(...cantus.events.flatMap((e) => (e.kind === "note" ? [midi(e.pitch)] : [])))
    : 60;
  const register = position === "above" ? "soprano" : low >= 60 ? "tenor" : "bass";
  const r = REGISTER_RANGES[register];
  return {
    ...score,
    voices: score.voices.map((v) =>
      v.role === "counterpoint"
        ? { ...v, register, clef: r.clef, range: { low: r.low, high: r.high } }
        : v,
    ),
    context: {
      ...(score.context as NonNullable<Score["context"]>),
      instructions: {
        text: `Write one whole note in each bar ${position} the cantus. Begin and end on a perfect consonance; the cantus is fixed.`,
      },
      provenance: { origin: "curated", sourceCitation: s.source },
    },
  };
}

/** A counterpoint exercise above or below a cantus (the name used from M7 on). */
export const counterpointExercise = starterScore;

/**
 * A second-species (2:1) exercise on the same cantus (rulebook-second-species.md T2.BAR): two
 * half notes against each cantus note, starting with the half rest Fux and S&S prefer (the
 * student can turn it into a note), and one whole note in the last bar.
 */
export function secondSpeciesExercise(s: Starter, position: Position): Score {
  const first = starterScore(s, position);
  const n = s.cf.split(" ").length;
  const events: MusicEvent[] = [];
  for (let i = 0; i < n; i++) {
    if (i === n - 1) {
      events.push({
        id: `cpt${i + 1}`,
        onset: rat(i),
        duration: rat(1),
        locked: false,
        kind: "slot",
      });
      continue;
    }
    for (const beat of [0, 1]) {
      const base = {
        id: `cpt${i + 1}${beat === 0 ? "a" : "b"}`,
        onset: rat(2 * i + beat, 2),
        duration: rat(1, 2),
        locked: false,
      };
      events.push(i === 0 && beat === 0 ? { ...base, kind: "rest" } : { ...base, kind: "slot" });
    }
  }
  return {
    ...first,
    id: `${s.id}-${position}-2`,
    title: `Second species ${position}, ${s.name}`,
    voices: first.voices.map((v) => (v.role === "counterpoint" ? { ...v, events } : v)),
    context: {
      ...(first.context as NonNullable<Score["context"]>),
      species: 2,
      ratio: [2, 1],
      instructions: {
        text: `Write two half notes in each bar ${position} the cantus, and one whole note in the last bar. Every downbeat is consonant; a dissonance on the second half must pass by step. You may begin after a half rest (press R on the first half to switch it).`,
      },
    },
  };
}

/**
 * A ternary 3:1 exercise on the same cantus (rulebook-second-species.md §8): three half notes
 * against each dotted-whole cantus note, starting with the half rest S&S allow (p.77; the student
 * can turn it into a note), and one dotted whole note in the last bar. Time is counted in bars
 * (model/ternary.ts), so each half note lasts a third.
 */
export function ternaryExercise(s: Starter, position: Position): Score {
  const first = starterScore(s, position);
  const n = s.cf.split(" ").length;
  const events: MusicEvent[] = [];
  for (let i = 0; i < n; i++) {
    if (i === n - 1) {
      events.push({
        id: `cpt${i + 1}`,
        onset: rat(i),
        duration: rat(1),
        locked: false,
        kind: "slot",
      });
      continue;
    }
    for (const beat of [0, 1, 2]) {
      const base = {
        id: `cpt${i + 1}${"abc"[beat]}`,
        onset: rat(3 * i + beat, 3),
        duration: THIRD,
        locked: false,
      };
      events.push(i === 0 && beat === 0 ? { ...base, kind: "rest" } : { ...base, kind: "slot" });
    }
  }
  return {
    ...first,
    id: `${s.id}-${position}-2t`,
    title: `3:1 ${position}, ${s.name}`,
    voices: first.voices.map((v) => (v.role === "counterpoint" ? { ...v, events } : v)),
    metre: TERNARY_METRE,
    tempi: [{ onset: rat(0), beatsPerMinute: 120, beatUnit: THIRD }],
    context: {
      ...(first.context as NonNullable<Score["context"]>),
      species: 2,
      ratio: [3, 1],
      instructions: {
        text: `Write three half notes in each bar ${position} the cantus (3/2 time), and one dotted whole note in the last bar. Every downbeat is consonant; the middle note may be a dissonance only as a passing note, moving by step from one consonance to the next (Fux's "ternary time"). You may begin after a half rest (press R on the first note to switch it).`,
      },
    },
  };
}

/**
 * A third-species (4:1) exercise on the same cantus (rulebook-third-species.md T3.BAR): four
 * quarters against each cantus note, starting with the quarter rest Fux and S&S show (the student
 * can turn it into a note), and one whole note in the last bar.
 */
export function thirdSpeciesExercise(s: Starter, position: Position): Score {
  const first = starterScore(s, position);
  const n = s.cf.split(" ").length;
  const events: MusicEvent[] = [];
  for (let i = 0; i < n; i++) {
    if (i === n - 1) {
      events.push({
        id: `cpt${i + 1}`,
        onset: rat(i),
        duration: rat(1),
        locked: false,
        kind: "slot",
      });
      continue;
    }
    for (const beat of [0, 1, 2, 3]) {
      const base = {
        id: `cpt${i + 1}${"abcd"[beat]}`,
        onset: rat(4 * i + beat, 4),
        duration: rat(1, 4),
        locked: false,
      };
      events.push(i === 0 && beat === 0 ? { ...base, kind: "rest" } : { ...base, kind: "slot" });
    }
  }
  return {
    ...first,
    id: `${s.id}-${position}-3`,
    title: `Third species ${position}, ${s.name}`,
    voices: first.voices.map((v) => (v.role === "counterpoint" ? { ...v, events } : v)),
    context: {
      ...(first.context as NonNullable<Score["context"]>),
      species: 3,
      ratio: [4, 1],
      instructions: {
        text: `Write four quarter notes in each bar ${position} the cantus, and one whole note in the last bar. Every downbeat is consonant; a dissonance on another quarter must move by step (the cambiata is the one exception). You may begin after a quarter rest (press R on the first quarter to switch it).`,
      },
    },
  };
}

/**
 * A fourth-species (syncopation) exercise on the same cantus (rulebook-fourth-species.md
 * T4.BAR): two half notes against each cantus note, the second tied over into the next bar,
 * starting with the half rest the sources show, and one whole note in the last bar. The editor
 * ties each second half over as it is entered.
 */
export function fourthSpeciesExercise(s: Starter, position: Position): Score {
  const second = secondSpeciesExercise(s, position);
  return {
    ...second,
    id: `${s.id}-${position}-4`,
    title: `Fourth species ${position}, ${s.name}`,
    context: {
      ...(second.context as NonNullable<Score["context"]>),
      species: 4,
      ratio: [2, 1],
      instructions: {
        text: `Write a syncopated line ${position} the cantus: each second half is tied over into the next bar, and one whole note ends the exercise. A tied note that clashes with the new cantus note is a suspension: it must step down to a consonance. Enter the second halves; each is tied over for you (press T to break or restore a tie, R for the opening rest).`,
      },
    },
  };
}

/**
 * A fifth-species (florid) exercise on the same cantus (rulebook-fifth-species.md T5.VALUES):
 * each bar starts as two empty half notes, the first a half rest as the sources begin, and one
 * whole note ends the exercise. The student changes values with the number keys.
 */
export function fifthSpeciesExercise(s: Starter, position: Position): Score {
  const second = secondSpeciesExercise(s, position);
  const events: MusicEvent[] = (
    second.voices.find((v) => v.role === "counterpoint")?.events ?? []
  ).map((e) => {
    const eighths = (e.onset.n * 8) / e.onset.d;
    return { ...e, id: id5(Math.floor(eighths / 8), eighths % 8) };
  });
  const context = { ...(second.context as NonNullable<Score["context"]>), species: 5 as const };
  delete context.ratio;
  return {
    ...second,
    id: `${s.id}-${position}-5`,
    title: `Fifth species ${position}, ${s.name}`,
    voices: second.voices.map((v) => (v.role === "counterpoint" ? { ...v, events } : v)),
    context: {
      ...context,
      instructions: {
        text: `Write a florid line ${position} the cantus, mixing the values of the earlier species: halves, quarters, a pair of eighths on a weak quarter, a dotted half, and halves tied over the bar line into suspensions. End on a whole note. Select a note and press 2 (half), 4 (quarter), 8 (eighth), . (dotted half) or 1 (whole) to change its value; T ties it to the next note, R makes the opening a rest.`,
      },
    },
  };
}

/** The usual exercise of a species on this cantus and side; `ternary` makes species 2 a 3:1. */
export function speciesExercise(
  s: Starter,
  position: Position,
  species: 1 | 2 | 3 | 4 | 5,
  ternary = false,
): Score {
  if (species === 2 && ternary) return ternaryExercise(s, position);
  return species === 5
    ? fifthSpeciesExercise(s, position)
    : species === 4
      ? fourthSpeciesExercise(s, position)
      : species === 3
        ? thirdSpeciesExercise(s, position)
        : species === 2
          ? secondSpeciesExercise(s, position)
          : counterpointExercise(s, position);
}
