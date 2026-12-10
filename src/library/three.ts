/**
 * Three-voice exercises, note against note (rulebook-three-voice.md §8): a cantus in one voice
 * and two voices to write. Modal exercises use the library's modal cantus, in the upper, middle
 * or lower voice, judged by Fux's rules (fux-literal) or the strict ones; Fux's own settings
 * (Gradus Part II, Figs.101-119) are their model solutions. Tonal exercises use the metred cantus
 * of the tonal stage (kennan.ts), the cantus on top when it is a soprano and at the bottom when
 * it is a bass, judged by Kennan's rules (ch.11).
 */
import { midi, parsePitch, type Pitch } from "../music/pitch";
import { rat, ZERO, type Rational } from "../music/rational";
import { parseKey } from "../counterpoint/tonal/key";
import { judgesThree, type Voice3 } from "../counterpoint/three/params";
import { PROFILES } from "../counterpoint/profiles";
import { isTonalProfile } from "./kennan";
import { clefFor } from "./exercises";
import { beatTimes, parseMetre } from "../model/tonalLoader";
import { PART_LABEL, PARTS } from "../model/threeLoader";
import { SCHEMA_VERSION, type MusicEvent, type Score, type Voice } from "../model/types";
import type { CantusEntry } from "./cantus";
import { threeModelFor } from "./models";

/** Where each written part may go (Kennan p.159 Ex.22; Fux's own settings stay inside them). */
export const PART_RANGES: Readonly<Record<Voice3, { low: string; high: string }>> = {
  upper: { low: "C4", high: "A5" },
  middle: { low: "F3", high: "E5" },
  lower: { low: "E2", high: "C4" },
};

/** "Cantus on top", for the picker. */
export const CANTUS_AT: Record<Voice3, string> = {
  upper: "Cantus on top",
  middle: "Cantus in the middle",
  lower: "Cantus at the bottom",
};

const mid = (r: { low: string; high: string }) =>
  (midi(parsePitch(r.low)) + midi(parsePitch(r.high))) / 2;

/** The cantus moved by octaves to sit best in its part: every note inside, nearest the middle. */
export function placeCantus(notes: readonly Pitch[], part: Voice3): Pitch[] {
  const r = PART_RANGES[part];
  const lo = midi(parsePitch(r.low));
  const hi = midi(parsePitch(r.high));
  const mean = notes.reduce((s, x) => s + midi(x), 0) / notes.length;
  let best = 0;
  let bestKey: [number, number] = [-1, 0];
  for (let k = -2; k <= 2; k++) {
    const inside = notes.filter((x) => midi(x) + 12 * k >= lo && midi(x) + 12 * k <= hi).length;
    const key: [number, number] = [inside, -Math.abs(mean + 12 * k - mid(r))];
    if (key[0] > bestKey[0] || (key[0] === bestKey[0] && key[1] > bestKey[1])) {
      best = k;
      bestKey = key;
    }
  }
  return notes.map((x) => ({ ...x, octave: x.octave + best }));
}

/**
 * The parts a cantus is offered in, under a profile: where Punctus keeps an answer or Fux wrote
 * a setting (an exercise must be solvable).
 */
export function threeOffered(e: CantusEntry, profileId: string | undefined): Voice3[] {
  return threeParts(e, profileId).filter(
    (p) => THREE_ANSWERS[threeId(e.id, p)] !== undefined || threeModelFor(e.id, p) !== null,
  );
}

/** The answer Punctus keeps for a three-voice exercise, written into it. */
export function threeAnswer(score: Score): Score | null {
  const kept = THREE_ANSWERS[score.context?.exerciseId ?? ""];
  if (!kept) return null;
  return {
    ...score,
    voices: score.voices.map((v, i) => {
      const line = kept[PARTS[i] as Voice3];
      if (!line) return v;
      const ps = line.split(" ").map(parsePitch);
      return {
        ...v,
        events: v.events.map((e, k): MusicEvent => ({
          id: e.id,
          onset: e.onset,
          duration: e.duration,
          locked: e.locked,
          kind: "note",
          pitch: ps[k] as Pitch,
          tieToNext: false,
        })),
      };
    }),
  };
}

/** The parts a cantus may take in three voices under a profile. */
export function threeParts(e: CantusEntry, profileId: string | undefined): Voice3[] {
  if (!profileId || !judgesThree(profileId)) return [];
  if (isTonalProfile(profileId)) {
    if (!e.metre) return [];
    // a cantus that ends 2-1 or 7-1 is a soprano; one that ends 5-1 a bass (kennan.ts)
    return [(e.kennan?.[0] ?? "above") === "below" ? "upper" : "lower"];
  }
  return e.style === "modal" ? [...PARTS] : [];
}

/** The exercise's id: the cantus, three voices, and where the cantus is. */
export const threeId = (cantusId: string, part: Voice3) => `${cantusId}-3v-${part}`;

/** A three-voice exercise on a cantus, with the cantus in `part`. */
export function threeVoiceExercise(e: CantusEntry, part: Voice3, profileId: string): Score {
  const tonal = isTonalProfile(profileId);
  const cfBars = (e.cf.includes("|") ? e.cf.split("|") : [e.cf]).map((b) =>
    b.trim().split(/\s+/).filter(Boolean),
  );
  const raw = cfBars.flat().map(parsePitch);
  const cf = tonal ? raw : placeCantus(raw, part);
  const shape = tonal ? cfBars.map((b) => b.length) : raw.map(() => 1);
  const metre = tonal && e.metre ? parseMetre(e.metre) : { beats: 2, beatUnit: rat(1, 2) };
  if (tonal && (shape[0] ?? 0) < metre.beats) metre.pickup = rat(shape[0] ?? 0, metre.beats);
  const times: { onset: Rational; duration: Rational }[] = tonal
    ? beatTimes(shape, metre.beats)
    : cf.map((_, i) => ({ onset: rat(i), duration: rat(1) }));
  const voices = PARTS.map((v): Voice => {
    const cantus = v === part;
    const r = PART_RANGES[v];
    const range = cantus
      ? {
          low: cf.reduce((a, b) => (midi(b) < midi(a) ? b : a)),
          high: cf.reduce((a, b) => (midi(b) > midi(a) ? b : a)),
        }
      : { low: parsePitch(r.low), high: parsePitch(r.high) };
    const events = times.map((t, i): MusicEvent =>
      cantus
        ? {
            id: `${v[0]}${i + 1}`,
            ...t,
            locked: true,
            kind: "note",
            pitch: cf[i] as Pitch,
            tieToNext: false,
          }
        : { id: `${v[0]}${i + 1}`, ...t, locked: false, kind: "slot" },
    );
    return {
      id: v,
      name: cantus ? "Cantus" : PART_LABEL[v],
      role: cantus ? "cantus" : "counterpoint",
      register: v === "upper" ? "soprano" : v === "middle" ? "alto" : "bass",
      range,
      clef: cantus ? clefFor(cf) : v === "upper" ? "treble" : v === "lower" ? "bass" : "treble-8vb",
      editable: !cantus,
      events,
    };
  });
  const others = PARTS.filter((v) => v !== part).map((v) => PART_LABEL[v].toLowerCase());
  const stamp = new Date(0).toISOString();
  return {
    schemaVersion: SCHEMA_VERSION,
    id: threeId(e.id, part),
    title: `Three voices, ${CANTUS_AT[part].toLowerCase()}, ${e.name}`,
    voices,
    frame: tonal && e.key ? parseKey(e.key) : { kind: "mode", final: e.final, transposition: 0 },
    metre,
    tempi: [{ onset: ZERO, beatsPerMinute: tonal ? 72 : 120, beatUnit: metre.beatUnit }],
    profile: { id: profileId, version: PROFILES[profileId]?.version ?? "" },
    context: {
      exerciseId: threeId(e.id, part),
      type: "compose-counterpoint",
      species: 1,
      ratio: [1, 1],
      cantusVoiceId: part,
      fragment: false,
      practiceMode: "guided",
      instructions: {
        text: tonal
          ? `Write the ${others.join(" and the ")}, one note against each cantus note. Every beat implies a chord of the key: keep its root and third, double the root by preference, and end with V–I. Press V to move to the other voice.`
          : `Write the ${others.join(" and the ")}, one whole note against each cantus note. Use full triads where you can, begin and end on the final in the lowest voice, and let two of the voices close by step onto the final. Press V to move to the other voice.`,
      },
      provenance: { origin: "curated", sourceCitation: e.source },
    },
    createdAt: stamp,
    modifiedAt: stamp,
  };
}

/**
 * Answers Punctus keeps for each three-voice exercise (found by three/solve.ts over many seeds,
 * the cleanest and smoothest kept; src/library/three.test.ts checks each is free of errors and
 * warnings). The solutions panel lists them beside the ones the solver finds on the spot.
 * An exercise with neither a kept answer nor a model of Fux's is not offered.
 */
export const THREE_ANSWERS: Readonly<Record<string, Partial<Record<Voice3, string>>>> = {
  "fux-d-3v-upper": {
    middle: "A3 C4 B3 A3 B3 D4 E4 D4 A3 A3 A3",
    lower: "D3 A3 G3 F3 E3 F3 C3 B2 D3 C#3 D3",
  },
  "fux-d-3v-middle": {
    upper: "D5 Bb4 A4 G4 C5 Bb4 C5 D5 A4 E5 A4",
    lower: "D3 D3 C3 B2 E3 D3 C3 B2 D3 C#3 D3",
  },
  "fux-d-3v-lower": {
    upper: "F5 D5 C5 D5 E5 D5 C5 B4 D5 C#5 D5",
    middle: "F4 A4 G4 A4 G4 A4 E4 G4 A4 E4 A4",
  },
  "fux-e-3v-upper": {
    middle: "G4 A4 Bb4 G4 F4 C5 Bb4 C5 A4 E4",
    lower: "E3 F3 D3 E3 F3 F3 G3 A3 D3 E3",
  },
  "fux-e-3v-middle": {
    upper: "G4 F4 G4 A4 A4 C5 D5 C5 A4 E5",
    lower: "E3 F3 Bb2 C3 D3 C3 Bb2 A2 D3 E3",
  },
  "fux-e-3v-lower": {
    upper: "B4 A4 B4 A4 C5 A4 B4 C5 D5 E5",
    middle: "B3 C4 B3 C4 E4 F4 E4 G4 A4 B4",
  },
  "fux-f-3v-upper": {
    middle: "C4 E4 D4 C4 A3 B3 D4 E4 F4 D4 C4 A3",
    lower: "F3 E3 F3 A3 F3 E3 D3 C3 D3 F3 E3 F3",
  },
  "fux-f-3v-middle": {
    upper: "A4 B4 D5 A4 G4 A4 D5 E5 D5 D5 C5 F5",
    lower: "F2 E2 F2 A2 Bb2 C3 Bb2 A2 F2 F2 E2 F2",
  },
  "fux-f-3v-lower": {
    upper: "C5 Bb4 A4 C5 D5 C5 D5 C5 C5 D5 E5 F5",
    middle: "F4 E4 F4 A4 B4 G4 A4 G4 F4 A4 G4 A4",
  },
  "fux-g-3v-upper": {
    middle: "B3 E4 D4 E4 E4 G4 A4 B4 G4 E4 F4 D4 D4 B3",
    lower: "G2 A2 B2 C3 A2 G2 F2 E2 G2 A2 F2 G2 F#2 G2",
  },
  "fux-g-3v-middle": {
    upper: "D4 F4 G4 E4 F4 G4 A4 B4 C5 A4 G4 E4 F#4 G4",
    lower: "G2 A2 B2 C3 A2 G2 F2 G2 A2 C3 B2 G2 D3 G2",
  },
  "fux-g-3v-lower": {
    upper: "B4 A4 B4 B4 A4 G4 B4 B4 C5 A4 B4 G4 F#4 G4",
    middle: "D4 E4 D4 E4 C4 B3 D4 E4 G4 E4 F4 D4 A3 B3",
  },
  "fux-a-3v-upper": {
    middle: "E4 C4 D4 F4 E4 G4 F4 G4 A4 E4 E4 A3",
    lower: "A2 A2 G2 F2 A2 G2 A2 G2 F2 A2 G#2 A2",
  },
  "fux-a-3v-middle": {
    upper: "A4 G4 F4 G4 A4 G4 Bb4 C5 Bb4 F4 E4 A4",
    lower: "A2 E3 D3 B2 A2 C3 D3 C3 D3 A2 G#2 A2",
  },
  "fux-a-3v-lower": {
    upper: "C5 A4 B4 A4 C5 B4 A4 B4 D5 A4 G#4 A4",
    middle: "E4 E4 D4 F4 E4 G4 F4 G4 A4 E4 D4 E4",
  },
  "fux-c-3v-upper": {
    middle: "G4 E4 A4 G4 A4 C5 B4 G4 F4 G4 G4 E4",
    lower: "C3 C3 D3 E3 C3 A2 B2 C3 D3 C3 B2 C3",
  },
  "fux-c-3v-middle": {
    upper: "C5 B4 A4 B4 A4 C5 D5 C5 Bb4 C5 G4 E4",
    lower: "C3 G3 F3 E3 C3 C3 Bb2 C3 D3 C3 Bb2 C3",
  },
  "fux-c-3v-lower": {
    upper: "C5 B4 A4 B4 C5 A4 B4 C5 D5 C5 B4 C5",
    middle: "C4 G4 F4 E4 G4 F4 E4 G4 F4 G4 Bb4 G4",
  },
  "cherubini-c-3v-upper": {
    middle: "C4 F4 A4 G4 Bb4 A4 A4 F4 E4",
    lower: "C3 Bb2 A2 C3 Bb2 D3 C3 Bb2 C3",
  },
  "cherubini-c-3v-middle": {
    upper: "G4 B4 A4 G4 B4 C5 A4 G4 E4",
    lower: "C3 B2 D3 E3 B2 A2 C3 B2 C3",
  },
  "cherubini-c-3v-lower": {
    upper: "C5 Bb4 A4 G4 Bb4 A4 C5 Bb4 C5",
    middle: "C4 B3 C4 E4 D4 F4 G4 F4 E4",
  },
  "albrechtsberger-c-3v-upper": {
    middle: "E4 F4 D4 E4 C4 B3 C4 D4 E4 G4 F4 E4 F4 E4",
    lower: "C3 D3 B2 G2 A2 G2 A2 Bb2 A2 G2 A2 G2 Bb2 C3",
  },
  "albrechtsberger-c-3v-middle": {
    upper: "E5 D5 G5 E5 F5 C5 Bb4 C5 D5 G5 F5 A5 G5 E5",
    lower: "C3 D3 B2 G2 A2 C3 D3 E3 D3 B2 A2 C3 B2 C3",
  },
  "albrechtsberger-c-3v-lower": {
    upper: "G4 A4 B4 G4 A4 B4 A4 B4 A4 G4 A4 G4 Bb4 C5",
    middle: "E4 F4 F4 D4 E4 G4 F4 E4 F4 D4 E4 E4 F4 E4",
  },
  "cf1-3v-upper": {
    middle: "A3 C4 B3 D4 C4 E4 D4 A3 A3 A3",
    lower: "D3 A2 G2 B2 A2 C3 B2 D3 C#3 D3",
  },
  "cf1-3v-middle": {
    upper: "A4 Bb4 A4 Bb4 C5 D5 E5 D5 A4 D5",
    lower: "D3 Bb2 C3 Bb2 A2 F2 G2 D3 C#3 D3",
  },
  "cf1-3v-lower": {
    upper: "A4 D5 C5 B4 C5 A4 B4 D5 C#5 D5",
    middle: "F4 A4 G4 Bb4 A4 F4 E4 D4 E4 A4",
  },
  "punctus-d2-3v-upper": {
    middle: "F4 A4 Bb4 G4 C5 D5 A4 B4 A4 A4 D4",
    lower: "D3 A3 G3 Bb3 A3 Bb3 F3 G3 D3 C#3 D3",
  },
  "punctus-d2-3v-middle": {
    upper: "A4 Bb4 A4 Bb4 C5 D5 Bb4 A4 Bb4 A4 A4",
    lower: "D3 Bb2 C3 Bb2 A2 Bb2 D3 C3 D3 C#3 D3",
  },
  "punctus-d2-3v-lower": {
    upper: "D5 C5 E5 D5 C5 D5 Bb4 C5 D5 C#5 D5",
    middle: "F4 A4 G4 B4 A4 D4 F4 E4 A4 G4 A4",
  },
  "punctus-e1-3v-upper": {
    middle: "B3 D4 C4 B3 C4 D4 C4 D4 C4 E4 D4 B3",
    lower: "E3 B2 A2 G2 C3 B2 A2 G2 A2 C3 D3 E3",
  },
  "punctus-e1-3v-middle": {
    upper: "E5 D5 F5 C5 D5 C5 E5 D5 E5 C5 D5 B4",
    lower: "E3 B2 A2 C3 F3 E3 C3 D3 C3 E3 D3 E3",
  },
  "punctus-e1-3v-lower": {
    upper: "B4 G4 A4 B4 C5 B4 A4 B4 C5 B4 D5 E5",
    middle: "G4 E4 F4 G4 F4 G4 E4 D4 E4 G4 A4 B4",
  },
  "punctus-f1-3v-upper": {
    middle: "C4 E4 F4 G4 F4 D4 E4 F4 E4 C4",
    lower: "F3 E3 D3 C3 D3 B2 A2 D3 E3 F3",
  },
  "punctus-f1-3v-middle": {
    upper: "C5 E5 D5 E5 D5 F5 E5 D5 C5 A4",
    lower: "F2 E2 F2 E2 F2 F2 A2 F2 E2 F2",
  },
  "punctus-f1-3v-lower": {
    upper: "C5 Bb4 A4 G4 A4 Bb4 A4 F4 E4 F4",
    middle: "F4 E4 F4 E4 F4 D4 E4 C4 B3 C4",
  },
  "punctus-g1-3v-upper": {
    middle: "D4 F4 G4 Bb4 A4 F4 E4 D4 D4 G3",
    lower: "G2 F2 E2 G2 C3 Bb2 C3 G2 F#2 G2",
  },
  "punctus-g1-3v-middle": {
    upper: "G4 F4 A4 Bb4 C5 Bb4 A4 E4 F#4 G4",
    lower: "G2 D3 C3 D3 C3 D3 F3 G3 D3 G2",
  },
  "punctus-g1-3v-lower": {
    upper: "Bb4 C5 A4 G4 E4 F4 E4 G4 F#4 G4",
    middle: "G4 F4 E4 D4 C4 B3 C4 D4 A3 B3",
  },
  "punctus-a1-3v-upper": {
    middle: "E4 A4 Bb4 C5 A4 G4 A4 G4 G4 E4 E4 A3",
    lower: "A3 F3 G3 E3 F3 E3 D3 E3 B2 A2 G#2 A2",
  },
  "punctus-a1-3v-middle": {
    upper: "A4 G4 Bb4 C5 Bb4 A4 Bb4 A4 Bb4 F4 E4 A4",
    lower: "A2 E2 G2 A2 Bb2 C3 Bb2 C3 D3 A2 G#2 A2",
  },
  "punctus-a1-3v-lower": {
    upper: "A4 G4 B4 C5 D5 E5 D5 C5 B4 A4 G#4 A4",
    middle: "C4 E4 D4 E4 F4 E4 F4 G4 F4 E4 D4 E4",
  },
  "punctus-c1-3v-upper": {
    middle: "E4 G4 F4 A4 G4 C5 Bb4 A4 Bb4 F4 E4",
    lower: "C3 C3 D3 D3 E3 F3 G3 A3 G3 Bb3 C4",
  },
  "punctus-c1-3v-middle": {
    upper: "G4 A4 G4 A4 B4 C5 D5 A4 C5 B4 C5",
    lower: "C3 A2 Bb2 A2 G2 A2 Bb2 D3 C3 G2 C3",
  },
  "punctus-c1-3v-lower": {
    upper: "G4 C5 D5 C5 E5 F5 E5 D5 C5 Bb4 C5",
    middle: "E4 G4 F4 A4 G4 F4 G4 A4 G4 F4 E4",
  },
  "kennan-k1-3v-upper": {
    middle: "G4 F4 E4 D4 C4 D4 E4 F4 E4",
    lower: "C3 B2 C3 B2 A2 D3 C3 G2 C3",
  },
  "kennan-k2-3v-lower": {
    upper: "C5 A4 C5 B4 C5 D5 C5 B4 G#4 A4",
    middle: "C4 E4 C4 D4 E4 F4 E4 D4 B3 C4",
  },
  "kennan-k3-3v-lower": { upper: "C5 B4 D5 C5 B4 C5 A4 B4", middle: "F#4 G4 F#4 E4 G4 A4 F#4 G4" },
  "kennan-k4-3v-upper": {
    middle: "F4 G4 E4 F4 D4 C4 F3 Bb3 A3",
    lower: "F2 E2 G2 A2 Bb2 A2 Bb2 C3 F3",
  },
  "kennan-k6-3v-upper": {
    middle: "D4 E4 D4 E4 F#4 E4 A3 B3 G3 F#3",
    lower: "D3 C#3 B2 G2 D3 E3 D3 G2 A2 D3",
  },
  "kennan-k7-3v-upper": {
    middle: "F4 Eb4 F4 Eb4 F4 G4 D4 C4 Eb4 D4",
    lower: "Bb2 C3 D3 C3 D3 Eb3 D3 Eb3 F3 Bb3",
  },
  "kennan-k8-3v-upper": {
    middle: "E4 F4 D4 C4 Bb3 C4 D4 F4 E4 F4 G4 D4 G3 A3",
    lower: "C3 D3 Bb2 A2 G2 A2 Bb2 A2 G2 A2 G2 Bb2 C3 F2",
  },
  "kennan-k9-3v-upper": {
    middle: "Bb4 A4 G4 Eb4 D4 G4 A4 G4 A4 D4 Eb4 C4 Bb3",
    lower: "G2 A2 Bb2 C3 Bb2 G2 C3 Bb2 A2 Bb2 C3 D3 G2",
  },
  "kennan-k10-3v-lower": {
    upper: "G#4 B4 A4 D#4 E4 A4 C#4 D#4 E4",
    middle: "E4 D#4 C#4 A3 B3 A3 F#3 A3 G#3",
  },
};
