/**
 * Answers Punctus keeps for the three-voice exercises in species 2-5 (threeSpecies.ts): for each,
 * the whole-note voice and the moving voice in the fixture format. Found by
 * three/solveSpecies.ts under the strict rules (several seeds, the cleanest and smoothest kept)
 * and checked under Fux's; threeSpecies.test.ts proves each is free of errors and warnings
 * under both. An exercise with neither an answer here nor a figure of Fux's is not offered.
 */
import type { Voice3 } from "../counterpoint/three/params";

export const THREE_SPECIES_ANSWERS: Readonly<Record<string, Partial<Record<Voice3, string>>>> = {
  "albrechtsberger-c-3v-lower-s2-middle": {
    upper: "G4 A4 B4 G4 A4 B4 A4 B4 A4 G4 A4 G4 Bb4 C5",
    middle:
      "r/2 E4/2 | F4/2 E4/2 | F4/2 E4/2 | D4/2 B3/2 | A3/2 C4/2 | B3/2 C4/2 | D4/2 C4/2 | B3/2 D4/2 | C4/2 A3/2 | D4/2 B3/2 | A3/2 B3/2 | C4/2 E4/2 | F4/2 D4/2 | G4/1",
  },
  "albrechtsberger-c-3v-lower-s2-upper": {
    upper:
      "r/2 C5/2 | F4/2 A4/2 | Bb4/2 A4/2 | G4/2 D5/2 | C5/2 D5/2 | E5/2 C5/2 | D5/2 C5/2 | Bb4/2 G4/2 | F4/2 A4/2 | G4/2 B4/2 | A4/2 G4/2 | E4/2 G4/2 | A4/2 B4/2 | C5/1",
    middle: "E4 F4 F4 D4 E4 G4 F4 E4 F4 D4 E4 E4 F4 E4",
  },
  "albrechtsberger-c-3v-lower-s3-middle": {
    upper: "G4 A4 B4 G4 A4 B4 A4 B4 A4 G4 A4 G4 Bb4 C5",
    middle:
      "r/4 E4/4 F4/4 G4/4 | F4/4 E4/4 F4/4 E4/4 | D4/4 C4/4 D4/4 C4/4 | D4/4 C4/4 D4/4 C4/4 | A3/4 Bb3/4 C4/4 A3/4 | G3/4 A3/4 B3/4 C4/4 | D4/4 E4/4 F4/4 E4/4 | D4/4 E4/4 F4/4 G4/4 | F4/4 E4/4 F4/4 E4/4 | D4/4 C4/4 D4/4 C4/4 | A3/4 Bb3/4 C4/4 Bb3/4 | C4/4 Bb3/4 C4/4 E4/4 | F4/4 E4/4 D4/4 F4/4 | E4/1",
  },
  "albrechtsberger-c-3v-lower-s3-upper": {
    upper:
      "r/4 C5/4 Bb4/4 A4/4 | F4/4 E4/4 F4/4 E4/4 | F4/4 E4/4 D4/4 C4/4 | D4/4 C4/4 D4/4 G4/4 | A4/4 G4/4 A4/4 B4/4 | C5/4 D5/4 E5/4 C5/4 | D5/4 C5/4 B4/4 A4/4 | B4/4 C5/4 D5/4 E5/4 | F5/4 E5/4 F5/4 E5/4 | D5/4 C5/4 D5/4 C5/4 | A4/4 B4/4 C5/4 B4/4 | C5/4 D5/4 E5/4 C5/4 | B4/4 D5/4 C5/4 B4/4 | C5/1",
    middle: "E4 F4 D4 D4 E4 G4 F4 E4 C4 B3 E4 E4 F4 G4",
  },
  "albrechtsberger-c-3v-lower-s4-middle": {
    upper: "G4 A4 B4 G4 A4 B4 A4 B4 A4 G4 A4 G4 Bb4 C5",
    middle:
      "r/2 C4/2 | ~/2 E4/2 | ~/2 D4/2 | ~/2 B3/2 | A3/2 E4/2 | ~/2 B3/2 | D4/2 C4/2 | B3/2 G3/2 | ~/2 F3/2 | G3/2 D4/2 | ~/2 C4/2 | ~/2 E4/2 | F4/2 F3/2 | G3/1",
  },
  "albrechtsberger-c-3v-lower-s4-upper": {
    upper:
      "r/2 G4/2 | A4/2 C5/2 | ~/2 B4/2 | ~/2 D5/2 | ~/2 C5/2 | ~/2 B4/2 | ~/2 A4/2 | ~/2 G4/2 | F4/2 A4/2 | ~/2 G4/2 | ~/2 A4/2 | ~/2 G4/2 | A4/2 Bb4/2 | C5/1",
    middle: "E4 F4 F4 D4 E4 G4 F4 E4 F4 D4 E4 E4 F4 E4",
  },
  "albrechtsberger-c-3v-lower-s5-middle": {
    upper: "G4 A4 B4 D5 C5 C5 A4 Bb4 A4 G4 A4 G4 F4 G4",
    middle:
      "r/2 E4/2 | ~/4 F4/4 E4/2 | ~/4 F4/8 E4/8 D4/2 | ~/2 B3/4 D4/4 | E4/2. F4/4 | G4/4 F4/4 E4/4 D4/4 | C4/2 D4/4 C4/8 D4/8 | E4/2 D4/4 E4/4 | F4/2 E4/4 F4/8 E4/8 | D4/4 E4/8 D4/8 C4/4 B3/4 | A3/4 C4/4 D4/4 E4/4 | B3/2 C4/2 | ~/2 B3/2 | C4/1",
  },
  "albrechtsberger-c-3v-lower-s5-upper": {
    upper:
      "r/2 C5/2 | ~/4 Bb4/4 C5/4 A4/4 | Bb4/2 C5/4 D5/4 | G4/2 D5/2 | ~/2 C5/2 | ~/2 B4/4 C5/4 | D5/2. C5/4 | E5/2 B4/2 | ~/2 A4/2 | ~/4 B4/8 A4/8 G4/2 | ~/4 A4/4 B4/4 C5/4 | B4/2 C5/2 | ~/4 D5/8 C5/8 B4/2 | C5/1",
    middle: "E4 F4 F4 D4 E4 G4 F4 E4 F4 D4 E4 E4 F4 E4",
  },
  "albrechtsberger-c-3v-middle-s2-lower": {
    upper: "E5 C5 G5 E5 F5 C5 D5 C5 D5 E5 F5 G5 G5 E5",
    lower:
      "r/2 C3/2 | F3/2 C3/2 | B2/2 G3/2 | G2/2 G3/2 | F3/2 G3/2 | A3/2 G3/2 | F3/2 D3/2 | E3/2 C3/2 | F3/2 D3/2 | G3/2 E3/2 | A3/2 F3/2 | E3/2 F3/2 | G3/2 Bb3/2 | C4/1",
  },
  "albrechtsberger-c-3v-middle-s2-upper": {
    upper:
      "r/2 C5/2 | E5/2 F5/2 | G5/2 F5/2 | E5/2 D5/2 | C5/2 D5/2 | E5/2 C5/2 | B4/2 A4/2 | G4/2 B4/2 | D5/2 C5/2 | B4/2 D5/2 | E5/2 D5/2 | C5/2 E5/2 | F5/2 G5/2 | C5/1",
    lower: "C4 C4 B3 G3 A3 E3 D3 E3 D3 D3 C3 C3 Bb2 C3",
  },
  "albrechtsberger-c-3v-middle-s3-lower": {
    upper: "E5 D5 G5 E5 F5 C5 Bb4 C5 D5 G5 F5 A5 G5 E5",
    lower:
      "r/4 C3/4 B2/4 A2/4 | D3/4 C3/4 B2/4 A2/4 | G2/4 A2/4 B2/4 A2/4 | G2/4 E2/4 F2/4 G2/4 | A2/4 G2/4 A2/4 B2/4 | C3/4 D3/4 E3/4 C3/4 | D3/4 Bb2/4 C3/4 D3/4 | C3/4 Bb2/4 C3/4 E3/4 | F3/4 D3/4 E3/4 F3/4 | E3/4 D3/4 E3/4 G3/4 | A3/4 G3/4 F3/4 E3/4 | C3/4 D3/4 E3/4 F3/4 | G3/4 G2/4 A2/4 B2/4 | C3/1",
  },
  "albrechtsberger-c-3v-middle-s3-upper": {
    upper:
      "C5/4 B4/4 C5/4 B4/4 | C5/4 D5/4 E5/4 C5/4 | G5/4 F5/4 G5/4 F5/4 | E5/4 F5/4 G5/4 F5/4 | E5/4 D5/4 E5/4 D5/4 | C5/4 D5/4 E5/4 D5/4 | B4/4 C5/4 D5/4 C5/4 | B4/4 A4/4 B4/4 C5/4 | D5/4 E5/4 F5/4 E5/4 | D5/4 E5/4 F5/4 G5/4 | A5/4 G5/4 F5/4 E5/4 | C5/4 D5/4 E5/4 F5/4 | G5/4 F5/4 E5/4 D5/4 | E5/1",
    lower: "C4 C4 B3 G3 A3 E3 D3 E3 D3 D3 C3 C3 Bb2 C3",
  },
  "albrechtsberger-c-3v-middle-s4-lower": {
    upper: "E5 D5 G5 E5 F5 C5 Bb4 C5 D5 G5 F5 A5 G5 E5",
    lower:
      "r/2 C3/2 | F3/2 F2/2 | Bb2/2 G2/2 | ~/2 G3/2 | F3/2 A3/2 | ~/2 E3/2 | ~/2 D3/2 | C3/2 E3/2 | D3/2 F3/2 | ~/2 E3/2 | A3/2 A2/2 | ~/2 C3/2 | ~/2 B2/2 | C3/1",
  },
  "albrechtsberger-c-3v-middle-s4-upper": {
    upper:
      "r/2 E4/2 | ~/2 D4/2 | ~/2 G4/2 | ~/2 B4/2 | ~/2 A4/2 | ~/2 C5/2 | ~/2 B4/2 | ~/2 C5/2 | D5/2 A4/2 | ~/2 G4/2 | ~/2 F4/2 | G4/2 A4/2 | ~/2 G4/2 | C5/1",
    lower: "C3 D3 B2 G2 A2 C3 D3 E3 D3 B2 A2 C3 B2 C3",
  },
  "albrechtsberger-c-3v-middle-s5-lower": {
    upper: "E5 C5 G5 E5 F5 C5 D5 C5 D5 E5 F5 G5 G5 G5",
    lower:
      "r/2 C3/2 | ~/4 B2/4 C3/4 B2/4 | G2/4 A2/4 B2/4 A2/4 | G2/2 E2/4 F2/8 G2/8 | A2/4 G2/8 A2/8 G2/4 F2/4 | A2/2 C3/4 Bb2/8 C3/8 | Bb2/2. F3/4 | E3/4 D3/4 E3/4 C3/4 | F3/2 D3/4 E3/8 F3/8 | G3/2. E3/4 | A3/2 F3/4 G3/8 F3/8 | E3/2 C3/2 | ~/2 B2/2 | C3/1",
  },
  "albrechtsberger-c-3v-middle-s5-upper": {
    upper:
      "r/2 C5/2 | ~/4 A4/8 G4/8 A4/2 | ~/4 B4/4 G4/4 A4/4 | B4/2 A4/4 G4/8 F4/8 | E4/4 F4/4 G4/4 A4/4 | G4/2 A4/4 B4/4 | D5/2. C5/4 | B4/4 C5/8 D5/8 E5/4 C5/4 | F5/2. E5/4 | F5/4 E5/4 F5/4 G5/4 | A5/2. G5/4 | A5/2 G5/2 | ~/4 F5/8 E5/8 D5/2 | E5/1",
    lower: "C4 C4 B3 G3 A3 E3 D3 E3 D3 D3 C3 C3 B2 C3",
  },
  "albrechtsberger-c-3v-upper-s2-lower": {
    middle: "E4 F4 D4 E4 C4 B3 C4 D4 E4 G4 F4 E4 F4 E4",
    lower:
      "C3/2 E3/2 | A3/2 G3/2 | F3/2 G3/2 | G2/2 G3/2 | F3/2 E3/2 | G3/2 E3/2 | A3/2 F3/2 | Bb3/2 G3/2 | C4/2 A3/2 | G3/2 E3/2 | A3/2 Bb3/2 | C4/2 C3/2 | D3/2 Bb2/2 | C3/1",
  },
  "albrechtsberger-c-3v-upper-s2-middle": {
    middle:
      "r/2 E4/2 | F4/2 E4/2 | D4/2 B3/2 | D4/2 E4/2 | C4/2 D4/2 | E4/2 D4/2 | C4/2 A3/2 | G3/2 Bb3/2 | C4/2 E4/2 | G4/2 F4/2 | E4/2 F4/2 | G4/2 E4/2 | F4/2 D4/2 | G4/1",
    lower: "C3 D3 B2 G2 A2 G2 A2 Bb2 A2 G2 A2 G2 Bb2 C3",
  },
  "albrechtsberger-c-3v-upper-s3-lower": {
    middle: "E4 F4 D4 E4 C4 B3 C4 D4 E4 G4 F4 E4 F4 E4",
    lower:
      "C3/4 D3/4 E3/4 C3/4 | D3/4 E3/4 F3/4 E3/4 | F3/4 E3/4 D3/4 B2/4 | G3/4 F3/4 E3/4 D3/4 | E3/4 D3/4 C3/4 D3/4 | E3/4 D3/4 C3/4 B2/4 | A2/4 G2/4 F2/4 A2/4 | Bb2/4 A2/4 Bb2/4 G2/4 | C3/4 Bb2/4 A2/4 G2/4 | E2/4 F2/4 G2/4 B2/4 | A2/4 G2/4 A2/4 B2/4 | C3/4 B2/4 A2/4 G2/4 | F2/4 G2/4 A2/4 B2/4 | C3/1",
  },
  "albrechtsberger-c-3v-upper-s3-middle": {
    middle:
      "E4/4 D4/4 E4/4 C4/4 | F4/4 E4/4 F4/4 E4/4 | D4/4 E4/4 F4/4 E4/4 | D4/4 E4/4 F4/4 G4/4 | A4/4 Bb4/4 C5/4 Bb4/4 | G4/4 A4/4 Bb4/4 A4/4 | F4/4 G4/4 A4/4 B4/4 | C5/4 B4/4 C5/4 B4/4 | A4/4 G4/4 F4/4 E4/4 | D4/4 E4/4 D4/4 C4/4 | A3/4 Bb3/4 C4/4 Bb3/4 | G3/4 A3/4 Bb3/4 C4/4 | D4/4 E4/4 F4/4 G4/4 | E4/1",
    lower: "C3 D3 F3 G3 F3 G3 F3 E3 F3 G3 A3 G3 Bb3 C4",
  },
  "albrechtsberger-c-3v-upper-s4-lower": {
    middle: "E4 F4 D4 E4 E4 C4 B3 E4 F4 G4 F4 G4 G4 E4",
    lower:
      "C3/2 A2/2 | ~/2 F2/2 | ~/2 G2/2 | ~/2 E2/2 | ~/2 A2/2 | ~/2 E3/2 | ~/2 D3/2 | ~/2 C3/2 | A2/2 D3/2 | G2/2 B2/2 | ~/2 A2/2 | G2/2 C3/2 | ~/2 B2/2 | C3/1",
  },
  "albrechtsberger-c-3v-upper-s4-middle": {
    middle:
      "r/2 E4/2 | ~/2 D4/2 | ~/2 B3/2 | ~/2 D4/2 | C4/2 E4/2 | ~/2 G4/2 | F4/2 A4/2 | G4/2 D4/2 | ~/2 C4/2 | D4/2 E4/2 | ~/2 F4/2 | E4/2 G4/2 | ~/2 F4/2 | E4/1",
    lower: "C3 D3 B2 G2 A2 G2 A2 Bb2 A2 G2 A2 G2 Bb2 C3",
  },
  "albrechtsberger-c-3v-upper-s5-lower": {
    middle: "E4 F4 D4 E4 E4 C4 B3 E4 F4 G4 F4 G4 G4 E4",
    lower:
      "C3/2 E3/2 | ~/2 D3/2 | ~/4 B2/4 G2/2 | ~/2 G3/2 | ~/2 F3/4 E3/4 | A3/2 E3/2 | ~/4 D3/8 C3/8 D3/2 | ~/4 C3/4 D3/4 E3/4 | D3/2. C3/4 | B2/4 C3/4 D3/4 E3/4 | A2/4 B2/8 A2/8 G2/4 F2/4 | E2/2 C3/2 | ~/2 B2/2 | C3/1",
  },
  "albrechtsberger-c-3v-upper-s5-middle": {
    middle:
      "r/2 E4/2 | ~/4 D4/4 C4/4 B3/4 | G3/2 A3/4 B3/4 | D4/2 E4/2 | ~/2 C4/2 | ~/2 B3/4 E4/4 | C4/2. F4/4 | D4/2 G4/2 | ~/2 F4/2 | ~/4 E4/8 F4/8 G4/2 | ~/4 F4/4 E4/4 F4/4 | G4/2 Bb4/2 | ~/4 A4/8 G4/8 F4/2 | C4/1",
    lower: "C3 D3 B2 G2 A2 G2 A2 Bb2 A2 G2 A2 G2 Bb2 C3",
  },
  "cf1-3v-lower-s2-middle": {
    upper: "A4 D5 C5 B4 C5 A4 B4 D5 C#5 D5",
    middle:
      "r/2 F4/2 | D4/2 F4/2 | G4/2 E4/2 | D4/2 E4/2 | A3/2 Bb3/2 | C4/2 F4/2 | E4/2 D4/2 | F4/2 D4/2 | E4/2 G4/2 | A4/1",
  },
  "cf1-3v-lower-s2-upper": {
    upper:
      "r/2 D5/2 | C5/2 A4/2 | B4/2 A4/2 | G4/2 E4/2 | F4/2 D4/2 | C4/2 C5/2 | Bb4/2 G4/2 | A4/2 D5/2 | ~/2 C#5/2 | D5/1",
    middle: "F4 A4 G4 Bb4 A4 F4 E4 D4 E4 A4",
  },
  "cf1-3v-lower-s3-middle": {
    upper: "D5 C5 C5 B4 C5 A4 B4 D5 C#5 D5",
    middle:
      "r/4 D4/4 E4/4 F4/4 | A4/4 G4/4 F4/4 E4/4 | C4/4 D4/4 E4/4 D4/4 | E4/4 D4/4 E4/4 D4/4 | A4/4 G4/4 F4/4 E4/4 | F4/4 G4/4 A4/4 G4/4 | E4/4 F4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 D4/4 | G4/4 F4/4 G4/4 E4/4 | A4/1",
  },
  "cf1-3v-lower-s3-upper": {
    upper:
      "r/4 A4/4 Bb4/4 A4/4 | F4/4 G4/4 A4/4 Bb4/4 | C5/4 Bb4/4 C5/4 Bb4/4 | G4/4 A4/4 Bb4/4 C5/4 | D5/4 C5/4 Bb4/4 A4/4 | C5/4 D5/4 E5/4 D5/4 | E5/4 D5/4 C5/4 B4/4 | A4/4 G4/4 A4/4 B4/4 | C5/4 B4/4 C#5/4 C#4/4 | D4/1",
    middle: "D4 C4 E4 D4 F4 E4 G4 A4 G4 D4",
  },
  "cf1-3v-lower-s4-middle": {
    upper: "D5 A4 G4 Bb4 A4 C5 Bb4 D5 C#5 D5",
    middle:
      "r/2 F4/2 | ~/2 D4/2 | ~/2 C4/2 | E4/2 D4/2 | ~/2 C4/2 | ~/2 A3/2 | Bb3/2 D4/2 | ~/2 A3/2 | ~/2 G3/2 | A3/1",
  },
  "cf1-3v-lower-s4-upper": {
    upper:
      "r/2 A4/2 | ~/2 C5/2 | ~/2 E5/2 | ~/2 D5/2 | ~/2 C5/2 | ~/2 A4/2 | B4/2 G4/2 | A4/2 D5/2 | ~/2 C#5/2 | D5/1",
    middle: "F4 A4 G4 Bb4 A4 F4 E4 D4 E4 A4",
  },
  "cf1-3v-lower-s5-middle": {
    upper: "A4 D5 C5 B4 C5 A4 B4 D5 C#5 D5",
    middle:
      "r/2 F4/2 | ~/4 G4/4 A4/4 G4/4 | E4/4 F4/4 G4/4 A4/4 | B4/2. G4/4 | A4/2 F4/2 | ~/2 E4/4 F4/4 | E4/2 D4/2 | ~/4 F4/4 A4/2 | ~/4 G4/4 E4/2 | A4/1",
  },
  "cf1-3v-lower-s5-upper": {
    upper:
      "r/2 F4/2 | ~/4 G4/4 A4/4 Bb4/4 | C5/2 D5/4 E5/4 | D5/2 E5/2 | ~/2 D5/2 | ~/2 C5/4 D5/4 | E5/2. G5/4 | A5/2 D5/2 | ~/4 E5/8 D5/8 C#5/2 | D5/1",
    middle: "F4 A4 G4 Bb4 A4 F4 E4 D4 E4 A4",
  },
  "cf1-3v-middle-s2-lower": {
    upper: "A4 Bb4 A4 Bb4 C5 D5 E5 D5 A4 D5",
    lower:
      "r/2 D3/2 | Bb2/2 D3/2 | C3/2 A2/2 | G2/2 Bb2/2 | A2/2 F2/2 | F3/2 F2/2 | G2/2 A2/2 | Bb2/2 D3/2 | ~/2 C#3/2 | D3/1",
  },
  "cf1-3v-middle-s2-upper": {
    upper:
      "r/2 A4/2 | Bb4/2 A4/2 | G4/2 A4/2 | Bb4/2 G4/2 | A4/2 Bb4/2 | C5/2 D5/2 | E5/2 D5/2 | B4/2 A4/2 | ~/2 C#5/2 | A4/1",
    lower: "D3 Bb2 C3 Bb2 A2 F2 G2 D3 C#3 D3",
  },
  "cf1-3v-middle-s3-lower": {
    upper: "A4 Bb4 A4 Bb4 C5 D5 E5 D5 A4 D5",
    lower:
      "r/4 D3/4 E3/4 F3/4 | D3/4 C3/4 D3/4 Bb2/4 | C3/4 Bb2/4 C3/4 Bb2/4 | G2/4 A2/4 Bb2/4 A2/4 | F2/4 G2/4 A2/4 G2/4 | F2/4 G2/4 A2/4 B2/4 | C3/4 B2/4 C3/4 E3/4 | F3/4 E3/4 F3/4 G3/4 | A3/4 A2/4 B2/4 C#3/4 | D3/1",
  },
  "cf1-3v-middle-s3-upper": {
    upper:
      "r/4 D5/4 C5/4 B4/4 | A4/4 B4/4 C5/4 D5/4 | E5/4 D5/4 C5/4 B4/4 | C5/4 D5/4 E5/4 D5/4 | B4/4 C5/4 D5/4 C5/4 | A4/4 B4/4 C5/4 D5/4 | E5/4 D5/4 C5/4 B4/4 | D5/4 E5/4 F5/4 D5/4 | A5/4 G5/4 A5/4 G5/4 | A5/1",
    lower: "D3 A3 G3 E3 D3 C3 G3 D3 C#3 D3",
  },
  "cf1-3v-middle-s4-lower": {
    upper: "A4 Bb4 A4 Bb4 C5 C5 D5 Bb4 A4 D5",
    lower:
      "r/2 D3/2 | Bb2/2 D3/2 | ~/2 C3/2 | Bb2/2 G2/2 | A2/2 F2/2 | ~/2 C3/2 | ~/2 Bb2/2 | ~/2 D3/2 | ~/2 C#3/2 | D3/1",
  },
  "cf1-3v-middle-s4-upper": {
    upper:
      "r/2 F4/2 | ~/2 Bb4/2 | ~/2 A4/2 | Bb4/2 G4/2 | A4/2 C5/2 | ~/2 D5/2 | ~/2 Bb4/2 | ~/2 A4/2 | ~/2 E5/2 | A5/1",
    lower: "D3 Bb2 C3 Bb2 A2 F2 G2 D3 C#3 D3",
  },
  "cf1-3v-middle-s5-lower": {
    upper: "A4 Bb4 A4 Bb4 C5 D5 E5 D5 A4 D5",
    lower:
      "r/2 D3/2 | ~/4 C3/4 D3/4 Bb2/4 | C3/2 Bb2/4 A2/4 | G2/2 Bb2/2 | ~/2 A2/2 | ~/2 G2/4 F2/4 | G2/2. A2/4 | Bb2/2 D3/2 | ~/4 C#3/8 D3/8 C#3/2 | D3/1",
  },
  "cf1-3v-middle-s5-upper": {
    upper:
      "r/2 F4/2 | ~/4 G4/4 A4/4 Bb4/4 | A4/2 G4/4 A4/4 | Bb4/2 D5/2 | ~/2 C5/2 | ~/2 D5/4 C5/4 | Bb4/2. A4/4 | Bb4/2 A4/2 | ~/4 C#5/8 D5/8 C#5/2 | A5/1",
    lower: "D3 Bb2 C3 Bb2 A2 F2 G2 D3 C#3 D3",
  },
  "cf1-3v-upper-s2-lower": {
    middle: "A3 C4 B3 D4 C4 E4 D4 A3 A3 A3",
    lower:
      "D3/2 F3/2 | A3/2 F3/2 | G3/2 E3/2 | B2/2 B3/2 | A3/2 B3/2 | C4/2 A3/2 | B3/2 B2/2 | D3/2 A2/2 | ~/2 C#3/2 | D3/1",
  },
  "cf1-3v-upper-s2-middle": {
    middle:
      "r/2 D4/2 | C4/2 D4/2 | E4/2 G4/2 | D4/2 E4/2 | F4/2 A4/2 | E4/2 F4/2 | G4/2 A4/2 | B4/2 A4/2 | ~/2 E5/2 | A4/1",
    lower: "D3 A2 G2 B2 A2 C3 B2 D3 C#3 D3",
  },
  "cf1-3v-upper-s3-lower": {
    middle: "A3 C4 B3 D4 C4 E4 D4 A3 A3 A3",
    lower:
      "D3/4 C3/4 D3/4 C3/4 | A2/4 Bb2/4 C3/4 D3/4 | E3/4 D3/4 C3/4 B2/4 | G2/4 A2/4 B2/4 G2/4 | A2/4 G2/4 A2/4 Bb2/4 | C3/4 D3/4 E3/4 F3/4 | G3/4 F3/4 G3/4 Bb3/4 | A3/4 G3/4 F3/4 G3/4 | A3/4 A2/4 B2/4 C#3/4 | D3/1",
  },
  "cf1-3v-upper-s3-middle": {
    middle:
      "r/4 F4/4 G4/4 A4/4 | Bb4/4 A4/4 G4/4 F4/4 | G4/4 F4/4 E4/4 D4/4 | E4/4 F4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 E4/4 | C4/4 D4/4 E4/4 F4/4 | G4/4 F4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 G4/4 | A4/4 G4/4 A4/4 G4/4 | A4/1",
    lower: "D3 D3 E3 C3 D3 C3 B2 D3 C#3 D3",
  },
  "cf1-3v-upper-s4-lower": {
    middle: "A3 D4 C4 D4 C4 E4 D4 A3 A3 A3",
    lower:
      "D3/2 F3/2 | ~/2 D3/2 | E3/2 C3/2 | ~/2 B2/2 | ~/2 A2/2 | ~/2 C3/2 | ~/2 B2/2 | A2/2 D3/2 | ~/2 C#3/2 | D3/1",
  },
  "cf1-3v-upper-s4-middle": {
    middle:
      "r/2 F4/2 | ~/2 A4/2 | Bb4/2 G4/2 | ~/2 D4/2 | F4/2 A4/2 | ~/2 E4/2 | ~/2 D4/2 | ~/2 F4/2 | A4/2 E4/2 | A3/1",
    lower: "D3 A2 G2 B2 A2 C3 B2 D3 C#3 D3",
  },
  "cf1-3v-upper-s5-lower": {
    middle: "A3 C4 B3 D4 C4 E4 D4 A3 A3 A3",
    lower:
      "D3/2 F3/2 | ~/2 A3/2 | ~/4 E3/4 G3/2 | ~/4 A3/4 Bb3/4 G3/4 | A3/2 A2/2 | ~/2 Bb2/4 C3/4 | Bb2/2 C3/4 D3/8 C3/8 | D3/2 A2/2 | ~/4 C#3/8 D3/8 C#3/2 | D3/1",
  },
  "cf1-3v-upper-s5-middle": {
    middle:
      "r/2 D4/2 | ~/4 C4/4 Bb3/4 A3/4 | E4/2 D4/4 C4/4 | B3/2 D4/2 | ~/2 C4/4 D4/4 | E4/4 F4/8 G4/8 F4/4 E4/4 | D4/4 C4/4 B3/4 A3/4 | B3/2 A3/2 | ~/2 E4/2 | A3/1",
    lower: "D3 A2 G2 B2 A2 C3 B2 D3 C#3 D3",
  },
  "cherubini-c-3v-lower-s2-middle": {
    upper: "C5 Bb4 A4 G4 Bb4 A4 C5 Bb4 C5",
    middle:
      "r/2 G4/2 | F4/2 D4/2 | C4/2 D4/2 | E4/2 C4/2 | D4/2 E4/2 | F4/2 A4/2 | G4/2 A4/2 | Bb4/2 D5/2 | G4/1",
  },
  "cherubini-c-3v-lower-s2-upper": {
    upper:
      "r/2 C5/2 | F5/2 D5/2 | C5/2 A4/2 | C5/2 B4/2 | G4/2 B4/2 | A4/2 B4/2 | C5/2 G4/2 | A4/2 B4/2 | C5/1",
    middle: "C4 B3 C4 E4 D4 F4 G4 F4 E4",
  },
  "cherubini-c-3v-lower-s3-middle": {
    upper: "C5 Bb4 D5 C5 Bb4 C5 C5 Bb4 C5",
    middle:
      "r/4 E4/4 F4/4 G4/4 | F4/4 E4/4 F4/4 E4/4 | F4/4 G4/4 A4/4 B4/4 | C5/4 D5/4 E5/4 D5/4 | E5/4 D5/4 C5/4 Bb4/4 | A4/4 G4/4 F4/4 E4/4 | C4/4 D4/4 E4/4 G4/4 | F4/4 E4/4 D4/4 F4/4 | E4/1",
  },
  "cherubini-c-3v-lower-s3-upper": {
    upper:
      "r/4 C5/4 Bb4/4 A4/4 | Bb4/4 C5/4 D5/4 C5/4 | A4/4 B4/4 C5/4 B4/4 | C5/4 B4/4 C5/4 B4/4 | G4/4 A4/4 B4/4 C5/4 | D5/4 C5/4 B4/4 A4/4 | B4/4 C5/4 B4/4 C5/4 | D5/4 C5/4 A4/4 Bb4/4 | C5/1",
    middle: "E4 F4 C4 E4 D4 F4 G4 F4 E4",
  },
  "cherubini-c-3v-lower-s4-middle": {
    upper: "C5 Bb4 A4 G4 Bb4 A4 C5 Bb4 C5",
    middle:
      "r/2 C4/2 | F4/2 D4/2 | ~/2 C4/2 | ~/2 E4/2 | ~/2 D4/2 | ~/2 F4/2 | G4/2 E4/2 | F4/2 F3/2 | G3/1",
  },
  "cherubini-c-3v-lower-s4-upper": {
    upper:
      "r/2 G4/2 | ~/2 F4/2 | ~/2 A4/2 | ~/2 G4/2 | ~/2 Bb4/2 | ~/2 A4/2 | C5/2 G4/2 | A4/2 Bb4/2 | C5/1",
    middle: "C4 B3 C4 E4 D4 F4 G4 F4 E4",
  },
  "cherubini-c-3v-lower-s5-middle": {
    upper: "C5 Bb4 A4 G4 Bb4 A4 C5 Bb4 C5",
    middle:
      "r/2 G4/2 | ~/4 F4/4 E4/4 D4/4 | C4/2 B3/4 A3/4 | B3/2 G3/2 | ~/2 D4/2 | ~/2 C4/4 D4/4 | E4/2 G4/2 | ~/4 F4/4 D4/2 | E4/1",
  },
  "cherubini-c-3v-lower-s5-upper": {
    upper:
      "r/2 E5/2 | ~/4 D5/4 C5/4 B4/4 | A4/2 C5/4 B4/4 | C5/2 B4/2 | ~/2 A4/4 G4/4 | A4/4 G4/8 A4/8 Bb4/4 C5/4 | E5/2 C5/2 | ~/4 D5/4 Bb4/2 | C5/1",
    middle: "C4 B3 C4 E4 D4 F4 G4 F4 E4",
  },
  "cherubini-c-3v-middle-s2-lower": {
    upper: "G4 B4 A4 G4 B4 C5 A4 G4 E4",
    lower:
      "r/2 C3/2 | B2/2 C3/2 | D3/2 F3/2 | G3/2 F3/2 | E3/2 G3/2 | A3/2 B3/2 | C4/2 A3/2 | B3/2 B2/2 | C3/1",
  },
  "cherubini-c-3v-middle-s2-upper": {
    upper:
      "r/2 C5/2 | G4/2 A4/2 | B4/2 A4/2 | G4/2 A4/2 | B4/2 G4/2 | A4/2 C5/2 | E5/2 C5/2 | D5/2 B4/2 | G4/1",
    lower: "C3 B2 D3 E3 B2 A2 C3 B2 C3",
  },
  "cherubini-c-3v-middle-s3-lower": {
    upper: "G4 B4 A4 G4 C5 B4 A4 B4 G4",
    lower:
      "r/4 C3/4 D3/4 E3/4 | D3/4 E3/4 F3/4 G3/4 | F3/4 E3/4 D3/4 F3/4 | G3/4 F3/4 E3/4 D3/4 | E3/4 D3/4 C3/4 E3/4 | D3/4 E3/4 F3/4 G3/4 | A3/4 Bb3/4 C4/4 C3/4 | D3/4 G2/4 A2/4 B2/4 | C3/1",
  },
  "cherubini-c-3v-middle-s3-upper": {
    upper:
      "r/4 E4/4 D4/4 C4/4 | G4/4 F4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 E4/4 | C4/4 D4/4 E4/4 C4/4 | D4/4 C4/4 D4/4 E4/4 | F4/4 G4/4 A4/4 G4/4 | A4/4 Bb4/4 C5/4 A4/4 | G4/4 F4/4 G4/4 F4/4 | G4/1",
    lower: "C3 B2 D3 E3 B2 A2 C3 B2 C3",
  },
  "cherubini-c-3v-middle-s4-lower": {
    upper: "G4 B4 A4 G4 B4 C5 A4 G4 E4",
    lower:
      "r/2 C3/2 | B2/2 D3/2 | ~/2 A2/2 | C3/2 E3/2 | ~/2 B2/2 | ~/2 A2/2 | ~/2 C3/2 | ~/2 B2/2 | C3/1",
  },
  "cherubini-c-3v-middle-s4-upper": {
    upper:
      "r/2 G4/2 | ~/2 B4/2 | ~/2 A4/2 | ~/2 G4/2 | ~/2 B4/2 | C5/2 A4/2 | ~/2 G4/2 | ~/2 D5/2 | G5/1",
    lower: "C3 B2 D3 E3 B2 A2 C3 B2 C3",
  },
  "cherubini-c-3v-middle-s5-lower": {
    upper: "C5 Bb4 A4 Bb4 C5 D5 C5 D5 G4",
    lower:
      "C3/2 A2/2 | ~/4 Bb2/4 G2/4 Bb2/4 | D3/2 A2/4 D3/4 | G2/2 G3/2 | ~/2 F3/4 E3/4 | D3/4 E3/4 F3/4 D3/4 | A2/2 C3/2 | ~/2 B2/2 | C3/1",
  },
  "cherubini-c-3v-middle-s5-upper": {
    upper:
      "r/2 G4/2 | ~/4 A4/4 B4/4 A4/4 | B4/2 C5/4 D5/4 | C5/2 B4/2 | ~/2 D5/2 | ~/2 C5/4 B4/4 | A4/2 G4/2 | ~/4 A4/4 B4/2 | E5/1",
    lower: "C3 B2 D3 E3 B2 A2 C3 B2 C3",
  },
  "cherubini-c-3v-upper-s2-lower": {
    middle: "C4 F4 A4 G4 Bb4 A4 A4 F4 E4",
    lower:
      "r/2 C3/2 | Bb2/2 D3/2 | A2/2 Bb2/2 | C3/2 C4/2 | Bb3/2 G3/2 | A3/2 Bb3/2 | C4/2 A3/2 | Bb3/2 Bb2/2 | C3/1",
  },
  "cherubini-c-3v-upper-s2-middle": {
    middle:
      "r/2 G4/2 | Bb4/2 G4/2 | A4/2 F4/2 | G4/2 E4/2 | D4/2 E4/2 | F4/2 G4/2 | A4/2 G4/2 | Bb4/2 A4/2 | G4/1",
    lower: "C3 Bb2 A2 C3 Bb2 D3 C3 Bb2 C3",
  },
  "cherubini-c-3v-upper-s3-lower": {
    middle: "C4 F4 A4 G4 Bb4 A4 A4 F4 E4",
    lower:
      "r/4 C3/4 D3/4 E3/4 | D3/4 E3/4 F3/4 E3/4 | D3/4 C3/4 D3/4 F3/4 | G3/4 F3/4 E3/4 D3/4 | Bb2/4 C3/4 D3/4 E3/4 | F3/4 G3/4 A3/4 G3/4 | A3/4 Bb3/4 C4/4 A3/4 | Bb3/4 A3/4 Bb3/4 Bb2/4 | C3/1",
  },
  "cherubini-c-3v-upper-s3-middle": {
    middle:
      "r/4 C4/4 D4/4 E4/4 | F4/4 E4/4 D4/4 C4/4 | A3/4 B3/4 C4/4 B3/4 | G3/4 A3/4 B3/4 A3/4 | B3/4 C4/4 D4/4 E4/4 | F4/4 E4/4 F4/4 G4/4 | A4/4 G4/4 F4/4 E4/4 | G4/4 F4/4 G4/4 F4/4 | E4/1",
    lower: "C3 Bb2 A2 G2 G2 A2 A2 B2 C3",
  },
  "cherubini-c-3v-upper-s4-lower": {
    middle: "C4 F4 A4 G4 Bb4 A4 A4 F4 E4",
    lower:
      "r/2 C3/2 | ~/2 Bb2/2 | A2/2 D3/2 | G2/2 G3/2 | ~/2 G2/2 | A2/2 D3/2 | ~/2 C3/2 | ~/2 Bb2/2 | C3/1",
  },
  "cherubini-c-3v-upper-s4-middle": {
    middle:
      "r/2 E4/2 | D4/2 F4/2 | ~/2 A4/2 | ~/2 G4/2 | ~/2 Bb4/2 | ~/2 A4/2 | ~/2 G4/2 | ~/2 F4/2 | C4/1",
    lower: "C3 Bb2 A2 C3 Bb2 D3 C3 Bb2 C3",
  },
  "cherubini-c-3v-upper-s5-lower": {
    middle: "C4 F4 A4 G4 Bb4 A4 A4 F4 E4",
    lower:
      "C3/2 F3/2 | ~/4 D3/8 E3/8 F3/2 | ~/2 E3/4 D3/4 | E3/2. C3/4 | G2/4 A2/4 Bb2/4 C3/4 | D3/4 E3/8 F3/8 G3/4 A3/4 | C4/2 C3/2 | ~/4 D3/4 Bb2/2 | C3/1",
  },
  "cherubini-c-3v-upper-s5-middle": {
    middle:
      "r/2 G4/2 | ~/4 A4/4 Bb4/4 A4/4 | F4/2 G4/4 A4/4 | G4/2 E4/2 | ~/2 D4/2 | ~/2 E4/4 F4/4 | G4/2 A4/2 | ~/4 G4/4 F4/2 | E4/1",
    lower: "C3 Bb2 A2 C3 Bb2 D3 C3 Bb2 C3",
  },
  "fux-a-3v-lower-s2-middle": {
    upper: "C5 A4 B4 A4 C5 B4 A4 B4 D5 A4 G#4 A4",
    middle:
      "r/2 E4/2 | C4/2 E4/2 | G4/2 D4/2 | F4/2 G4/2 | A4/2 E4/2 | G4/2 E4/2 | C4/2 D4/2 | G4/2 E4/2 | F4/2 G4/2 | A4/2 E4/2 | ~/2 D4/2 | E4/1",
  },
  "fux-a-3v-lower-s2-upper": {
    upper:
      "r/2 C5/2 | E5/2 F5/2 | G5/2 D5/2 | B4/2 D5/2 | E5/2 D5/2 | C5/2 B4/2 | A4/2 B4/2 | C5/2 B4/2 | D5/2 D4/2 | E4/2 A4/2 | B4/2 G#4/2 | A4/1",
    middle: "E4 E4 D4 F4 E4 G4 F4 G4 A4 E4 D4 E4",
  },
  "fux-a-3v-lower-s3-middle": {
    upper: "C5 A4 B4 A4 C5 B4 A4 B4 D5 A4 G#4 A4",
    middle:
      "r/4 E4/4 F4/4 E4/4 | C4/4 Bb3/4 C4/4 A3/4 | G3/4 A3/4 B3/4 G4/4 | F4/4 G4/4 A4/4 G4/4 | A4/4 G4/4 F4/4 E4/4 | G4/4 F4/4 E4/4 D4/4 | C4/4 Bb3/4 C4/4 D4/4 | G4/4 F4/4 E4/4 D4/4 | B3/4 C4/4 D4/4 F4/4 | E4/4 F4/4 G4/4 A4/4 | B4/4 A4/4 G#4/4 G#3/4 | E4/1",
  },
  "fux-a-3v-lower-s3-upper": {
    upper:
      "C5/4 B4/4 C5/4 D5/4 | E5/4 D5/4 C5/4 B4/4 | G4/4 A4/4 B4/4 A4/4 | B4/4 C5/4 D5/4 C5/4 | A4/4 B4/4 C5/4 B4/4 | C5/4 D5/4 E5/4 C5/4 | D5/4 E5/4 F5/4 E5/4 | C5/4 D5/4 E5/4 D5/4 | B4/4 C5/4 D5/4 C5/4 | A4/4 B4/4 C5/4 A4/4 | G4/4 B4/4 A4/4 G#4/4 | A4/1",
    middle: "E4 E4 D4 F4 E4 G4 F4 G4 F4 E4 D4 E4",
  },
  "fux-a-3v-lower-s4-middle": {
    upper: "C5 A4 B4 A4 C5 B4 A4 B4 D5 A4 G#4 A4",
    middle:
      "r/2 E4/2 | ~/2 C4/2 | D4/2 G4/2 | ~/2 F4/2 | ~/2 E4/2 | ~/2 G4/2 | ~/2 F4/2 | G4/2 E4/2 | F4/2 A4/2 | ~/2 E4/2 | ~/2 D4/2 | E4/1",
  },
  "fux-a-3v-lower-s4-upper": {
    upper:
      "r/2 C5/2 | ~/2 A4/2 | ~/2 G4/2 | F4/2 A4/2 | ~/2 G4/2 | ~/2 C5/2 | ~/2 D5/2 | ~/2 C5/2 | D5/2 F5/2 | G5/2 A5/2 | ~/2 G#5/2 | A5/1",
    middle: "E4 E4 D4 F4 E4 G4 F4 G4 A4 E4 D4 E4",
  },
  "fux-a-3v-lower-s5-middle": {
    upper: "C5 A4 B4 A4 C5 B4 A4 B4 D5 A4 G#4 A4",
    middle:
      "r/2 E4/2 | ~/4 D4/4 E4/4 F4/4 | G4/2 D4/4 C4/4 | D4/2 F4/2 | ~/2 E4/4 D4/4 | E4/4 F4/8 E4/8 F4/4 G4/4 | A4/4 G4/4 F4/4 D4/4 | G4/2 A4/4 B4/8 A4/8 | B4/2 A4/2 | ~/4 C5/4 E5/2 | ~/2 D5/2 | A4/1",
  },
  "fux-a-3v-lower-s5-upper": {
    upper:
      "r/2 A4/2 | ~/4 G4/4 A4/4 G4/4 | B4/2 A4/4 G4/4 | B4/2 A4/2 | ~/2 G4/4 A4/4 | G4/4 F4/8 E4/8 F4/4 G4/4 | A4/4 G4/4 A4/4 B4/4 | C5/2 B4/4 A4/8 G4/8 | F4/2 A4/2 | ~/4 G4/4 A4/2 | ~/2 G#4/2 | A4/1",
    middle: "E4 E4 D4 F4 E4 G4 F4 G4 A4 E4 D4 E4",
  },
  "fux-a-3v-middle-s2-lower": {
    upper: "A4 G4 F4 G4 A4 G4 Bb4 C5 Bb4 F4 E4 A4",
    lower:
      "r/2 A2/2 | E3/2 C3/2 | D3/2 C3/2 | B2/2 G2/2 | C3/2 A2/2 | E2/2 C3/2 | Bb2/2 D3/2 | C3/2 A2/2 | D3/2 E3/2 | F3/2 A3/2 | ~/2 G#3/2 | A3/1",
  },
  "fux-a-3v-middle-s2-upper": {
    upper:
      "r/2 C5/2 | G4/2 A4/2 | B4/2 A4/2 | G4/2 B4/2 | C5/2 B4/2 | A4/2 G4/2 | F4/2 G4/2 | A4/2 G4/2 | F4/2 G4/2 | A4/2 C5/2 | ~/2 B4/2 | E5/1",
    lower: "A2 E3 D3 B2 A2 C3 D3 C3 D3 A2 G#2 A2",
  },
  "fux-a-3v-middle-s3-lower": {
    upper: "E4 F4 G4 B4 C5 B4 A4 B4 D5 A4 B4 E4",
    lower:
      "r/4 A2/4 B2/4 C3/4 | A2/4 G2/4 A2/4 G2/4 | E2/4 F2/4 G2/4 F2/4 | G2/4 F2/4 G2/4 F2/4 | E2/4 F2/4 G2/4 A2/4 | G2/4 F2/4 E2/4 G2/4 | A2/4 G2/4 A2/4 G2/4 | E2/4 F2/4 G2/4 A2/4 | B2/4 C3/4 D3/4 E3/4 | F3/4 E3/4 D3/4 C3/4 | D3/4 B2/4 A2/4 G#2/4 | A2/1",
  },
  "fux-a-3v-middle-s3-upper": {
    upper:
      "r/4 A4/4 B4/4 C5/4 | A4/4 G4/4 F4/4 E4/4 | G4/4 F4/4 G4/4 F4/4 | G4/4 A4/4 Bb4/4 A4/4 | F4/4 G4/4 A4/4 G4/4 | E4/4 F4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 A4/4 | B4/4 A4/4 B4/4 C5/4 | D5/4 C5/4 D5/4 E5/4 | F5/4 E5/4 D5/4 C5/4 | E5/4 D5/4 E5/4 D5/4 | E5/1",
    lower: "A2 A2 B2 G2 A2 G2 F2 G2 F2 A2 G#2 A2",
  },
  "fux-a-3v-middle-s4-lower": {
    upper: "E4 F4 G4 B4 C5 B4 A4 B4 D5 A4 B4 E4",
    lower:
      "r/2 A3/2 | ~/2 A2/2 | B2/2 G2/2 | ~/2 B2/2 | ~/2 A2/2 | ~/2 G2/2 | A2/2 D3/2 | G2/2 G3/2 | ~/2 F3/2 | ~/2 A3/2 | ~/2 G#3/2 | A3/1",
  },
  "fux-a-3v-middle-s4-upper": {
    upper:
      "r/2 C5/2 | ~/2 A4/2 | ~/2 G4/2 | ~/2 B4/2 | ~/2 A4/2 | E4/2 G4/2 | A4/2 C5/2 | ~/2 B4/2 | D5/2 D4/2 | F4/2 E4/2 | ~/2 B4/2 | E5/1",
    lower: "A2 A2 B2 G2 A2 G2 F2 G2 F2 A2 G#2 A2",
  },
  "fux-a-3v-middle-s5-lower": {
    upper: "E4 F4 G4 B4 C5 B4 A4 B4 B4 A4 B4 E4",
    lower:
      "A3/2 A2/2 | ~/4 Bb2/4 C3/4 D3/4 | E3/2 D3/4 C3/4 | D3/2. C3/4 | A2/4 B2/4 C3/4 A2/4 | G2/2 F2/4 E2/4 | A2/4 G2/4 A2/4 G2/4 | E2/2 F2/4 G2/8 F2/8 | G2/2 F2/4 E2/4 | F2/2 A2/2 | ~/2 G#2/2 | A2/1",
  },
  "fux-a-3v-middle-s5-upper": {
    upper:
      "r/2 A4/2 | ~/4 G4/4 F4/4 E4/4 | F4/4 G4/4 A4/4 B4/4 | G4/2. B4/4 | C5/2 A4/2 | ~/2 G4/4 A4/4 | Bb4/2 A4/2 | ~/4 Bb4/8 A4/8 G4/2 | ~/4 A4/4 F4/2 | ~/4 G4/8 F4/8 E4/2 | ~/4 B4/8 A4/8 B4/2 | E5/1",
    lower: "A2 E3 D3 B2 A2 C3 D3 C3 D3 A2 G#2 A2",
  },
  "fux-a-3v-upper-s2-lower": {
    middle: "E4 C4 D4 F4 E4 G4 F4 G4 A4 E4 E4 A3",
    lower:
      "A3/2 C4/2 | A3/2 E3/2 | B3/2 G3/2 | D3/2 F3/2 | A3/2 E3/2 | C3/2 E3/2 | D3/2 F3/2 | C3/2 E3/2 | F3/2 D3/2 | E3/2 A3/2 | ~/2 G#3/2 | A3/1",
  },
  "fux-a-3v-upper-s2-middle": {
    middle:
      "r/2 E4/2 | C4/2 D4/2 | E4/2 D4/2 | F4/2 D4/2 | E4/2 F4/2 | E4/2 D4/2 | C4/2 D4/2 | E4/2 G4/2 | A4/2 F4/2 | E4/2 F4/2 | ~/2 E4/2 | A3/1",
    lower: "A2 A2 G2 F2 A2 G2 A2 G2 F2 A2 G#2 A2",
  },
  "fux-a-3v-upper-s3-lower": {
    middle: "C4 E4 F4 D4 E4 G4 F4 G4 A4 E4 E4 E4",
    lower:
      "A3/4 B3/4 C4/4 B3/4 | A3/4 G3/4 F3/4 E3/4 | D3/4 C3/4 D3/4 E3/4 | F3/4 G3/4 A3/4 Bb3/4 | A3/4 G3/4 A3/4 G3/4 | E3/4 F3/4 G3/4 F3/4 | D3/4 E3/4 F3/4 E3/4 | C3/4 D3/4 E3/4 C3/4 | F3/4 E3/4 D3/4 F3/4 | E3/4 D3/4 E3/4 F3/4 | G3/4 E3/4 G#3/4 G#2/4 | A2/1",
  },
  "fux-a-3v-upper-s3-middle": {
    middle:
      "r/4 E4/4 F4/4 E4/4 | G4/4 F4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 E4/4 | F4/4 E4/4 F4/4 D4/4 | G4/4 F4/4 G4/4 F4/4 | E4/4 D4/4 E4/4 D4/4 | B3/4 C4/4 D4/4 C4/4 | B3/4 C4/4 B3/4 C4/4 | D4/4 C4/4 D4/4 E4/4 | F4/4 E4/4 F4/4 E4/4 | G#4/4 A4/4 B4/4 G#4/4 | E5/1",
    lower: "A2 E3 D3 F3 E3 C3 D3 E3 F3 A3 G#3 A3",
  },
  "fux-a-3v-upper-s4-lower": {
    middle: "C4 E4 F4 D4 E4 G4 F4 G4 G4 E4 E4 E4",
    lower:
      "A2/2 C3/2 | ~/2 E3/2 | ~/2 D3/2 | ~/2 F3/2 | E3/2 C3/2 | ~/2 E3/2 | ~/2 D3/2 | ~/2 C3/2 | ~/2 B2/2 | A2/2 A3/2 | ~/2 G#3/2 | A3/1",
  },
  "fux-a-3v-upper-s4-middle": {
    middle:
      "r/2 E4/2 | ~/2 G4/2 | ~/2 F4/2 | ~/2 D4/2 | E4/2 G4/2 | ~/2 E4/2 | ~/2 D4/2 | ~/2 C4/2 | D4/2 F4/2 | ~/2 E4/2 | ~/2 B4/2 | E4/1",
    lower: "A2 E3 D3 F3 E3 C3 D3 E3 F3 A3 G#3 A3",
  },
  "fux-a-3v-upper-s5-lower": {
    middle: "C4 E4 F4 D4 E4 G4 F4 G4 A4 E4 E4 E4",
    lower:
      "A2/2 C3/2 | ~/4 D3/4 E3/2 | ~/4 F3/8 E3/8 D3/2 | ~/4 E3/4 F3/4 D3/4 | A2/2 B2/4 C3/4 | G2/2. C3/4 | D3/2 C3/4 Bb2/4 | G2/2 G3/4 F3/8 E3/8 | F3/2. D3/4 | E3/2 A3/2 | ~/2 G#3/2 | A3/1",
  },
  "fux-a-3v-upper-s5-middle": {
    middle:
      "r/2 E4/2 | ~/4 D4/4 E4/4 D4/4 | E4/2 D4/4 E4/4 | F4/2 A4/2 | ~/2 G4/4 F4/4 | E4/4 F4/8 E4/8 D4/4 C4/4 | A3/4 B3/4 C4/4 D4/4 | E4/2 D4/4 C4/8 Bb3/8 | A3/2 A4/2 | ~/4 G4/4 F4/2 | ~/2 E4/2 | A4/1",
    lower: "A2 A2 G2 F2 A2 G2 A2 G2 F2 A2 G#2 A2",
  },
  "fux-c-3v-lower-s2-middle": {
    upper: "C5 B4 A4 B4 C5 A4 B4 C5 D5 C5 B4 C5",
    middle:
      "r/2 C4/2 | G3/2 B3/2 | D4/2 C4/2 | B3/2 D4/2 | E4/2 G4/2 | F4/2 E4/2 | G4/2 E4/2 | G4/2 E4/2 | D4/2 F4/2 | G4/2 E4/2 | F4/2 D4/2 | E4/1",
  },
  "fux-c-3v-lower-s2-upper": {
    upper:
      "r/2 C5/2 | B4/2 C5/2 | D5/2 C5/2 | G4/2 B4/2 | C5/2 B4/2 | A4/2 C5/2 | E5/2 D5/2 | C5/2 B4/2 | A4/2 D5/2 | E5/2 C5/2 | D5/2 Bb4/2 | C5/1",
    middle: "C4 G4 F4 E4 G4 F4 E4 G4 F4 G4 Bb4 G4",
  },
  "fux-c-3v-lower-s3-middle": {
    upper: "G4 C5 D5 E5 C5 A4 B4 C5 D5 E5 B4 C5",
    middle:
      "r/4 E4/4 F4/4 G4/4 | E4/4 F4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 A4/4 | B4/4 A4/4 G4/4 E4/4 | G4/4 F4/4 G4/4 F4/4 | E4/4 F4/4 E4/4 D4/4 | B3/4 C4/4 D4/4 E4/4 | C4/4 D4/4 E4/4 G4/4 | A4/4 G4/4 A4/4 G4/4 | E4/4 F4/4 G4/4 A4/4 | B4/4 C5/4 D5/4 D4/4 | E4/1",
  },
  "fux-c-3v-lower-s3-upper": {
    upper:
      "r/4 C5/4 B4/4 A4/4 | G4/4 A4/4 B4/4 C5/4 | D5/4 C5/4 B4/4 A4/4 | G4/4 A4/4 B4/4 A4/4 | B4/4 A4/4 B4/4 C5/4 | A4/4 B4/4 C5/4 D5/4 | E5/4 D5/4 E5/4 D5/4 | E5/4 F5/4 G5/4 F5/4 | D5/4 E5/4 F5/4 E5/4 | C5/4 D5/4 E5/4 C5/4 | B4/4 D5/4 C5/4 B4/4 | C5/1",
    middle: "E4 G4 F4 E4 G4 F4 E4 G4 F4 G4 F4 E4",
  },
  "fux-c-3v-lower-s4-middle": {
    upper: "C5 B4 A4 B4 C5 A4 B4 C5 D5 C5 B4 C5",
    middle:
      "r/2 E4/2 | ~/2 G4/2 | ~/2 F4/2 | ~/2 E4/2 | ~/2 C4/2 | ~/2 E4/2 | ~/2 D4/2 | C4/2 E4/2 | D4/2 A4/2 | ~/2 G4/2 | ~/2 F4/2 | E4/1",
  },
  "fux-c-3v-lower-s4-upper": {
    upper:
      "r/2 G4/2 | ~/2 E4/2 | ~/2 D4/2 | E4/2 G4/2 | ~/2 B4/2 | ~/2 A4/2 | B4/2 G4/2 | ~/2 B4/2 | ~/2 A4/2 | G4/2 C5/2 | D5/2 Bb4/2 | C5/1",
    middle: "C4 G4 F4 E4 G4 F4 E4 G4 F4 G4 Bb4 G4",
  },
  "fux-c-3v-lower-s5-middle": {
    upper: "G4 C5 D5 E5 C5 A4 B4 C5 D5 E5 B4 C5",
    middle:
      "r/2 G4/2 | ~/2 C5/2 | ~/4 B4/4 A4/2 | ~/4 B4/8 A4/8 G4/2 | ~/4 A4/4 B4/4 C5/4 | F4/4 G4/4 A4/4 F4/4 | E4/2 G4/2 | ~/4 F4/4 G4/2 | ~/4 F4/4 G4/4 A4/4 | G4/2 B4/2 | ~/2 D5/2 | G4/1",
  },
  "fux-c-3v-lower-s5-upper": {
    upper:
      "r/2 E4/2 | ~/4 G4/8 A4/8 B4/2 | ~/2 A4/2 | ~/2 G4/4 A4/4 | B4/4 C5/4 B4/4 C5/4 | A4/2 B4/4 C5/4 | E5/4 D5/4 C5/4 B4/4 | C5/2 B4/4 G4/4 | A4/2 B4/4 C5/8 B4/8 | C5/2 B4/2 | ~/4 A4/4 B4/2 | C5/1",
    middle: "E4 G4 F4 E4 G4 F4 E4 G4 F4 G4 F4 G4",
  },
  "fux-c-3v-middle-s2-lower": {
    upper: "E4 G4 A4 B4 C5 C5 E5 C5 A4 C5 B4 C5",
    lower:
      "r/2 C3/2 | G2/2 C3/2 | A2/2 D3/2 | B2/2 G2/2 | A2/2 B2/2 | C3/2 A2/2 | C3/2 D3/2 | E3/2 C3/2 | D3/2 F3/2 | C3/2 E3/2 | G3/2 G2/2 | C3/1",
  },
  "fux-c-3v-middle-s2-upper": {
    upper:
      "r/2 C5/2 | Bb4/2 C5/2 | D5/2 C5/2 | E5/2 F5/2 | G5/2 F5/2 | E5/2 C5/2 | D5/2 Bb4/2 | A4/2 G4/2 | Bb4/2 A4/2 | C5/2 A4/2 | Bb4/2 G4/2 | C5/1",
    lower: "C3 G3 F3 E3 C3 C3 Bb2 C3 D3 C3 Bb2 C3",
  },
  "fux-c-3v-middle-s3-lower": {
    upper: "C5 B4 A4 B4 A4 C5 D5 C5 Bb4 C5 G4 E4",
    lower:
      "r/4 C3/4 D3/4 E3/4 | G3/4 F3/4 E3/4 G3/4 | A3/4 G3/4 F3/4 A3/4 | E3/4 D3/4 E3/4 D3/4 | C3/4 B2/4 C3/4 B2/4 | A2/4 B2/4 C3/4 B2/4 | G2/4 A2/4 B2/4 G2/4 | A2/4 B2/4 C3/4 E3/4 | D3/4 C3/4 D3/4 C3/4 | A2/4 Bb2/4 C3/4 A2/4 | Bb2/4 G2/4 A2/4 Bb2/4 | C3/1",
  },
  "fux-c-3v-middle-s3-upper": {
    upper:
      "r/4 C5/4 D5/4 E5/4 | B4/4 A4/4 B4/4 C5/4 | D5/4 C5/4 D5/4 C5/4 | E5/4 F5/4 G5/4 F5/4 | G5/4 F5/4 G5/4 A5/4 | E5/4 D5/4 C5/4 A4/4 | D5/4 C5/4 Bb4/4 A4/4 | G4/4 A4/4 G4/4 A4/4 | Bb4/4 A4/4 G4/4 F4/4 | G4/4 A4/4 Bb4/4 C5/4 | D5/4 E5/4 F5/4 G5/4 | E5/1",
    lower: "C3 G3 F3 E3 C3 C3 Bb2 C3 D3 C3 Bb2 C3",
  },
  "fux-c-3v-middle-s4-lower": {
    upper: "E4 G4 A4 B4 C5 C5 E5 C5 A4 C5 B4 C5",
    lower:
      "r/2 C3/2 | ~/2 E3/2 | ~/2 D3/2 | B2/2 G2/2 | A2/2 C3/2 | ~/2 A2/2 | C3/2 E3/2 | ~/2 A2/2 | ~/2 D3/2 | E3/2 C3/2 | D3/2 G3/2 | C3/1",
  },
  "fux-c-3v-middle-s4-upper": {
    upper:
      "r/2 E4/2 | ~/2 G4/2 | A4/2 F4/2 | C5/2 B4/2 | ~/2 A4/2 | ~/2 C5/2 | D5/2 G4/2 | ~/2 A4/2 | ~/2 Bb4/2 | ~/2 A4/2 | ~/2 G4/2 | E4/1",
    lower: "C3 G3 F3 E3 C3 C3 Bb2 C3 D3 C3 Bb2 C3",
  },
  "fux-c-3v-middle-s5-lower": {
    upper: "G4 A4 B4 C5 E5 D5 C5 E5 D5 C5 G4 E4",
    lower:
      "r/2 C3/2 | ~/2 A2/2 | ~/2 G2/4 F2/4 | E2/2. F2/4 | G2/2 A2/4 A3/8 G3/8 | F3/4 E3/4 D3/4 F3/4 | E3/2. D3/4 | C3/2 Bb2/4 A2/4 | F2/2. G2/4 | A2/2 C3/2 | ~/2 B2/2 | C3/1",
  },
  "fux-c-3v-middle-s5-upper": {
    upper:
      "r/2 G5/2 | ~/4 F5/4 G5/4 F5/4 | D5/4 E5/4 F5/4 E5/4 | C5/2. D5/4 | E5/2 C5/2 | ~/2 B4/4 A4/4 | D5/2 G4/2 | ~/4 A4/8 Bb4/8 C5/2 | ~/4 D5/4 Bb4/2 | ~/4 C5/8 Bb4/8 A4/2 | ~/4 Bb4/8 A4/8 G4/2 | E4/1",
    lower: "C3 G3 F3 E3 C3 C3 Bb2 C3 D3 C3 Bb2 C3",
  },
  "fux-c-3v-upper-s2-lower": {
    middle: "G4 E4 A4 G4 A4 C5 B4 G4 F4 G4 G4 E4",
    lower:
      "C3/2 E3/2 | C3/2 A2/2 | A3/2 D3/2 | E3/2 D3/2 | C3/2 B2/2 | A2/2 C3/2 | E3/2 B2/2 | C3/2 B2/2 | A2/2 B2/2 | C3/2 G2/2 | ~/2 B2/2 | C3/1",
  },
  "fux-c-3v-upper-s2-middle": {
    middle:
      "r/2 E4/2 | G4/2 E4/2 | D4/2 C4/2 | B3/2 C4/2 | E4/2 D4/2 | C4/2 E4/2 | D4/2 B3/2 | E4/2 G4/2 | F4/2 G4/2 | A4/2 G4/2 | B4/2 G4/2 | C5/1",
    lower: "C3 C3 D3 E3 C3 A2 B2 C3 D3 C3 B2 C3",
  },
  "fux-c-3v-upper-s3-lower": {
    middle: "G3 C4 A3 G3 C4 C4 E4 C4 B3 C4 B3 C4",
    lower:
      "C3/4 D3/4 E3/4 D3/4 | C3/4 D3/4 E3/4 C3/4 | D3/4 E3/4 F3/4 E3/4 | C3/4 D3/4 E3/4 D3/4 | E3/4 D3/4 C3/4 B2/4 | C3/4 B2/4 C3/4 B2/4 | C3/4 D3/4 E3/4 D3/4 | E3/4 D3/4 E3/4 C3/4 | D3/4 E3/4 F3/4 G3/4 | A3/4 G3/4 F3/4 E3/4 | G3/4 F3/4 G3/4 G2/4 | C3/1",
  },
  "fux-c-3v-upper-s3-middle": {
    middle:
      "r/4 E4/4 F4/4 G4/4 | E4/4 F4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 E4/4 | D4/4 E4/4 F4/4 G4/4 | A4/4 G4/4 F4/4 E4/4 | F4/4 E4/4 D4/4 C4/4 | D4/4 E4/4 F4/4 G4/4 | A4/4 Bb4/4 C5/4 Bb4/4 | A4/4 G4/4 F4/4 E4/4 | C4/4 D4/4 E4/4 F4/4 | G4/4 F4/4 E4/4 D4/4 | E4/1",
    lower: "C3 C3 D3 Bb2 C3 A2 Bb2 C3 D3 C3 Bb2 C3",
  },
  "fux-c-3v-upper-s4-lower": {
    middle: "G4 E4 A4 G4 A4 C5 B4 G4 F4 G4 G4 E4",
    lower:
      "C3/2 E3/2 | ~/2 C3/2 | D3/2 F3/2 | ~/2 E3/2 | C3/2 A2/2 | ~/2 C3/2 | E3/2 E2/2 | ~/2 G2/2 | A2/2 Bb2/2 | G2/2 C3/2 | ~/2 Bb2/2 | C3/1",
  },
  "fux-c-3v-upper-s4-middle": {
    middle:
      "r/2 E4/2 | ~/2 C4/2 | ~/2 B3/2 | ~/2 C4/2 | ~/2 E4/2 | ~/2 F4/2 | G4/2 B4/2 | ~/2 A4/2 | ~/2 B4/2 | ~/2 A4/2 | ~/2 G4/2 | C5/1",
    lower: "C3 C3 D3 E3 C3 A2 B2 C3 D3 C3 B2 C3",
  },
  "fux-c-3v-upper-s5-lower": {
    middle: "G4 E4 A4 G4 A4 C5 B4 G4 F4 G4 G4 E4",
    lower:
      "C3/2 E3/2 | ~/4 F3/8 G3/8 A3/2 | ~/4 F3/4 G3/4 A3/4 | Bb3/4 A3/4 G3/4 E3/4 | C4/2. Bb3/4 | A3/4 G3/8 F3/8 E3/4 D3/4 | E3/2. D3/4 | C3/2 E3/2 | ~/4 F3/4 D3/2 | ~/2 C3/2 | ~/4 B2/8 C3/8 B2/2 | C3/1",
  },
  "fux-c-3v-upper-s5-middle": {
    middle:
      "r/2 C5/2 | ~/4 Bb4/4 A4/4 G4/4 | F4/2 E4/4 D4/4 | C4/2 B3/2 | ~/2 A3/2 | ~/2 B3/4 C4/4 | D4/2. B3/4 | E4/2 C4/2 | ~/2 B3/2 | ~/4 A3/4 G3/2 | ~/4 A3/4 B3/2 | G3/1",
    lower: "C3 C3 D3 E3 C3 A2 B2 C3 D3 C3 B2 C3",
  },
  "fux-d-3v-lower-s2-middle": {
    upper: "F5 D5 C5 D5 E5 D5 C5 B4 D5 C#5 D5",
    middle:
      "r/2 D4/2 | A4/2 F4/2 | G4/2 E4/2 | F4/2 A4/2 | G4/2 E4/2 | F4/2 D4/2 | E4/2 F4/2 | G4/2 E4/2 | F4/2 D4/2 | E4/2 G4/2 | A4/1",
  },
  "fux-d-3v-lower-s2-upper": {
    upper:
      "r/2 D5/2 | C5/2 A4/2 | B4/2 C5/2 | D5/2 C5/2 | B4/2 C5/2 | D5/2 C5/2 | A4/2 C5/2 | Bb4/2 C5/2 | D5/2 C5/2 | E5/2 C#5/2 | D5/1",
    middle: "F4 A4 G4 A4 G4 A4 E4 G4 A4 E4 A4",
  },
  "fux-d-3v-lower-s3-middle": {
    upper: "F5 D5 C5 D5 E5 D5 C5 B4 D5 C#5 D5",
    middle:
      "F4/4 E4/4 F4/4 G4/4 | A4/4 G4/4 F4/4 D4/4 | G4/4 F4/4 E4/4 D4/4 | Bb3/4 C4/4 D4/4 C4/4 | Bb3/4 A3/4 Bb3/4 A3/4 | F3/4 G3/4 A3/4 B3/4 | C4/4 B3/4 C4/4 B3/4 | G3/4 A3/4 B3/4 D4/4 | A3/4 B3/4 C4/4 D4/4 | E4/4 D4/4 E4/4 C#4/4 | A4/1",
  },
  "fux-d-3v-lower-s3-upper": {
    upper:
      "r/4 A4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 A4/4 | B4/4 A4/4 B4/4 C5/4 | D5/4 C5/4 D5/4 C5/4 | B4/4 A4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 E4/4 | C4/4 D4/4 E4/4 D4/4 | E4/4 F4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 A4/4 | B4/4 A4/4 B4/4 C#5/4 | D5/1",
    middle: "F4 A4 G4 A4 G4 A4 E4 G4 A4 E4 A4",
  },
  "fux-d-3v-lower-s4-middle": {
    upper: "F5 D5 C5 D5 E5 D5 C5 B4 D5 C#5 D5",
    middle:
      "r/2 F4/2 | ~/2 A4/2 | ~/2 G4/2 | ~/2 F4/2 | G4/2 E4/2 | F4/2 A4/2 | ~/2 C5/2 | G4/2 E4/2 | F4/2 A4/2 | ~/2 G4/2 | A4/1",
  },
  "fux-d-3v-lower-s4-upper": {
    upper:
      "r/2 F5/2 | ~/2 C5/2 | ~/2 E5/2 | F5/2 D5/2 | ~/2 E5/2 | ~/2 D5/2 | ~/2 C5/2 | D5/2 E5/2 | ~/2 D5/2 | ~/2 C#5/2 | D5/1",
    middle: "D4 C4 C4 D4 Bb3 A3 C4 Bb3 A3 G3 A3",
  },
  "fux-d-3v-lower-s5-middle": {
    upper: "F5 D5 C5 D5 E5 D5 C5 B4 D5 C#5 D5",
    middle:
      "r/2 A3/2 | ~/4 B3/4 C4/4 D4/4 | E4/2 D4/4 C4/4 | F4/2 Bb3/2 | ~/2 Bb4/2 | ~/2 A4/4 G4/4 | E4/2. F4/4 | G4/2 B4/2 | ~/2 A4/2 | ~/4 G4/8 A4/8 G4/2 | A4/1",
  },
  "fux-d-3v-lower-s5-upper": {
    upper:
      "r/2 D5/2 | ~/4 C5/4 Bb4/4 A4/4 | C5/2 D5/4 E5/4 | F5/2 D5/2 | ~/2 E5/2 | ~/2 D5/4 C5/4 | A4/2. C5/4 | Bb4/2 D5/2 | ~/2 C5/2 | ~/4 E5/8 D5/8 C#5/2 | D5/1",
    middle: "F4 A4 G4 A4 G4 A4 E4 G4 A4 E4 A4",
  },
  "fux-d-3v-middle-s2-lower": {
    upper: "F4 A4 C5 B4 B4 D5 C5 E5 D5 C#5 D5",
    lower:
      "r/2 D3/2 | A2/2 D3/2 | E3/2 C3/2 | D3/2 C3/2 | B2/2 E3/2 | F3/2 D3/2 | F3/2 A3/2 | E3/2 C3/2 | D3/2 Bb2/2 | ~/2 A2/2 | D3/1",
  },
  "fux-d-3v-middle-s2-upper": {
    upper:
      "r/2 F4/2 | A4/2 Bb4/2 | A4/2 G4/2 | D5/2 C5/2 | B4/2 C5/2 | B4/2 A4/2 | C5/2 A4/2 | B4/2 D5/2 | B4/2 A4/2 | ~/2 E5/2 | A4/1",
    lower: "D3 D3 C3 B2 E3 D3 C3 B2 D3 C#3 D3",
  },
  "fux-d-3v-middle-s3-lower": {
    upper: "F4 A4 C5 B4 B4 D5 C5 E5 D5 C#5 D5",
    lower:
      "r/4 D3/4 C3/4 Bb2/4 | A2/4 Bb2/4 C3/4 D3/4 | E3/4 D3/4 C3/4 B2/4 | G2/4 A2/4 B2/4 A2/4 | G2/4 A2/4 B2/4 E2/4 | F2/4 G2/4 A2/4 B2/4 | C3/4 D3/4 E3/4 F3/4 | E3/4 F3/4 G3/4 G2/4 | Bb2/4 A2/4 Bb2/4 D3/4 | E3/4 A2/4 A3/4 A2/4 | D3/1",
  },
  "fux-d-3v-middle-s3-upper": {
    upper:
      "r/4 F5/4 E5/4 D5/4 | Bb4/4 A4/4 Bb4/4 A4/4 | G4/4 F4/4 G4/4 C5/4 | D5/4 C5/4 Bb4/4 A4/4 | G4/4 F4/4 E4/4 G4/4 | A4/4 B4/4 A4/4 B4/4 | C5/4 B4/4 A4/4 C5/4 | D5/4 C5/4 D5/4 E5/4 | F5/4 E5/4 D5/4 Bb4/4 | A4/4 E5/4 D5/4 C#5/4 | A5/1",
    lower: "D3 D3 E3 F3 E3 D3 C3 Bb2 D3 C#3 D3",
  },
  "fux-d-3v-middle-s4-lower": {
    upper: "A4 Bb4 A4 G4 Bb4 C5 D5 D5 Bb4 A4 A4",
    lower:
      "r/2 D3/2 | Bb2/2 D3/2 | ~/2 C3/2 | ~/2 Bb2/2 | ~/2 Bb3/2 | ~/2 A3/2 | F3/2 D3/2 | Bb3/2 Bb2/2 | ~/2 D3/2 | ~/2 C#3/2 | D3/1",
  },
  "fux-d-3v-middle-s4-upper": {
    upper:
      "r/2 F4/2 | ~/2 A4/2 | ~/2 G4/2 | ~/2 B4/2 | ~/2 C5/2 | ~/2 B4/2 | C5/2 A4/2 | B4/2 D5/2 | ~/2 B4/2 | ~/2 A4/2 | D4/1",
    lower: "D3 D3 C3 B2 E3 D3 C3 B2 D3 C#3 D3",
  },
  "fux-d-3v-middle-s5-lower": {
    upper: "D5 Bb4 A4 G4 C5 Bb4 C5 D5 A4 E5 A4",
    lower:
      "r/2 D3/2 | ~/4 C3/4 Bb2/4 D3/4 | C3/2 A2/4 C3/4 | B2/2 G3/2 | ~/2 F3/4 E3/4 | D3/4 E3/8 D3/8 C3/4 Bb2/4 | A2/4 Bb2/4 C3/4 A2/4 | Bb2/2 C3/4 D3/8 C3/8 | D3/2 A2/2 | ~/4 B2/4 C#3/2 | D3/1",
  },
  "fux-d-3v-middle-s5-upper": {
    upper:
      "r/2 A4/2 | ~/4 Bb4/4 A4/4 Bb4/4 | A4/2 G4/4 A4/4 | G4/2 B4/2 | ~/2 A4/4 G4/4 | A4/4 G4/8 A4/8 B4/4 A4/4 | C5/4 B4/4 A4/4 C5/4 | D5/2 C5/4 B4/8 A4/8 | B4/2 A4/2 | ~/4 G4/4 A4/2 | D4/1",
    lower: "D3 D3 C3 B2 E3 D3 C3 B2 D3 C#3 D3",
  },
  "fux-d-3v-upper-s2-lower": {
    middle: "A3 C4 B3 A3 B3 D4 E4 D4 A3 A3 A3",
    lower:
      "D3/2 F3/2 | A3/2 F3/2 | G3/2 G2/2 | D3/2 C3/2 | B2/2 E3/2 | F3/2 D3/2 | C3/2 A2/2 | B2/2 C3/2 | D3/2 A2/2 | ~/2 C#3/2 | D3/1",
  },
  "fux-d-3v-upper-s2-middle": {
    middle:
      "r/2 D4/2 | C4/2 D4/2 | E4/2 G4/2 | A4/2 F4/2 | C5/2 Bb4/2 | A4/2 Bb4/2 | C5/2 C4/2 | D4/2 C4/2 | B3/2 D4/2 | E4/2 C#4/2 | A3/1",
    lower: "D3 A3 G3 F3 E3 F3 C3 B2 D3 C#3 D3",
  },
  "fux-d-3v-upper-s3-lower": {
    middle: "A3 D4 C4 B3 E4 D4 E4 D4 A3 A3 A3",
    lower:
      "D3/4 C3/4 D3/4 C3/4 | D3/4 E3/4 F3/4 E3/4 | C3/4 D3/4 E3/4 F3/4 | G3/4 F3/4 E3/4 D3/4 | E3/4 D3/4 E3/4 C3/4 | F3/4 E3/4 D3/4 C3/4 | A2/4 Bb2/4 C3/4 A2/4 | Bb2/4 A2/4 Bb2/4 C3/4 | D3/4 C3/4 D3/4 A2/4 | C3/4 A2/4 B2/4 C#3/4 | D3/1",
  },
  "fux-d-3v-upper-s3-middle": {
    middle:
      "r/4 F4/4 E4/4 D4/4 | C4/4 D4/4 E4/4 F4/4 | G4/4 A4/4 B4/4 C5/4 | D5/4 C5/4 B4/4 A4/4 | G4/4 F4/4 E4/4 D4/4 | C4/4 B3/4 A3/4 B3/4 | C4/4 D4/4 E4/4 F4/4 | G4/4 F4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 G4/4 | A4/4 G4/4 A4/4 G4/4 | A4/1",
    lower: "D3 A3 G3 F3 E3 F3 C3 B2 D3 C#3 D3",
  },
  "fux-d-3v-upper-s4-lower": {
    middle: "A3 C4 B3 A3 B3 D4 E4 D4 A3 A3 A3",
    lower:
      "D3/2 F3/2 | ~/2 A3/2 | ~/2 G3/2 | ~/2 F3/2 | ~/2 E3/2 | F3/2 D3/2 | ~/2 C3/2 | ~/2 B2/2 | A2/2 D3/2 | ~/2 C#3/2 | D3/1",
  },
  "fux-d-3v-upper-s4-middle": {
    middle:
      "r/2 D4/2 | ~/2 F4/2 | A4/2 G4/2 | ~/2 F4/2 | ~/2 E4/2 | ~/2 D4/2 | E4/2 C4/2 | G4/2 D4/2 | ~/2 F4/2 | A4/2 E4/2 | A3/1",
    lower: "D3 Bb2 C3 D3 C3 D3 C3 Bb2 D3 C#3 D3",
  },
  "fux-d-3v-upper-s5-lower": {
    middle: "A3 D4 C4 B3 E4 D4 E4 B3 A3 A3 A3",
    lower:
      "D3/2 F3/2 | ~/2 E3/4 D3/4 | E3/4 D3/4 C3/4 E3/4 | G3/2. F3/4 | E3/4 F3/8 E3/8 F3/4 G3/4 | Bb3/2 Bb2/4 C3/8 D3/8 | C3/2. D3/4 | E3/4 F3/4 G3/4 E3/4 | A3/2 A2/2 | ~/4 B2/4 C#3/2 | D3/1",
  },
  "fux-d-3v-upper-s5-middle": {
    middle:
      "r/2 A3/2 | ~/4 B3/4 C4/4 D4/4 | E4/2 F4/4 G4/4 | A4/2 D5/2 | ~/2 C5/2 | ~/2 B4/4 A4/4 | C5/2. A4/4 | B4/2 D5/2 | ~/2 B4/2 | ~/4 A4/8 G4/8 A4/2 | D4/1",
    lower: "D3 A3 G3 F3 E3 F3 C3 B2 D3 C#3 D3",
  },
  "fux-e-3v-lower-s2-middle": {
    upper: "B4 A4 B4 A4 C5 A4 B4 C5 D5 E5",
    middle:
      "r/2 G4/2 | E4/2 C4/2 | F4/2 D4/2 | E4/2 D4/2 | C4/2 D4/2 | E4/2 F4/2 | E4/2 F4/2 | G4/2 E4/2 | D4/2 A4/2 | E4/1",
  },
  "fux-e-3v-lower-s2-upper": {
    upper:
      "r/2 B4/2 | A4/2 G4/2 | B4/2 D5/2 | A4/2 B4/2 | C5/2 B4/2 | A4/2 C5/2 | E5/2 D5/2 | C5/2 E5/2 | C5/2 D5/2 | E5/1",
    middle: "B3 C4 B3 C4 E4 F4 E4 G4 A4 B4",
  },
  "fux-e-3v-lower-s3-middle": {
    upper: "B4 C5 B4 C5 C5 C5 B4 C5 D5 E5",
    middle:
      "r/4 E4/4 F4/4 G4/4 | A4/4 G4/4 F4/4 E4/4 | F4/4 E4/4 D4/4 C4/4 | A3/4 Bb3/4 C4/4 D4/4 | E4/4 F4/4 E4/4 D4/4 | C4/4 Bb3/4 C4/4 F4/4 | G4/4 F4/4 G4/4 F4/4 | G4/4 F4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 A4/4 | B4/1",
  },
  "fux-e-3v-lower-s3-upper": {
    upper:
      "r/4 Bb4/4 C5/4 Bb4/4 | C5/4 Bb4/4 C5/4 Bb4/4 | A4/4 Bb4/4 C5/4 D5/4 | E5/4 D5/4 C5/4 B4/4 | C5/4 B4/4 C5/4 B4/4 | C5/4 D5/4 E5/4 D5/4 | E5/4 D5/4 C5/4 B4/4 | C5/4 D5/4 E5/4 D5/4 | C5/4 B4/4 C5/4 D5/4 | E5/1",
    middle: "E4 G4 F4 G4 F4 E4 E4 G4 A4 E4",
  },
  "fux-e-3v-lower-s4-middle": {
    upper: "B4 A4 B4 A4 C5 A4 B4 C5 D5 E5",
    middle:
      "r/2 B3/2 | C4/2 A3/2 | F3/2 F4/2 | ~/2 E4/2 | ~/2 F4/2 | ~/2 E4/2 | ~/2 D4/2 | E4/2 G4/2 | F4/2 A4/2 | E4/1",
  },
  "fux-e-3v-lower-s4-upper": {
    upper:
      "r/2 G4/2 | ~/2 A4/2 | B4/2 D5/2 | E5/2 C5/2 | ~/2 E5/2 | C5/2 A4/2 | B4/2 G4/2 | ~/2 C5/2 | ~/2 D5/2 | E5/1",
    middle: "B3 C4 B3 C4 E4 F4 E4 G4 A4 B4",
  },
  "fux-e-3v-lower-s5-middle": {
    upper: "B4 C5 B4 C5 C5 C5 B4 C5 D5 E5",
    middle:
      "r/2 E4/2 | ~/4 F4/4 G4/2 | ~/2 F4/2 | ~/4 E4/4 F4/4 G4/4 | A4/2 F4/2 | ~/4 E4/4 F4/4 E4/4 | G4/2 F4/4 E4/4 | G4/2 C5/2 | ~/4 B4/4 A4/2 | B4/1",
  },
  "fux-e-3v-lower-s5-upper": {
    upper:
      "r/2 E4/2 | ~/4 D4/4 E4/4 G4/4 | B4/2 A4/4 G4/4 | A4/2 C5/2 | ~/2 A4/2 | ~/2 G4/4 F4/4 | G4/2. F4/4 | E4/2 C5/2 | ~/4 B4/8 C5/8 D5/2 | E5/1",
    middle: "B3 C4 B3 C4 E4 F4 E4 G4 A4 B4",
  },
  "fux-e-3v-middle-s2-lower": {
    upper: "G4 F4 G4 A4 A4 C5 D5 C5 A4 E5",
    lower:
      "r/2 E3/2 | F3/2 A3/2 | G3/2 B3/2 | A3/2 B3/2 | C4/2 B3/2 | A3/2 C4/2 | B3/2 G3/2 | A3/2 E3/2 | ~/2 D3/2 | E3/1",
  },
  "fux-e-3v-middle-s2-upper": {
    upper:
      "r/2 Bb4/2 | A4/2 C5/2 | G4/2 Bb4/2 | A4/2 G4/2 | F4/2 A4/2 | C5/2 A4/2 | Bb4/2 G4/2 | A4/2 C5/2 | Bb4/2 A4/2 | E4/1",
    lower: "E3 F3 Bb2 C3 D3 C3 Bb2 A2 D3 E3",
  },
  "fux-e-3v-middle-s3-lower": {
    upper: "G4 F4 G4 A4 A4 C5 D5 C5 A4 E5",
    lower:
      "r/4 E3/4 D3/4 C3/4 | A2/4 G2/4 A2/4 F2/4 | Bb2/4 A2/4 Bb2/4 A2/4 | F2/4 G2/4 A2/4 Bb2/4 | C3/4 Bb2/4 A2/4 G2/4 | A2/4 Bb2/4 C3/4 Bb2/4 | G2/4 A2/4 Bb2/4 G2/4 | A2/4 Bb2/4 C3/4 A2/4 | A3/4 G3/4 A3/4 D3/4 | E3/1",
  },
  "fux-e-3v-middle-s3-upper": {
    upper:
      "r/4 G4/4 A4/4 B4/4 | A4/4 G4/4 A4/4 G4/4 | F4/4 G4/4 A4/4 G4/4 | E4/4 F4/4 G4/4 E4/4 | F4/4 G4/4 A4/4 B4/4 | C5/4 B4/4 C5/4 B4/4 | C5/4 B4/4 A4/4 G4/4 | A4/4 B4/4 C5/4 B4/4 | A4/4 B4/4 A4/4 B4/4 | E5/1",
    lower: "E3 F3 D3 E3 D3 C3 E3 C3 D3 E3",
  },
  "fux-e-3v-middle-s4-lower": {
    upper: "G4 A4 B4 C5 F4 C5 B4 C5 B4 B4",
    lower:
      "r/2 E2/2 | F2/2 A2/2 | ~/2 G2/2 | A2/2 C3/2 | D3/2 A2/2 | ~/2 C3/2 | E3/2 B2/2 | A2/2 E3/2 | ~/2 D3/2 | E3/1",
  },
  "fux-e-3v-middle-s4-upper": {
    upper:
      "r/2 B4/2 | ~/2 A4/2 | ~/2 G4/2 | ~/2 A4/2 | ~/2 F4/2 | ~/2 E4/2 | ~/2 D4/2 | E4/2 A4/2 | ~/2 B4/2 | E4/1",
    lower: "E3 F3 Bb2 C3 D3 C3 Bb2 A2 D3 E3",
  },
  "fux-e-3v-middle-s5-lower": {
    upper: "G4 F4 G4 A4 A4 C5 D5 C5 A4 E5",
    lower:
      "r/2 E3/2 | ~/4 D3/4 E3/4 F3/4 | Bb2/2 Bb3/4 G3/4 | C4/2 A3/2 | ~/2 F3/2 | ~/2 G3/4 A3/4 | Bb3/2. G3/4 | A3/2 E3/2 | ~/4 D3/8 E3/8 D3/2 | E3/1",
  },
  "fux-e-3v-middle-s5-upper": {
    upper:
      "r/2 B4/2 | ~/4 A4/4 B4/4 C5/4 | F5/4 E5/4 F5/4 D5/4 | E5/2. G5/4 | F5/2 A5/2 | ~/2 G5/4 F5/4 | G5/2 D5/2 | ~/4 E5/4 C5/2 | ~/4 B4/4 A4/2 | E4/1",
    lower: "E3 F3 Bb2 C3 D3 C3 Bb2 A2 D3 E3",
  },
  "fux-e-3v-upper-s2-lower": {
    middle: "E4 A4 F4 E4 C4 C5 B4 C5 B4 E4",
    lower:
      "r/2 E3/2 | F3/2 E3/2 | D3/2 F3/2 | A3/2 E3/2 | F3/2 A3/2 | C4/2 A3/2 | B3/2 G3/2 | A3/2 E3/2 | ~/2 D3/2 | E3/1",
  },
  "fux-e-3v-upper-s2-middle": {
    middle:
      "r/2 B4/2 | A4/2 C5/2 | B4/2 A4/2 | G4/2 E4/2 | C4/2 D4/2 | C4/2 D4/2 | E4/2 D4/2 | C4/2 E4/2 | D4/2 C4/2 | B3/1",
    lower: "E3 F3 D3 E3 F3 F3 G3 A3 D3 E3",
  },
  "fux-e-3v-upper-s3-lower": {
    middle: "G4 A4 Bb4 G4 F4 C5 Bb4 C5 A4 E4",
    lower:
      "E3/4 F3/4 G3/4 E3/4 | F3/4 E3/4 F3/4 E3/4 | D3/4 C3/4 D3/4 G3/4 | E3/4 D3/4 E3/4 C3/4 | D3/4 E3/4 F3/4 E3/4 | F3/4 G3/4 A3/4 F3/4 | Bb3/4 A3/4 G3/4 G2/4 | A2/4 Bb2/4 C3/4 E3/4 | D3/4 F3/4 E3/4 D3/4 | E3/1",
  },
  "fux-e-3v-upper-s3-middle": {
    middle:
      "r/4 B3/4 A3/4 G3/4 | A3/4 B3/4 C4/4 A3/4 | B3/4 A3/4 B3/4 A3/4 | G3/4 A3/4 B3/4 C4/4 | D4/4 C4/4 B3/4 A3/4 | C4/4 D4/4 E4/4 D4/4 | E4/4 D4/4 E4/4 F4/4 | G4/4 F4/4 E4/4 D4/4 | B3/4 C4/4 D4/4 C4/4 | B3/1",
    lower: "E3 F3 D3 E3 F3 C3 E3 E3 D3 E3",
  },
  "fux-e-3v-upper-s4-lower": {
    middle: "E4 A4 F4 E4 C4 C5 B4 C5 B4 B4",
    lower:
      "r/2 E3/2 | F3/2 C3/2 | ~/2 Bb2/2 | C3/2 A2/2 | ~/2 C3/2 | ~/2 A2/2 | B2/2 E2/2 | ~/2 E3/2 | ~/2 D3/2 | E3/1",
  },
  "fux-e-3v-upper-s4-middle": {
    middle:
      "r/2 B3/2 | ~/2 A3/2 | ~/2 B3/2 | C4/2 E4/2 | ~/2 D4/2 | ~/2 C4/2 | ~/2 B3/2 | C4/2 E4/2 | ~/2 D4/2 | B3/1",
    lower: "E3 F3 D3 E3 F3 F3 G3 A3 D3 E3",
  },
  "fux-e-3v-upper-s5-lower": {
    middle: "E4 A4 F4 E4 C4 C5 B4 C5 B4 B4",
    lower:
      "E3/2 C3/2 | ~/2 F3/2 | ~/4 E3/4 D3/4 C3/4 | A2/2. Bb2/4 | C3/2 Bb2/4 A2/4 | C3/2 D3/4 E3/8 D3/8 | E3/2. D3/4 | C3/2 E3/2 | ~/2 D3/2 | E3/1",
  },
  "fux-e-3v-upper-s5-middle": {
    middle:
      "r/2 E4/2 | ~/4 D4/4 E4/4 F4/4 | A4/2 Bb4/4 A4/4 | G4/2 E4/2 | ~/2 D4/4 E4/4 | F4/4 E4/8 D4/8 E4/4 F4/4 | E4/4 D4/4 E4/4 G4/4 | C4/2 C5/2 | ~/2 B4/2 | E4/1",
    lower: "E3 F3 D3 E3 F3 F3 G3 A3 D3 E3",
  },
  "fux-f-3v-lower-s2-middle": {
    upper: "C5 Bb4 A4 C5 D5 C5 D5 C5 C5 D5 E5 F5",
    middle:
      "r/2 F4/2 | E4/2 D4/2 | F4/2 G4/2 | A4/2 G4/2 | F4/2 A4/2 | G4/2 E4/2 | D4/2 F4/2 | E4/2 G4/2 | A4/2 F4/2 | D4/2 F4/2 | E4/2 G4/2 | A4/1",
  },
  "fux-f-3v-lower-s2-upper": {
    upper:
      "r/2 A4/2 | G4/2 B4/2 | A4/2 B4/2 | C5/2 D5/2 | B4/2 D5/2 | B4/2 C5/2 | A4/2 C5/2 | E5/2 C5/2 | F5/2 E5/2 | D5/2 F5/2 | ~/2 E5/2 | F5/1",
    middle: "F4 E4 F4 A4 B4 G4 A4 G4 F4 A4 G4 A4",
  },
  "fux-f-3v-lower-s3-middle": {
    upper: "C5 Bb4 A4 C5 D5 C5 D5 C5 C5 D5 E5 F5",
    middle:
      "r/4 F4/4 G4/4 A4/4 | G4/4 F4/4 G4/4 F4/4 | E4/4 F4/4 E4/4 F4/4 | A4/4 G4/4 F4/4 E4/4 | F4/4 G4/4 A4/4 G4/4 | E4/4 F4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 G4/4 | A4/4 G4/4 F4/4 E4/4 | F4/4 E4/4 F4/4 E4/4 | F4/4 E4/4 D4/4 C4/4 | Bb3/4 A3/4 Bb3/4 G3/4 | A3/1",
  },
  "fux-f-3v-lower-s3-upper": {
    upper:
      "r/4 F5/4 G5/4 A5/4 | G5/4 F5/4 G5/4 F5/4 | E5/4 D5/4 C5/4 B4/4 | A4/4 B4/4 C5/4 D5/4 | B4/4 A4/4 B4/4 A4/4 | G4/4 A4/4 B4/4 C5/4 | D5/4 E5/4 F5/4 E5/4 | C5/4 D5/4 E5/4 D5/4 | C5/4 D5/4 E5/4 F5/4 | D5/4 E5/4 F5/4 E5/4 | D5/4 C5/4 D5/4 E5/4 | F5/1",
    middle: "F4 D4 C4 D4 F4 E4 D4 E4 F4 A4 Bb4 A4",
  },
  "fux-f-3v-lower-s4-middle": {
    upper: "C5 Bb4 A4 C5 D5 C5 D5 C5 C5 D5 E5 F5",
    middle:
      "r/2 A3/2 | Bb3/2 D4/2 | ~/2 C4/2 | ~/2 A3/2 | ~/2 Bb3/2 | C4/2 E4/2 | D4/2 F4/2 | ~/2 E4/2 | ~/2 F4/2 | ~/2 D4/2 | Bb3/2 Bb4/2 | A4/1",
  },
  "fux-f-3v-lower-s4-upper": {
    upper:
      "r/2 A4/2 | ~/2 G4/2 | F4/2 A4/2 | ~/2 C5/2 | B4/2 D5/2 | ~/2 C5/2 | ~/2 D5/2 | ~/2 C5/2 | ~/2 A4/2 | ~/2 D5/2 | ~/2 E5/2 | F5/1",
    middle: "F4 E4 F4 A4 B4 G4 A4 G4 F4 A4 G4 A4",
  },
  "fux-f-3v-lower-s5-middle": {
    upper: "C5 Bb4 A4 C5 D5 C5 D5 C5 C5 D5 E5 F5",
    middle:
      "r/2 F4/2 | ~/4 G4/4 E4/4 D4/4 | C4/2 E4/4 F4/4 | A4/2 C5/2 | ~/2 B4/4 A4/4 | G4/4 F4/8 E4/8 D4/4 C4/4 | A3/4 B3/4 C4/4 D4/4 | E4/2 F4/4 G4/8 F4/8 | E4/2 F4/2 | ~/4 G4/4 A4/2 | ~/2 G4/2 | A4/1",
  },
  "fux-f-3v-lower-s5-upper": {
    upper:
      "r/2 A4/2 | ~/4 G4/4 A4/4 B4/4 | A4/2 B4/4 C5/4 | D5/2 F5/2 | ~/2 D5/4 C5/4 | B4/4 C5/8 B4/8 C5/4 B4/4 | A4/4 B4/4 C5/4 D5/4 | E5/2 C5/4 D5/8 E5/8 | F5/2 A5/2 | ~/4 G5/4 F5/2 | ~/2 E5/2 | F5/1",
    middle: "F4 E4 F4 A4 B4 G4 A4 G4 F4 A4 G4 A4",
  },
  "fux-f-3v-middle-s2-lower": {
    upper: "A4 B4 D5 A4 G4 A4 D5 E5 D5 D5 C5 F5",
    lower:
      "r/2 F2/2 | E2/2 G2/2 | F2/2 G2/2 | A2/2 F2/2 | G2/2 Bb2/2 | A2/2 C3/2 | Bb2/2 D3/2 | C3/2 A2/2 | D3/2 E3/2 | F3/2 D3/2 | E3/2 E2/2 | F2/1",
  },
  "fux-f-3v-middle-s2-upper": {
    upper:
      "r/2 C5/2 | E5/2 D5/2 | C5/2 B4/2 | A4/2 C5/2 | D5/2 F5/2 | E5/2 C5/2 | D5/2 E5/2 | F5/2 G5/2 | A5/2 D5/2 | F5/2 D5/2 | C5/2 Bb4/2 | A4/1",
    lower: "F2 E2 F2 A2 Bb2 C3 Bb2 A2 F2 F2 E2 F2",
  },
  "fux-f-3v-middle-s3-lower": {
    upper: "A4 B4 C5 B4 D5 C5 B4 E5 F5 D5 C5 C5",
    lower:
      "r/4 F3/4 G3/4 A3/4 | G3/4 F3/4 E3/4 D3/4 | C3/4 Bb2/4 C3/4 A2/4 | D3/4 C3/4 D3/4 C3/4 | B2/4 C3/4 D3/4 C3/4 | A2/4 B2/4 C3/4 A2/4 | D3/4 C3/4 D3/4 C3/4 | A2/4 B2/4 C3/4 E3/4 | D3/4 C3/4 D3/4 E3/4 | F3/4 E3/4 D3/4 F3/4 | E3/4 C3/4 D3/4 E3/4 | F3/1",
  },
  "fux-f-3v-middle-s3-upper": {
    upper:
      "r/4 F5/4 E5/4 D5/4 | C5/4 D5/4 E5/4 D5/4 | C5/4 D5/4 C5/4 D5/4 | F5/4 E5/4 D5/4 C5/4 | D5/4 C5/4 Bb4/4 A4/4 | G4/4 F4/4 G4/4 A4/4 | Bb4/4 C5/4 D5/4 C5/4 | A4/4 Bb4/4 C5/4 A4/4 | F5/4 E5/4 D5/4 C5/4 | D5/4 C5/4 D5/4 C5/4 | B4/4 A4/4 B4/4 C5/4 | A4/1",
    lower: "F3 E3 F3 D3 F3 E3 D3 C3 D3 D3 E3 F3",
  },
  "fux-f-3v-middle-s4-lower": {
    upper: "A4 B4 D5 A4 G4 A4 D5 E5 D5 D5 C5 F5",
    lower:
      "r/2 F3/2 | ~/2 E3/2 | D3/2 F3/2 | ~/2 D3/2 | Bb2/2 Bb3/2 | A3/2 C4/2 | ~/2 Bb3/2 | A3/2 E3/2 | F3/2 D3/2 | ~/2 F3/2 | ~/2 E3/2 | F3/1",
  },
  "fux-f-3v-middle-s4-upper": {
    upper:
      "r/2 F4/2 | C5/2 B4/2 | A4/2 F4/2 | ~/2 A4/2 | ~/2 G4/2 | ~/2 A4/2 | Bb4/2 D5/2 | E5/2 C5/2 | ~/2 D5/2 | ~/2 C5/2 | ~/2 G5/2 | C5/1",
    lower: "F2 E2 F2 A2 Bb2 C3 Bb2 A2 F2 F2 E2 F2",
  },
  "fux-f-3v-middle-s5-lower": {
    upper: "A4 B4 D5 A4 G4 A4 D5 E5 D5 D5 C5 F5",
    lower:
      "r/2 F3/2 | ~/4 E3/4 F3/4 G3/4 | F3/2 D3/4 C3/4 | D3/2 F3/2 | ~/2 E3/4 D3/4 | C3/4 D3/8 E3/8 D3/4 C3/4 | F3/4 E3/4 D3/4 Bb2/4 | C3/2 A2/4 Bb2/8 C3/8 | D3/2 F3/2 | ~/4 E3/4 F3/2 | ~/2 E3/2 | F3/1",
  },
  "fux-f-3v-middle-s5-upper": {
    upper:
      "r/2 C5/2 | ~/4 D5/4 E5/4 C5/4 | D5/2 C5/4 Bb4/4 | A4/2 F4/2 | ~/2 G4/2 | ~/2 A4/4 G4/4 | Bb4/2. D5/4 | C5/2 A4/2 | ~/2 C5/2 | ~/4 B4/4 C5/2 | ~/4 B4/4 C5/2 | F5/1",
    lower: "F2 E2 F2 A2 Bb2 C3 Bb2 A2 F2 F2 E2 F2",
  },
  "fux-f-3v-upper-s2-lower": {
    middle: "C4 E4 D4 C4 A3 B3 D4 E4 F4 D4 C4 A3",
    lower:
      "F3/2 A3/2 | G3/2 E3/2 | F3/2 G3/2 | A3/2 G3/2 | F3/2 D3/2 | G3/2 E3/2 | D3/2 F3/2 | E3/2 C3/2 | D3/2 E3/2 | F3/2 D3/2 | E3/2 E2/2 | F2/1",
  },
  "fux-f-3v-upper-s2-middle": {
    middle:
      "r/2 F4/2 | C4/2 B3/2 | A3/2 B3/2 | C4/2 B3/2 | A3/2 B3/2 | C4/2 B3/2 | D4/2 B3/2 | A3/2 G3/2 | D4/2 A3/2 | D4/2 C4/2 | E4/2 D4/2 | C4/1",
    lower: "F3 E3 F3 A3 F3 E3 D3 C3 D3 F3 E3 F3",
  },
  "fux-f-3v-upper-s3-lower": {
    middle: "C4 E4 D4 C4 A3 B3 D4 E4 F4 D4 C4 A3",
    lower:
      "F3/4 G3/4 A3/4 G3/4 | E3/4 F3/4 G3/4 F3/4 | D3/4 E3/4 F3/4 G3/4 | A3/4 G3/4 A3/4 G3/4 | F3/4 E3/4 D3/4 F3/4 | G3/4 F3/4 G3/4 F3/4 | D3/4 E3/4 F3/4 E3/4 | C3/4 D3/4 E3/4 C3/4 | D3/4 E3/4 F3/4 E3/4 | F3/4 E3/4 F3/4 E3/4 | C3/4 D3/4 E3/4 E2/4 | F2/1",
  },
  "fux-f-3v-upper-s3-middle": {
    middle:
      "r/4 F4/4 E4/4 D4/4 | E4/4 D4/4 C4/4 Bb3/4 | A3/4 G3/4 A3/4 G3/4 | A3/4 Bb3/4 C4/4 Bb3/4 | A3/4 G3/4 A3/4 Bb3/4 | C4/4 Bb3/4 C4/4 Bb3/4 | A3/4 G3/4 A3/4 Bb3/4 | A3/4 Bb3/4 C4/4 E4/4 | F4/4 E4/4 F4/4 E4/4 | D4/4 E4/4 F4/4 E4/4 | C4/4 D4/4 E4/4 D4/4 | C4/1",
    lower: "F3 E3 F3 A3 F3 E3 D3 C3 D3 F3 E3 F3",
  },
  "fux-f-3v-upper-s4-lower": {
    middle: "C4 C4 C4 D4 Bb3 Bb3 A3 A4 F4 D4 E4 F4",
    lower:
      "F3/2 A3/2 | E3/2 C3/2 | ~/2 F3/2 | ~/2 D3/2 | ~/2 G3/2 | ~/2 G2/2 | A2/2 D3/2 | C3/2 A2/2 | ~/2 D3/2 | ~/2 F3/2 | E3/2 C3/2 | F3/1",
  },
  "fux-f-3v-upper-s4-middle": {
    middle:
      "r/2 F4/2 | C4/2 B3/2 | A3/2 C4/2 | ~/2 B3/2 | ~/2 A3/2 | ~/2 G3/2 | A3/2 B3/2 | ~/2 A3/2 | ~/2 D4/2 | ~/2 C4/2 | ~/2 B3/2 | A3/1",
    lower: "F3 E3 F3 D3 F3 E3 D3 C3 D3 F3 E3 F3",
  },
  "fux-f-3v-upper-s5-lower": {
    middle: "C4 C4 C4 D4 Bb3 Bb3 A3 A4 F4 D4 E4 F4",
    lower:
      "F2/2 F3/2 | ~/4 E3/4 C3/2 | ~/2 F3/2 | ~/4 D3/8 C3/8 D3/2 | ~/4 C3/4 Bb2/4 D3/4 | G3/2 G2/4 G3/4 | F3/2. G3/4 | A3/4 Bb3/8 A3/8 G3/4 F3/4 | A3/2. D3/4 | F3/2 D3/2 | ~/2 C3/2 | F3/1",
  },
  "fux-f-3v-upper-s5-middle": {
    middle:
      "r/2 C4/2 | ~/4 D4/4 E4/4 D4/4 | C4/4 D4/4 E4/4 F4/4 | C4/2. Bb3/4 | A3/2 D4/2 | ~/2 C4/4 E4/4 | B3/2 A3/2 | ~/4 G3/8 A3/8 G3/2 | ~/4 A3/4 F3/2 | ~/4 A3/8 Bb3/8 C4/2 | ~/4 Bb3/8 A3/8 G3/2 | A3/1",
    lower: "F3 E3 F3 A3 F3 E3 D3 C3 D3 F3 E3 F3",
  },
  "fux-g-3v-lower-s2-middle": {
    upper: "B4 A4 B4 B4 A4 G4 B4 B4 C5 A4 B4 G4 F#4 G4",
    middle:
      "r/2 Bb3/2 | C4/2 A3/2 | G3/2 A3/2 | B3/2 D4/2 | C4/2 E4/2 | G4/2 E4/2 | F4/2 E4/2 | D4/2 E4/2 | C4/2 D4/2 | E4/2 C4/2 | B3/2 C4/2 | D4/2 B3/2 | C4/2 A3/2 | B3/1",
  },
  "fux-g-3v-lower-s2-upper": {
    upper:
      "r/2 D5/2 | C5/2 A4/2 | B4/2 D5/2 | B4/2 G4/2 | A4/2 G4/2 | E4/2 G4/2 | F4/2 A4/2 | G4/2 A4/2 | B4/2 C5/2 | E5/2 C5/2 | B4/2 C5/2 | D5/2 G5/2 | ~/2 F#5/2 | G5/1",
    middle: "D4 E4 D4 E4 C4 B3 D4 E4 G4 E4 F4 D4 A3 B3",
  },
  "fux-g-3v-lower-s3-middle": {
    upper: "B4 A4 B4 B4 A4 G4 B4 B4 C5 A4 B4 G4 F#4 G4",
    middle:
      "r/4 D4/4 E4/4 D4/4 | E4/4 F4/4 G4/4 A4/4 | G4/4 F4/4 G4/4 F4/4 | E4/4 D4/4 C4/4 B3/4 | C4/4 B3/4 A3/4 B3/4 | C4/4 D4/4 E4/4 D4/4 | B3/4 C4/4 D4/4 C4/4 | D4/4 C4/4 B3/4 A3/4 | G3/4 A3/4 B3/4 C4/4 | E4/4 D4/4 E4/4 D4/4 | B3/4 C4/4 D4/4 C4/4 | D4/4 C4/4 D4/4 C4/4 | A3/4 B3/4 C4/4 A3/4 | B3/1",
  },
  "fux-g-3v-lower-s3-upper": {
    upper:
      "r/4 B4/4 C5/4 D5/4 | C5/4 D5/4 E5/4 F5/4 | G5/4 F5/4 G5/4 F5/4 | G5/4 F5/4 E5/4 D5/4 | E5/4 F5/4 G5/4 F5/4 | E5/4 D5/4 E5/4 D5/4 | B4/4 C5/4 D5/4 C5/4 | B4/4 C5/4 D5/4 E5/4 | C5/4 B4/4 C5/4 B4/4 | C5/4 D5/4 E5/4 D5/4 | B4/4 C5/4 D5/4 C5/4 | D5/4 C5/4 B4/4 G4/4 | F#4/4 A4/4 G4/4 F#4/4 | G4/1",
    middle: "D4 E4 D4 E4 C4 B3 D4 E4 G4 E4 F4 D4 C4 B3",
  },
  "fux-g-3v-lower-s4-middle": {
    upper: "B4 A4 B4 B4 A4 G4 B4 B4 C5 A4 B4 G4 F#4 G4",
    middle:
      "r/2 B3/2 | C4/2 E4/2 | ~/2 D4/2 | ~/2 E4/2 | ~/2 C4/2 | ~/2 B3/2 | ~/2 D4/2 | ~/2 E4/2 | ~/2 G4/2 | E4/2 C4/2 | F4/2 D4/2 | ~/2 G4/2 | A4/2 F#4/2 | D4/1",
  },
  "fux-g-3v-lower-s4-upper": {
    upper:
      "r/2 Bb4/2 | ~/2 A4/2 | ~/2 G4/2 | ~/2 Bb4/2 | ~/2 A4/2 | ~/2 G4/2 | F4/2 A4/2 | ~/2 G4/2 | ~/2 C5/2 | ~/2 A4/2 | ~/2 B4/2 | ~/2 G4/2 | ~/2 F#4/2 | G4/1",
    middle: "D4 E4 D4 E4 C4 B3 D4 E4 G4 E4 F4 D4 A3 B3",
  },
  "fux-g-3v-lower-s5-middle": {
    upper: "Bb4 A4 G4 G4 A4 G4 B4 B4 C5 A4 B4 B4 C5 D5",
    middle:
      "r/2 D4/2 | ~/4 C4/8 D4/8 E4/2 | ~/4 D4/4 B3/2 | ~/4 C4/4 D4/4 C4/4 | A3/4 Bb3/8 C4/8 D4/4 E4/4 | C5/2. B4/4 | D5/2 C5/4 B4/4 | G4/4 F4/8 G4/8 F4/4 E4/4 | C4/2 E4/2 | ~/4 F4/8 G4/8 A4/2 | ~/4 G4/4 F4/4 E4/4 | D4/2 G4/2 | ~/4 E4/4 F#4/2 | G4/1",
  },
  "fux-g-3v-lower-s5-upper": {
    upper:
      "Bb4/2 D5/2 | ~/4 C5/4 A4/2 | ~/2 G4/2 | ~/4 B4/8 C5/8 B4/2 | ~/2 A4/4 G4/4 | E4/2 F4/4 G4/8 A4/8 | B4/4 A4/8 B4/8 A4/4 B4/4 | G4/2 B4/2 | ~/2 A4/4 G4/4 | A4/4 G4/8 A4/8 B4/4 C5/4 | B4/4 A4/4 B4/4 A4/4 | B4/2 G4/2 | ~/4 A4/4 F#4/2 | G4/1",
    middle: "D4 E4 D4 E4 C4 B3 D4 E4 G4 E4 F4 D4 A3 B3",
  },
  "fux-g-3v-middle-s2-lower": {
    upper: "D4 F4 G4 E4 F4 G4 A4 B4 C5 A4 G4 E4 F#4 G4",
    lower:
      "r/2 G2/2 | F2/2 A2/2 | G2/2 B2/2 | C3/2 B2/2 | A2/2 F2/2 | E2/2 G2/2 | F2/2 F3/2 | E3/2 D3/2 | C3/2 A2/2 | C3/2 A2/2 | B2/2 G2/2 | G3/2 E3/2 | ~/2 D3/2 | G2/1",
  },
  "fux-g-3v-middle-s2-upper": {
    upper:
      "r/2 D4/2 | F4/2 A4/2 | G4/2 F4/2 | E4/2 G4/2 | A4/2 F4/2 | G4/2 E4/2 | F4/2 A4/2 | B4/2 E4/2 | C5/2 B4/2 | A4/2 C5/2 | G4/2 A4/2 | B4/2 G4/2 | ~/2 F#4/2 | G4/1",
    lower: "G2 A2 B2 C3 A2 G2 F2 G2 A2 C3 B2 G2 D3 G2",
  },
  "fux-g-3v-middle-s3-lower": {
    upper: "G4 A4 G4 E4 F4 G4 A4 B4 C5 A4 A4 E4 A4 D4",
    lower:
      "r/4 Bb3/4 A3/4 G3/4 | F3/4 G3/4 A3/4 G3/4 | E3/4 F3/4 G3/4 F3/4 | G3/4 F3/4 G3/4 E3/4 | A3/4 G3/4 F3/4 E3/4 | C3/4 D3/4 E3/4 G3/4 | F3/4 E3/4 D3/4 C3/4 | B2/4 A2/4 B2/4 G2/4 | A2/4 G2/4 A2/4 B2/4 | C3/4 D3/4 E3/4 F3/4 | D3/4 E3/4 F3/4 D3/4 | E3/4 D3/4 C3/4 B2/4 | C3/4 D3/4 E3/4 F#3/4 | G3/1",
  },
  "fux-g-3v-middle-s3-upper": {
    upper:
      "r/4 Bb4/4 A4/4 G4/4 | F4/4 G4/4 A4/4 F4/4 | G4/4 F4/4 G4/4 F4/4 | E4/4 D4/4 E4/4 D4/4 | E4/4 D4/4 E4/4 F4/4 | E4/4 F4/4 G4/4 A4/4 | B4/4 C5/4 D5/4 B4/4 | E5/4 D5/4 E5/4 D5/4 | C5/4 D5/4 E5/4 F5/4 | G5/4 F5/4 E5/4 D5/4 | Bb4/4 C5/4 D5/4 C5/4 | D5/4 E5/4 F5/4 E5/4 | F#5/4 E5/4 F#5/4 F#4/4 | G4/1",
    lower: "G2 A2 B2 C3 A2 C3 D3 C3 C3 E3 D3 D3 D3 G2",
  },
  "fux-g-3v-middle-s4-lower": {
    upper: "G4 A4 G4 E4 F4 G4 A4 B4 C5 A4 A4 G4 A4 D4",
    lower:
      "r/2 G3/2 | ~/2 F3/2 | G3/2 E3/2 | ~/2 G3/2 | A3/2 F3/2 | E3/2 G3/2 | ~/2 F3/2 | ~/2 E3/2 | ~/2 C3/2 | ~/2 F3/2 | ~/2 D3/2 | E3/2 G3/2 | ~/2 F#3/2 | G3/1",
  },
  "fux-g-3v-middle-s4-upper": {
    upper:
      "r/2 G4/2 | ~/2 F4/2 | G4/2 D5/2 | ~/2 C5/2 | ~/2 E5/2 | ~/2 B4/2 | ~/2 A4/2 | G4/2 B4/2 | ~/2 A4/2 | ~/2 G4/2 | ~/2 B4/2 | ~/2 G4/2 | ~/2 F#4/2 | G4/1",
    lower: "G2 A2 B2 C3 A2 G2 F2 G2 A2 C3 B2 G2 D3 G2",
  },
  "fux-g-3v-middle-s5-lower": {
    upper: "G4 F4 G4 E4 F4 G4 A4 B4 A4 A4 B4 B4 F#4 G4",
    lower:
      "r/2 B3/2 | ~/2 A3/4 G3/4 | E3/2 F3/4 G3/4 | B3/2. G3/4 | A3/2 F3/4 E3/8 D3/8 | E3/2 G3/2 | ~/2 F3/2 | ~/4 E3/4 F3/4 G3/4 | A3/2 G3/4 F3/8 E3/8 | F3/4 E3/8 F3/8 E3/4 D3/4 | B2/2 C3/4 D3/4 | E3/2 D3/2 | ~/4 F#3/8 G3/8 F#3/2 | B3/1",
  },
  "fux-g-3v-middle-s5-upper": {
    upper:
      "r/2 B4/2 | ~/4 C5/4 A4/4 C5/4 | D5/4 C5/4 B4/4 D5/4 | E5/2. D5/4 | C5/2 E5/2 | ~/2 F5/4 G5/4 | A5/2 F5/2 | ~/4 E5/8 F5/8 E5/2 | ~/4 D5/4 C5/2 | ~/2 D5/4 E5/4 | D5/2 C5/4 B4/4 | E4/2 G4/2 | ~/4 F#4/8 G4/8 F#4/2 | G4/1",
    lower: "G2 A2 B2 C3 A2 G2 F2 G2 A2 C3 B2 G2 D3 G2",
  },
  "fux-g-3v-upper-s2-lower": {
    middle: "B3 E4 D4 E4 E4 G4 A4 B4 G4 E4 F4 D4 D4 B3",
    lower:
      "G2/2 F2/2 | E2/2 F2/2 | G2/2 B2/2 | C3/2 B2/2 | A2/2 C3/2 | G2/2 C3/2 | F2/2 F3/2 | E3/2 F3/2 | G3/2 E3/2 | A3/2 G3/2 | F3/2 D3/2 | G3/2 D3/2 | ~/2 F#3/2 | G3/1",
  },
  "fux-g-3v-upper-s2-middle": {
    middle:
      "r/2 G4/2 | E4/2 F4/2 | G4/2 F4/2 | E4/2 D4/2 | C4/2 E4/2 | G4/2 E4/2 | F4/2 D4/2 | E4/2 G4/2 | B4/2 E4/2 | F4/2 G4/2 | A4/2 F4/2 | D4/2 E4/2 | ~/2 D4/2 | B3/1",
    lower: "G2 A2 B2 C3 A2 G2 F2 E2 G2 A2 F2 G2 F#2 G2",
  },
  "fux-g-3v-upper-s3-lower": {
    middle: "B3 E4 D4 E4 E4 G4 A4 B4 G4 A4 G4 D4 D4 D4",
    lower:
      "G3/4 F3/4 E3/4 D3/4 | E3/4 F3/4 G3/4 A3/4 | B3/4 A3/4 G3/4 F3/4 | E3/4 D3/4 C3/4 D3/4 | E3/4 D3/4 C3/4 B2/4 | C3/4 D3/4 E3/4 C3/4 | F3/4 D3/4 E3/4 F3/4 | E3/4 D3/4 E3/4 D3/4 | E3/4 D3/4 E3/4 C3/4 | F3/4 G3/4 A3/4 F3/4 | Bb3/4 A3/4 G3/4 F3/4 | G3/4 F3/4 E3/4 D3/4 | F3/4 E3/4 F#3/4 F#2/4 | G2/1",
  },
  "fux-g-3v-upper-s3-middle": {
    middle:
      "B3/4 C4/4 D4/4 E4/4 | C4/4 D4/4 E4/4 F4/4 | G4/4 F4/4 G4/4 F4/4 | E4/4 F4/4 G4/4 E4/4 | A4/4 G4/4 A4/4 Bb4/4 | C5/4 Bb4/4 C5/4 Bb4/4 | A4/4 G4/4 F4/4 E4/4 | D4/4 E4/4 F4/4 G4/4 | A4/4 G4/4 F4/4 E4/4 | F4/4 E4/4 F4/4 E4/4 | F4/4 G4/4 A4/4 B4/4 | G4/4 A4/4 B4/4 A4/4 | F#4/4 G4/4 A4/4 F#4/4 | D5/1",
    lower: "G3 A3 B3 C4 A3 E3 F3 Bb2 C3 F3 D3 G3 F#3 G3",
  },
  "fux-g-3v-upper-s4-lower": {
    middle: "B3 E4 D4 E4 E4 G4 A4 B4 G4 E4 F4 D4 D4 B3",
    lower:
      "G3/2 E3/2 | ~/2 C3/2 | D3/2 B2/2 | C3/2 E3/2 | ~/2 C3/2 | ~/2 G3/2 | ~/2 F3/2 | ~/2 E3/2 | ~/2 G3/2 | A3/2 A2/2 | F3/2 D3/2 | ~/2 G3/2 | ~/2 F#3/2 | G3/1",
  },
  "fux-g-3v-upper-s4-middle": {
    middle:
      "r/2 B3/2 | ~/2 A3/2 | ~/2 G3/2 | ~/2 G4/2 | ~/2 F4/2 | G4/2 Bb4/2 | ~/2 A4/2 | G4/2 E4/2 | ~/2 G4/2 | ~/2 F4/2 | ~/2 D4/2 | ~/2 E4/2 | ~/2 D4/2 | B3/1",
    lower: "G2 A2 B2 C3 A2 G2 F2 E2 G2 A2 F2 G2 F#2 G2",
  },
  "fux-g-3v-upper-s5-lower": {
    middle: "D4 C4 D4 E4 C4 G4 F4 Bb4 G4 A4 G4 D4 D4 D4",
    lower:
      "G2/2 B2/2 | ~/2 A2/2 | ~/4 B2/8 A2/8 G2/2 | ~/2 C3/2 | ~/2 D3/4 E3/4 | C3/2 E3/4 D3/8 E3/8 | F3/4 D3/4 C3/4 Bb2/4 | Bb3/2 G3/2 | ~/2 C4/2 | ~/4 A3/8 G3/8 F3/2 | ~/4 E3/4 F3/4 G3/4 | B3/2 G3/2 | ~/2 F#3/2 | G3/1",
  },
  "fux-g-3v-upper-s5-middle": {
    middle:
      "r/2 Bb4/2 | ~/4 A4/4 G4/4 F4/4 | G4/2 D4/4 B3/4 | E4/2 C4/2 | ~/2 E4/2 | ~/2 F4/4 G4/4 | A4/2. F4/4 | C4/2 E4/2 | ~/2 G4/2 | ~/4 F4/8 E4/8 F4/2 | ~/4 E4/4 F4/4 E4/4 | D4/2 E4/2 | ~/4 D4/8 C4/8 D4/2 | B3/1",
    lower: "G2 A2 B2 C3 A2 G2 F2 E2 G2 A2 F2 G2 F#2 G2",
  },
  "punctus-a1-3v-lower-s2-middle": {
    upper: "A4 G4 B4 C5 D5 E5 D5 C5 B4 A4 G#4 A4",
    middle:
      "r/2 E4/2 | E5/2 C5/2 | D5/2 D4/2 | E4/2 G4/2 | A4/2 B4/2 | A4/2 G4/2 | A4/2 F4/2 | G4/2 E4/2 | F4/2 G4/2 | A4/2 E4/2 | ~/2 D4/2 | E4/1",
  },
  "punctus-a1-3v-lower-s2-upper": {
    upper:
      "r/2 A4/2 | G4/2 A4/2 | B4/2 A4/2 | G4/2 A4/2 | B4/2 A4/2 | C5/2 B4/2 | A4/2 B4/2 | C5/2 B4/2 | D5/2 B4/2 | A4/2 G4/2 | B4/2 G#4/2 | A4/1",
    middle: "C4 E4 D4 E4 F4 E4 F4 G4 F4 E4 D4 E4",
  },
  "punctus-a1-3v-lower-s3-middle": {
    upper: "A4 G4 B4 C5 B4 A4 F4 G4 F4 A4 G#4 A4",
    middle:
      "r/4 E4/4 D4/4 C4/4 | E4/4 F4/4 G4/4 F4/4 | G4/4 F4/4 G4/4 F4/4 | E4/4 F4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 G4/4 | A4/4 B4/4 C5/4 B4/4 | A4/4 B4/4 C5/4 B4/4 | C5/4 B4/4 A4/4 G4/4 | A4/4 G4/4 F4/4 E4/4 | C4/4 D4/4 E4/4 D4/4 | B3/4 C4/4 D4/4 B3/4 | E4/1",
  },
  "punctus-a1-3v-lower-s3-upper": {
    upper:
      "r/4 C5/4 Bb4/4 A4/4 | G4/4 A4/4 Bb4/4 C5/4 | D5/4 C5/4 D5/4 C5/4 | B4/4 C5/4 B4/4 A4/4 | B4/4 C5/4 D5/4 C5/4 | A4/4 Bb4/4 C5/4 Bb4/4 | A4/4 G4/4 A4/4 Bb4/4 | C5/4 D5/4 E5/4 D5/4 | B4/4 C5/4 D5/4 C5/4 | A4/4 B4/4 C5/4 A4/4 | G4/4 B4/4 A4/4 G#4/4 | A4/1",
    middle: "C4 E4 D4 E4 F4 E4 F4 G4 F4 E4 D4 E4",
  },
  "punctus-a1-3v-lower-s4-middle": {
    upper: "A4 G4 B4 C5 D5 E5 D5 C5 B4 A4 G#4 A4",
    middle:
      "r/2 E4/2 | ~/2 C4/2 | D4/2 B3/2 | G3/2 C4/2 | ~/2 B3/2 | ~/2 A3/2 | ~/2 D4/2 | E4/2 C4/2 | D4/2 F4/2 | ~/2 E4/2 | ~/2 D4/2 | E4/1",
  },
  "punctus-a1-3v-lower-s4-upper": {
    upper:
      "r/2 A4/2 | ~/2 G4/2 | ~/2 B4/2 | ~/2 C5/2 | ~/2 B4/2 | ~/2 A4/2 | ~/2 C5/2 | ~/2 B4/2 | ~/2 D5/2 | E5/2 A4/2 | B4/2 G#4/2 | A4/1",
    middle: "C4 E4 D4 E4 F4 E4 F4 G4 F4 E4 D4 E4",
  },
  "punctus-a1-3v-lower-s5-middle": {
    upper: "A4 G4 B4 C5 D5 E5 D5 C5 B4 A4 G#4 A4",
    middle:
      "r/2 E4/2 | ~/4 D4/4 C4/4 B3/4 | G3/4 A3/4 B3/4 A3/4 | G3/2. A3/4 | B3/2 A3/2 | ~/2 G3/4 A3/4 | F3/2 A3/2 | ~/4 Bb3/8 A3/8 G3/2 | ~/4 F3/4 F4/2 | ~/4 E4/8 D4/8 E4/2 | ~/4 D4/8 E4/8 D4/2 | E4/1",
  },
  "punctus-a1-3v-lower-s5-upper": {
    upper:
      "r/2 C5/2 | ~/4 D5/4 E5/4 C5/4 | G4/2 A4/4 B4/4 | C5/2 B4/2 | ~/2 A4/2 | ~/2 B4/4 C5/4 | D5/2. C5/4 | E5/2 C5/2 | ~/2 B4/2 | ~/4 C5/4 A4/2 | ~/4 B4/4 G#4/2 | A4/1",
    middle: "C4 E4 D4 E4 F4 E4 F4 G4 F4 E4 D4 E4",
  },
  "punctus-a1-3v-middle-s2-lower": {
    upper: "E4 F4 E4 G4 A4 C5 A4 G4 A4 A4 B4 E4",
    lower:
      "r/2 A2/2 | F2/2 A2/2 | G2/2 F2/2 | E2/2 G2/2 | F2/2 G2/2 | A2/2 G2/2 | F2/2 A2/2 | C3/2 G2/2 | F2/2 F3/2 | F2/2 A2/2 | ~/2 G#2/2 | A2/1",
  },
  "punctus-a1-3v-middle-s2-upper": {
    upper:
      "r/2 A4/2 | G4/2 A4/2 | B4/2 D5/2 | C5/2 E5/2 | G5/2 F5/2 | E5/2 C5/2 | D5/2 Bb4/2 | A4/2 G4/2 | F4/2 G4/2 | A4/2 C5/2 | ~/2 B4/2 | E5/1",
    lower: "A2 E2 G2 A2 Bb2 C3 Bb2 C3 D3 A2 G#2 A2",
  },
  "punctus-a1-3v-middle-s3-lower": {
    upper: "E4 F4 G4 A4 B4 C5 B4 C5 G4 A4 G#4 A4",
    lower:
      "r/4 A2/4 B2/4 C3/4 | A2/4 G2/4 A2/4 G2/4 | E2/4 F2/4 G2/4 B2/4 | C3/4 B2/4 C3/4 B2/4 | G2/4 A2/4 B2/4 D3/4 | E3/4 D3/4 E3/4 F3/4 | D3/4 C3/4 D3/4 C3/4 | A2/4 Bb2/4 C3/4 A2/4 | Bb2/4 C3/4 D3/4 E3/4 | F3/4 E3/4 D3/4 C3/4 | E3/4 D3/4 E3/4 E2/4 | A2/1",
  },
  "punctus-a1-3v-middle-s3-upper": {
    upper:
      "A4/4 Bb4/4 C5/4 D5/4 | E5/4 D5/4 C5/4 B4/4 | G4/4 A4/4 B4/4 A4/4 | G4/4 A4/4 B4/4 C5/4 | B4/4 A4/4 B4/4 A4/4 | C5/4 B4/4 A4/4 G4/4 | A4/4 B4/4 A4/4 B4/4 | A4/4 B4/4 C5/4 B4/4 | G4/4 A4/4 B4/4 D5/4 | E5/4 D5/4 C5/4 D5/4 | E5/4 D5/4 E5/4 D5/4 | E5/1",
    lower: "A2 A2 B2 C3 D3 E3 D3 C3 B2 A2 G#2 A2",
  },
  "punctus-a1-3v-middle-s4-lower": {
    upper: "E4 F4 E4 G4 A4 C5 A4 G4 A4 A4 B4 E4",
    lower:
      "r/2 C4/2 | A3/2 F3/2 | G3/2 E3/2 | ~/2 C3/2 | F3/2 D3/2 | E3/2 A3/2 | ~/2 D3/2 | E3/2 G3/2 | ~/2 F3/2 | ~/2 A3/2 | ~/2 G#3/2 | A3/1",
  },
  "punctus-a1-3v-middle-s4-upper": {
    upper:
      "r/2 A4/2 | ~/2 G4/2 | ~/2 B4/2 | ~/2 A4/2 | ~/2 G4/2 | ~/2 A4/2 | D4/2 F4/2 | A4/2 G4/2 | ~/2 F4/2 | ~/2 E4/2 | ~/2 B4/2 | E5/1",
    lower: "A2 E2 G2 A2 Bb2 C3 Bb2 C3 D3 A2 G#2 A2",
  },
  "punctus-a1-3v-middle-s5-lower": {
    upper: "E4 F4 E4 G4 A4 C5 A4 G4 A4 A4 B4 E4",
    lower:
      "r/2 A2/2 | ~/2 A3/2 | ~/4 G3/4 E3/2 | ~/2 G3/2 | ~/4 F3/4 E3/4 D3/4 | E3/2. F3/4 | A3/2 G3/4 F3/4 | G3/4 A3/8 G3/8 F3/4 E3/4 | F3/4 E3/4 D3/4 E3/4 | F3/2 A3/2 | ~/4 B3/4 G#3/2 | A3/1",
  },
  "punctus-a1-3v-middle-s5-upper": {
    upper:
      "r/2 A4/2 | ~/4 G4/4 F4/4 E4/4 | B4/2 A4/4 G4/4 | E4/2 A4/2 | ~/2 G4/4 Bb4/4 | A4/4 G4/8 A4/8 G4/4 A4/4 | Bb4/4 C5/4 D5/4 Bb4/4 | A4/2 G4/4 F4/8 G4/8 | F4/2 A4/2 | ~/4 G4/4 F4/2 | ~/2 E4/2 | A4/1",
    lower: "A2 E2 G2 A2 Bb2 C3 Bb2 C3 D3 A2 G#2 A2",
  },
  "punctus-a1-3v-upper-s2-lower": {
    middle: "E4 C4 D4 G4 F4 G4 A4 G4 F4 E4 E4 E4",
    lower:
      "A3/2 C4/2 | A3/2 E3/2 | G3/2 F3/2 | E3/2 C3/2 | D3/2 F3/2 | E3/2 C3/2 | A2/2 B2/2 | C3/2 E3/2 | F3/2 D3/2 | E3/2 A3/2 | ~/2 G#3/2 | A3/1",
  },
  "punctus-a1-3v-upper-s2-middle": {
    middle:
      "r/2 C4/2 | A3/2 C4/2 | E4/2 D4/2 | C4/2 B3/2 | A3/2 B3/2 | C4/2 E4/2 | A3/2 B3/2 | C4/2 B3/2 | D4/2 E4/2 | F4/2 E4/2 | B4/2 G#4/2 | E4/1",
    lower: "A3 F3 G3 E3 F3 E3 D3 E3 B2 A2 G#2 A2",
  },
  "punctus-a1-3v-upper-s3-lower": {
    middle: "E4 C4 D4 G4 F4 G4 A4 G4 G4 E4 E4 E4",
    lower:
      "A3/4 G3/4 A3/4 G3/4 | A3/4 Bb3/4 C4/4 A3/4 | G3/4 F3/4 G3/4 F3/4 | G3/4 A3/4 Bb3/4 C4/4 | F3/4 G3/4 A3/4 B3/4 | C4/4 B3/4 C4/4 B3/4 | A3/4 G3/4 A3/4 B3/4 | C4/4 B3/4 A3/4 G3/4 | B3/4 A3/4 B3/4 G3/4 | A3/4 G3/4 F3/4 E3/4 | G3/4 E3/4 G#3/4 G#2/4 | A2/1",
  },
  "punctus-a1-3v-upper-s3-middle": {
    middle:
      "r/4 E4/4 F4/4 E4/4 | G4/4 A4/4 B4/4 C5/4 | F4/4 G4/4 A4/4 B4/4 | C5/4 D5/4 E5/4 D5/4 | B4/4 C5/4 D5/4 A4/4 | G4/4 F4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 E4/4 | C4/4 D4/4 E4/4 G4/4 | A4/4 G4/4 F4/4 E4/4 | F4/4 E4/4 D4/4 C4/4 | E4/4 D4/4 E4/4 D4/4 | E4/1",
    lower: "A2 E3 D3 C3 D3 E3 D3 E3 F3 A3 G#3 A3",
  },
  "punctus-a1-3v-upper-s4-lower": {
    middle: "C4 E4 F4 G4 F4 E4 A4 G4 G4 E4 E4 E4",
    lower:
      "A2/2 C3/2 | ~/2 E3/2 | ~/2 D3/2 | ~/2 C3/2 | D3/2 F3/2 | A3/2 E3/2 | ~/2 D3/2 | E3/2 G3/2 | ~/2 B3/2 | ~/2 A3/2 | ~/2 G#3/2 | A3/1",
  },
  "punctus-a1-3v-upper-s4-middle": {
    middle:
      "r/2 A4/2 | ~/2 G4/2 | ~/2 F4/2 | G4/2 A4/2 | ~/2 F4/2 | ~/2 E4/2 | A3/2 B3/2 | ~/2 C4/2 | D4/2 F4/2 | ~/2 E4/2 | ~/2 B4/2 | E4/1",
    lower: "A2 E3 D3 C3 D3 E3 D3 E3 F3 A3 G#3 A3",
  },
  "punctus-a1-3v-upper-s5-lower": {
    middle: "C4 E4 F4 G4 F4 E4 A4 G4 A4 E4 E4 E4",
    lower:
      "A3/2 C4/2 | ~/4 C3/8 D3/8 E3/2 | ~/2 D3/2 | ~/2 C3/4 E3/4 | F3/2. D3/4 | E3/4 D3/4 E3/4 C3/4 | D3/2 E3/4 F3/4 | G3/2. E3/4 | F3/2 D3/4 C3/8 D3/8 | E3/2 A3/2 | ~/2 G#3/2 | A3/1",
  },
  "punctus-a1-3v-upper-s5-middle": {
    middle:
      "r/2 E4/2 | ~/4 D4/4 E4/4 F4/4 | D4/2 E4/4 D4/4 | C4/2 B3/2 | ~/2 A3/4 B3/4 | C4/4 D4/8 E4/8 D4/4 C4/4 | D4/4 E4/4 F4/4 A4/4 | G4/2 A4/4 B4/8 A4/8 | B4/2 G4/2 | ~/4 E4/4 F4/2 | ~/2 E4/2 | A4/1",
    lower: "A3 F3 G3 E3 F3 E3 D3 E3 B2 A2 G#2 A2",
  },
  "punctus-c1-3v-lower-s2-middle": {
    upper: "G4 C5 D5 C5 E5 F5 E5 D5 C5 Bb4 C5",
    middle:
      "r/2 E4/2 | C4/2 E4/2 | F4/2 G4/2 | A4/2 F4/2 | G4/2 E4/2 | C4/2 D4/2 | E4/2 G4/2 | A4/2 F4/2 | G4/2 A4/2 | Bb4/2 F4/2 | E4/1",
  },
  "punctus-c1-3v-lower-s2-upper": {
    upper:
      "r/2 C5/2 | B4/2 C5/2 | B4/2 C5/2 | D5/2 C5/2 | E5/2 C5/2 | A4/2 C5/2 | Bb4/2 C5/2 | D5/2 C5/2 | E5/2 C5/2 | D5/2 Bb4/2 | C5/1",
    middle: "E4 G4 F4 A4 G4 F4 G4 A4 G4 F4 E4",
  },
  "punctus-c1-3v-lower-s3-middle": {
    upper: "G4 C5 D5 C5 E5 F5 E5 D5 C5 Bb4 C5",
    middle:
      "r/4 C4/4 D4/4 E4/4 | G4/4 F4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 E4/4 | F4/4 E4/4 D4/4 C4/4 | G4/4 F4/4 E4/4 D4/4 | C4/4 B3/4 C4/4 D4/4 | E4/4 D4/4 E4/4 G4/4 | A4/4 G4/4 F4/4 D4/4 | G4/4 F4/4 E4/4 G4/4 | F4/4 E4/4 F4/4 D4/4 | E4/1",
  },
  "punctus-c1-3v-lower-s3-upper": {
    upper:
      "G4/4 A4/4 B4/4 C5/4 | B4/4 C5/4 B4/4 C5/4 | B4/4 C5/4 D5/4 C5/4 | D5/4 C5/4 B4/4 A4/4 | G4/4 A4/4 B4/4 C5/4 | A4/4 B4/4 C5/4 D5/4 | E5/4 D5/4 C5/4 B4/4 | A4/4 B4/4 C5/4 B4/4 | C5/4 B4/4 C5/4 B4/4 | D5/4 C5/4 A4/4 B4/4 | C5/1",
    middle: "E4 G4 F4 F4 G4 F4 E4 F4 G4 F4 E4",
  },
  "punctus-c1-3v-lower-s4-middle": {
    upper: "G4 C5 D5 C5 E5 F5 E5 D5 C5 Bb4 C5",
    middle:
      "r/2 E4/2 | ~/2 G4/2 | ~/2 F4/2 | ~/2 A4/2 | ~/2 G4/2 | A4/2 F4/2 | G4/2 Bb4/2 | ~/2 A4/2 | ~/2 G4/2 | ~/2 F4/2 | G4/1",
  },
  "punctus-c1-3v-lower-s4-upper": {
    upper:
      "r/2 C5/2 | ~/2 B4/2 | ~/2 A4/2 | ~/2 F4/2 | C5/2 B4/2 | ~/2 A4/2 | B4/2 G4/2 | A4/2 C5/2 | ~/2 B4/2 | D5/2 B4/2 | C5/1",
    middle: "E4 G4 F4 F4 G4 F4 E4 F4 G4 F4 E4",
  },
  "punctus-c1-3v-lower-s5-middle": {
    upper: "G4 C5 D5 C5 E5 F5 E5 D5 C5 Bb4 C5",
    middle:
      "r/2 E4/2 | ~/4 D4/4 E4/4 D4/4 | B3/2 C4/4 D4/4 | A3/2 C4/2 | ~/2 E4/2 | ~/2 D4/4 C4/4 | B3/2. C4/4 | D4/2 A3/2 | ~/2 G3/2 | ~/4 A3/8 G3/8 F3/2 | G3/1",
  },
  "punctus-c1-3v-lower-s5-upper": {
    upper:
      "r/2 C5/2 | ~/4 Bb4/4 C5/4 E5/4 | F5/2 E5/4 D5/4 | C5/2 D5/2 | ~/2 C5/4 Bb4/4 | C5/4 Bb4/8 A4/8 Bb4/4 C5/4 | Bb4/4 A4/4 G4/4 Bb4/4 | C5/2 D5/4 C5/8 D5/8 | E5/2 C5/2 | ~/4 D5/4 Bb4/2 | C5/1",
    middle: "E4 G4 F4 A4 G4 F4 G4 A4 G4 F4 E4",
  },
  "punctus-c1-3v-middle-s2-lower": {
    upper: "G4 A4 G4 A4 B4 C5 D5 A4 C5 B4 C5",
    lower:
      "r/2 C3/2 | A2/2 C3/2 | B2/2 G2/2 | F2/2 A2/2 | G2/2 G3/2 | F3/2 A3/2 | Bb3/2 G3/2 | A3/2 F3/2 | A3/2 A2/2 | B2/2 G2/2 | C3/1",
  },
  "punctus-c1-3v-middle-s2-upper": {
    upper:
      "r/2 C5/2 | C4/2 C5/2 | Bb4/2 D5/2 | C5/2 D5/2 | E5/2 B4/2 | C5/2 D5/2 | E5/2 D5/2 | A4/2 C5/2 | Bb4/2 A4/2 | G4/2 Bb4/2 | C5/1",
    lower: "C3 A2 Bb2 A2 G2 F2 G2 A2 G2 G2 C3",
  },
  "punctus-c1-3v-middle-s3-lower": {
    upper: "C5 Bb4 D5 C5 Bb4 C5 D5 F5 C5 Bb4 C5",
    lower:
      "r/4 C3/4 D3/4 E3/4 | G3/4 F3/4 G3/4 A3/4 | Bb3/4 A3/4 G3/4 F3/4 | A3/4 G3/4 A3/4 F3/4 | G3/4 F3/4 G3/4 G2/4 | A2/4 B2/4 C3/4 B2/4 | G2/4 A2/4 B2/4 C3/4 | D3/4 E3/4 F3/4 G3/4 | A3/4 G3/4 A3/4 A2/4 | Bb2/4 A2/4 G2/4 G3/4 | C3/1",
  },
  "punctus-c1-3v-middle-s3-upper": {
    upper:
      "r/4 C5/4 B4/4 A4/4 | C5/4 B4/4 A4/4 G4/4 | F4/4 E4/4 F4/4 G4/4 | A4/4 G4/4 F4/4 A4/4 | Bb4/4 A4/4 Bb4/4 A4/4 | F4/4 G4/4 A4/4 G4/4 | E4/4 F4/4 G4/4 Bb4/4 | C5/4 Bb4/4 C5/4 A4/4 | Bb4/4 A4/4 Bb4/4 A4/4 | G4/4 F4/4 G4/4 Bb4/4 | C5/1",
    lower: "C3 A2 Bb2 A2 G2 F2 G2 A2 G2 G3 C3",
  },
  "punctus-c1-3v-middle-s4-lower": {
    upper: "C5 Bb4 D5 C5 Bb4 C5 D5 F5 C5 Bb4 C5",
    lower:
      "r/2 C3/2 | G2/2 G3/2 | ~/2 F3/2 | ~/2 A3/2 | ~/2 G3/2 | ~/2 F3/2 | Bb3/2 G3/2 | A3/2 A2/2 | ~/2 C3/2 | D3/2 G2/2 | C3/1",
  },
  "punctus-c1-3v-middle-s4-upper": {
    upper:
      "r/2 E4/2 | ~/2 A4/2 | ~/2 G4/2 | A4/2 C5/2 | ~/2 Bb4/2 | C5/2 A4/2 | D5/2 Bb4/2 | ~/2 A4/2 | ~/2 C5/2 | ~/2 Bb4/2 | C5/1",
    lower: "C3 A2 Bb2 A2 G2 A2 Bb2 D3 C3 G2 C3",
  },
  "punctus-c1-3v-middle-s5-lower": {
    upper: "G4 A4 G4 A4 B4 C5 B4 A4 G4 G4 E4",
    lower:
      "r/2 C3/2 | ~/4 B2/4 C3/4 A2/4 | B2/2 C3/4 D3/8 E3/8 | F3/4 E3/8 D3/8 E3/4 F3/4 | G3/2 F3/4 E3/4 | C3/2 D3/4 E3/8 D3/8 | E3/2. B2/4 | D3/2 E3/4 F3/4 | G3/2 C3/2 | ~/4 D3/8 C3/8 B2/2 | C3/1",
  },
  "punctus-c1-3v-middle-s5-upper": {
    upper:
      "r/2 E5/2 | ~/4 D5/4 C5/4 A4/4 | G4/4 Bb4/4 C5/4 D5/4 | C5/2. A4/4 | B4/2 E5/2 | ~/2 D5/4 C5/4 | D5/2 Bb4/2 | ~/4 A4/8 Bb4/8 A4/2 | ~/2 C5/2 | ~/2 Bb4/2 | C5/1",
    lower: "C3 A2 Bb2 A2 G2 A2 Bb2 D3 C3 G2 C3",
  },
  "punctus-c1-3v-upper-s2-lower": {
    middle: "E4 G4 F4 A4 G4 C5 Bb4 A4 Bb4 F4 E4",
    lower:
      "C3/2 E3/2 | C3/2 E3/2 | F3/2 E3/2 | D3/2 F3/2 | G3/2 E3/2 | F3/2 A3/2 | Bb3/2 G3/2 | A3/2 F3/2 | G3/2 A3/2 | Bb3/2 Bb2/2 | C3/1",
  },
  "punctus-c1-3v-upper-s2-middle": {
    middle:
      "r/2 C4/2 | A3/2 G3/2 | F3/2 G3/2 | A3/2 Bb3/2 | C4/2 Bb3/2 | A3/2 C4/2 | E4/2 D4/2 | C4/2 D4/2 | E4/2 F4/2 | G4/2 F4/2 | E4/1",
    lower: "C3 C3 D3 D3 E3 F3 G3 A3 G3 Bb3 C4",
  },
  "punctus-c1-3v-upper-s3-lower": {
    middle: "E4 G4 F4 A4 G4 C5 Bb4 A4 Bb4 Bb4 G4",
    lower:
      "C3/4 B2/4 C3/4 B2/4 | C3/4 D3/4 E3/4 C3/4 | F3/4 E3/4 D3/4 C3/4 | D3/4 E3/4 F3/4 E3/4 | C3/4 D3/4 E3/4 D3/4 | C3/4 D3/4 E3/4 F3/4 | G3/4 F3/4 G3/4 F3/4 | D3/4 E3/4 F3/4 D3/4 | G3/4 F3/4 G3/4 A3/4 | Bb3/4 A3/4 G3/4 Bb3/4 | C4/1",
  },
  "punctus-c1-3v-upper-s3-middle": {
    middle:
      "r/4 G4/4 A4/4 B4/4 | C5/4 B4/4 A4/4 G4/4 | F4/4 E4/4 F4/4 G4/4 | A4/4 G4/4 F4/4 E4/4 | C4/4 D4/4 E4/4 D4/4 | C4/4 B3/4 C4/4 D4/4 | E4/4 D4/4 E4/4 D4/4 | C4/4 D4/4 E4/4 F4/4 | G4/4 A4/4 Bb4/4 A4/4 | F4/4 G4/4 A4/4 Bb4/4 | G4/1",
    lower: "C3 C3 D3 D3 E3 F3 G3 A3 G3 Bb3 C4",
  },
  "punctus-c1-3v-upper-s4-lower": {
    middle: "E4 G4 F4 A4 G4 C5 Bb4 A4 Bb4 F4 E4",
    lower:
      "C3/2 E3/2 | ~/2 C3/2 | D3/2 F3/2 | ~/2 D3/2 | E3/2 G3/2 | ~/2 F3/2 | G3/2 G2/2 | D3/2 A2/2 | ~/2 G2/2 | F2/2 Bb2/2 | C3/1",
  },
  "punctus-c1-3v-upper-s4-middle": {
    middle:
      "r/2 E4/2 | ~/2 G4/2 | ~/2 F4/2 | ~/2 A4/2 | ~/2 G4/2 | ~/2 F4/2 | ~/2 E4/2 | F4/2 A4/2 | Bb4/2 G4/2 | ~/2 F4/2 | E4/1",
    lower: "C3 C3 D3 D3 E3 F3 G3 A3 G3 Bb3 C4",
  },
  "punctus-c1-3v-upper-s5-lower": {
    middle: "E4 G4 F4 A4 G4 C5 Bb4 A4 G4 Bb4 G4",
    lower:
      "C3/2 E3/2 | ~/2 D3/4 C3/4 | D3/4 E3/8 D3/8 C3/4 Bb2/4 | A2/4 Bb2/4 C3/4 D3/4 | E3/2. D3/4 | C3/4 D3/8 C3/8 Bb2/4 A2/4 | Bb2/4 C3/4 D3/4 E3/4 | F3/2 D3/4 C3/8 D3/8 | E3/2 G3/2 | ~/4 D3/8 C3/8 Bb2/2 | C3/1",
  },
  "punctus-c1-3v-upper-s5-middle": {
    middle:
      "r/2 E4/2 | ~/4 F4/4 G4/4 A4/4 | B4/2 C5/4 D5/4 | B4/2 A4/2 | ~/2 G4/4 B4/4 | A4/4 G4/8 A4/8 B4/4 C5/4 | E5/4 D5/4 E5/4 D5/4 | C5/2 A4/4 Bb4/8 C5/8 | Bb4/2 G4/2 | ~/4 F4/4 G4/2 | E4/1",
    lower: "C3 C3 D3 D3 E3 F3 G3 A3 G3 Bb3 C4",
  },
  "punctus-d2-3v-lower-s2-middle": {
    upper: "D5 C5 E5 D5 C5 D5 Bb4 C5 D5 C#5 D5",
    middle:
      "r/2 F4/2 | A4/2 F4/2 | G4/2 E4/2 | B3/2 D4/2 | A3/2 E4/2 | D4/2 E4/2 | F4/2 D4/2 | C4/2 Bb3/2 | A3/2 D4/2 | E4/2 C#4/2 | A3/1",
  },
  "punctus-d2-3v-lower-s2-upper": {
    upper:
      "r/2 D5/2 | C5/2 A4/2 | B4/2 A4/2 | G4/2 B4/2 | C5/2 F4/2 | A4/2 G4/2 | F4/2 A4/2 | C5/2 Bb4/2 | A4/2 D5/2 | E5/2 C#5/2 | D5/1",
    middle: "F4 A4 G4 B4 A4 D4 F4 E4 A4 G4 A4",
  },
  "punctus-d2-3v-lower-s3-middle": {
    upper: "D5 C5 C5 B4 C5 D5 B4 C5 D5 C#5 D5",
    middle:
      "r/4 D5/4 C5/4 B4/4 | A4/4 G4/4 F4/4 A4/4 | G4/4 F4/4 E4/4 D4/4 | E4/4 F4/4 G4/4 F4/4 | E4/4 D4/4 E4/4 F4/4 | D4/4 E4/4 F4/4 E4/4 | F4/4 E4/4 F4/4 E4/4 | C4/4 D4/4 E4/4 G4/4 | A4/4 G4/4 F4/4 A4/4 | G4/4 F4/4 E4/4 G4/4 | A4/1",
  },
  "punctus-d2-3v-lower-s3-upper": {
    upper:
      "r/4 A4/4 G4/4 F4/4 | A4/4 G4/4 A4/4 Bb4/4 | C5/4 D5/4 E5/4 D5/4 | B4/4 C5/4 D5/4 C5/4 | A4/4 B4/4 C5/4 B4/4 | A4/4 B4/4 C5/4 D5/4 | B4/4 C5/4 D5/4 B4/4 | C5/4 B4/4 A4/4 G4/4 | A4/4 B4/4 C5/4 D5/4 | C5/4 B4/4 C#5/4 C#4/4 | D4/1",
    middle: "D4 C4 E4 D4 C4 D4 F4 E4 D4 G4 D4",
  },
  "punctus-d2-3v-lower-s4-middle": {
    upper: "D5 C5 E5 D5 C5 D5 Bb4 C5 D5 C#5 D5",
    middle:
      "r/2 F4/2 | ~/2 A4/2 | ~/2 G4/2 | ~/2 Bb4/2 | ~/2 A4/2 | ~/2 D4/2 | ~/2 F4/2 | ~/2 E4/2 | D4/2 F4/2 | G4/2 G3/2 | A3/1",
  },
  "punctus-d2-3v-lower-s4-upper": {
    upper:
      "r/2 A4/2 | ~/2 C5/2 | ~/2 E5/2 | ~/2 D5/2 | ~/2 C5/2 | D5/2 A4/2 | ~/2 B4/2 | ~/2 C5/2 | ~/2 D5/2 | ~/2 C#5/2 | D5/1",
    middle: "F4 A4 G4 B4 A4 D4 F4 E4 A4 G4 A4",
  },
  "punctus-d2-3v-lower-s5-middle": {
    upper: "D5 C5 E5 D5 C5 D5 Bb4 C5 D5 C#5 D5",
    middle:
      "r/2 F4/2 | ~/4 E4/4 F4/4 E4/4 | C4/2 D4/4 E4/4 | B3/2 G4/2 | ~/2 F4/4 E4/4 | F4/4 E4/8 D4/8 E4/4 F4/4 | Bb4/4 A4/4 G4/4 F4/4 | G4/2 E4/4 F4/8 E4/8 | D4/2 A4/2 | ~/4 G4/4 E4/2 | A4/1",
  },
  "punctus-d2-3v-lower-s5-upper": {
    upper:
      "r/2 D5/2 | ~/4 C5/4 Bb4/4 A4/4 | C5/2 D5/4 E5/4 | D5/2 E5/2 | ~/2 C5/2 | ~/2 B4/4 A4/4 | B4/2. A4/4 | G4/2 C5/2 | ~/2 D5/2 | ~/4 C#5/8 B4/8 C#5/2 | D5/1",
    middle: "F4 A4 G4 B4 A4 D4 F4 E4 A4 G4 A4",
  },
  "punctus-d2-3v-middle-s2-lower": {
    upper: "A4 Bb4 A4 Bb4 C5 Bb4 F4 G4 Bb4 A4 A4",
    lower:
      "r/2 D3/2 | Bb2/2 D3/2 | C3/2 A2/2 | G2/2 Bb2/2 | A2/2 C3/2 | D3/2 Bb2/2 | D3/2 F3/2 | E3/2 C3/2 | Bb2/2 D3/2 | ~/2 C#3/2 | D3/1",
  },
  "punctus-d2-3v-middle-s2-upper": {
    upper:
      "r/2 D5/2 | D4/2 D5/2 | C5/2 A4/2 | G4/2 Bb4/2 | C5/2 E5/2 | D5/2 E5/2 | F5/2 D5/2 | A4/2 C5/2 | Bb4/2 A4/2 | ~/2 C#5/2 | A4/1",
    lower: "D3 Bb2 C3 Bb2 A2 Bb2 D3 C3 D3 C#3 D3",
  },
  "punctus-d2-3v-middle-s3-lower": {
    upper: "A4 Bb4 A4 Bb4 C5 Bb4 F4 G4 D5 C#5 D5",
    lower:
      "r/4 D3/4 E3/4 F3/4 | D3/4 C3/4 Bb2/4 D3/4 | C3/4 Bb2/4 C3/4 Bb2/4 | G2/4 A2/4 Bb2/4 A2/4 | F2/4 G2/4 A2/4 F2/4 | Bb2/4 A2/4 Bb2/4 C3/4 | D3/4 E3/4 F3/4 E3/4 | C3/4 D3/4 E3/4 G3/4 | D3/4 E3/4 F3/4 G3/4 | A3/4 G3/4 A3/4 A2/4 | D3/1",
  },
  "punctus-d2-3v-middle-s3-upper": {
    upper:
      "r/4 D5/4 C5/4 B4/4 | A4/4 B4/4 C5/4 D5/4 | C5/4 D5/4 E5/4 D5/4 | E5/4 D5/4 E5/4 D5/4 | C5/4 B4/4 A4/4 C5/4 | D5/4 E5/4 F5/4 E5/4 | F5/4 E5/4 F5/4 G5/4 | A5/4 G5/4 F5/4 E5/4 | D5/4 C5/4 D5/4 B4/4 | A4/4 G4/4 A4/4 G4/4 | A4/1",
    lower: "D3 D3 E3 C3 A2 Bb2 D3 C3 D3 C#3 D3",
  },
  "punctus-d2-3v-middle-s4-lower": {
    upper: "A4 Bb4 A4 Bb4 C5 D5 Bb4 A4 Bb4 A4 A4",
    lower:
      "r/2 D3/2 | ~/2 Bb2/2 | C3/2 A2/2 | G2/2 G3/2 | ~/2 F3/2 | ~/2 Bb2/2 | ~/2 D3/2 | ~/2 C3/2 | Bb2/2 D3/2 | ~/2 C#3/2 | D3/1",
  },
  "punctus-d2-3v-middle-s4-upper": {
    upper:
      "r/2 A4/2 | Bb4/2 D5/2 | ~/2 C5/2 | G4/2 Bb4/2 | C5/2 E5/2 | ~/2 D5/2 | ~/2 A4/2 | ~/2 C5/2 | ~/2 D5/2 | ~/2 C#5/2 | D5/1",
    lower: "D3 Bb2 C3 Bb2 A2 Bb2 D3 C3 F3 A3 D3",
  },
  "punctus-d2-3v-middle-s5-lower": {
    upper: "A4 Bb4 A4 Bb4 C5 Bb4 Bb4 C5 A4 A4 A4",
    lower:
      "r/2 D3/2 | ~/2 Bb2/4 D3/4 | C3/2 Bb2/4 A2/4 | G2/4 A2/8 G2/8 A2/4 Bb2/4 | A2/2 G2/4 F2/4 | Bb2/4 A2/8 Bb2/8 C3/4 D3/4 | Bb2/2 Bb3/2 | ~/4 A3/8 G3/8 A3/2 | ~/2 D3/2 | ~/4 E3/8 D3/8 C#3/2 | D3/1",
  },
  "punctus-d2-3v-middle-s5-upper": {
    upper:
      "r/2 A4/2 | ~/4 G4/4 A4/4 Bb4/4 | A4/4 G4/4 A4/4 G4/4 | Bb4/2. D5/4 | C5/2 A4/2 | ~/2 G4/4 F4/4 | Bb4/2 A4/2 | ~/4 C5/8 Bb4/8 C5/2 | ~/2 Bb4/2 | ~/2 A4/2 | D4/1",
    lower: "D3 Bb2 C3 Bb2 A2 Bb2 D3 C3 D3 C#3 D3",
  },
  "punctus-d2-3v-upper-s2-lower": {
    middle: "F4 A4 Bb4 G4 C5 D5 A4 B4 A4 A4 D4",
    lower:
      "D3/2 F3/2 | D3/2 F3/2 | G3/2 F3/2 | E3/2 D3/2 | C3/2 F3/2 | D3/2 E3/2 | F3/2 D3/2 | G3/2 G2/2 | A2/2 D3/2 | ~/2 C#3/2 | D3/1",
  },
  "punctus-d2-3v-upper-s2-middle": {
    middle:
      "r/2 F4/2 | A4/2 F4/2 | G4/2 E4/2 | D4/2 E4/2 | F4/2 E4/2 | D4/2 F4/2 | A4/2 F4/2 | E4/2 G4/2 | F4/2 G4/2 | A4/2 E4/2 | A4/1",
    lower: "D3 A3 G3 Bb3 A3 Bb3 F3 G3 D3 C#3 D3",
  },
  "punctus-d2-3v-upper-s3-lower": {
    middle: "F4 A4 Bb4 G4 C5 D5 Bb4 A4 F4 A4 A4",
    lower:
      "D3/4 C3/4 D3/4 C3/4 | D3/4 C3/4 D3/4 F3/4 | G3/4 F3/4 G3/4 A3/4 | Bb3/4 C4/4 Bb3/4 A3/4 | F3/4 G3/4 A3/4 F3/4 | Bb3/4 A3/4 G3/4 F3/4 | G3/4 A3/4 Bb3/4 G3/4 | C4/4 Bb3/4 A3/4 G3/4 | A3/4 G3/4 F3/4 D3/4 | C#3/4 A2/4 B2/4 C#3/4 | D3/1",
  },
  "punctus-d2-3v-upper-s3-middle": {
    middle:
      "F4/4 G4/4 A4/4 Bb4/4 | D5/4 C5/4 Bb4/4 A4/4 | G4/4 A4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 G4/4 | F4/4 G4/4 A4/4 C5/4 | D5/4 C5/4 Bb4/4 A4/4 | Bb4/4 C5/4 D5/4 C5/4 | A4/4 B4/4 C5/4 B4/4 | A4/4 G4/4 F4/4 G4/4 | A4/4 G4/4 A4/4 G4/4 | A4/1",
    lower: "D3 Bb2 C3 Bb2 A2 Bb2 D3 C3 D3 C#3 D3",
  },
  "punctus-d2-3v-upper-s4-lower": {
    middle: "F4 A4 G4 G4 C5 D5 Bb4 C5 F4 A4 A4",
    lower:
      "D3/2 F3/2 | ~/2 D3/2 | E3/2 C3/2 | ~/2 B2/2 | C3/2 A2/2 | F3/2 D3/2 | ~/2 G3/2 | C3/2 E3/2 | ~/2 D3/2 | ~/2 C#3/2 | D3/1",
  },
  "punctus-d2-3v-upper-s4-middle": {
    middle:
      "r/2 F4/2 | ~/2 A4/2 | Bb4/2 G4/2 | ~/2 D4/2 | E4/2 F4/2 | ~/2 D4/2 | ~/2 F4/2 | E4/2 G4/2 | F4/2 A4/2 | ~/2 E4/2 | A4/1",
    lower: "D3 A3 G3 Bb3 A3 Bb3 F3 G3 D3 C#3 D3",
  },
  "punctus-d2-3v-upper-s5-lower": {
    middle: "F4 A4 G4 G4 C5 D5 Bb4 C5 F4 A4 A4",
    lower:
      "D3/2 F3/2 | ~/2 E3/4 D3/4 | E3/2 F3/4 G3/4 | Bb3/4 A3/4 G3/4 E3/4 | F3/4 E3/8 D3/8 C3/4 A2/4 | Bb2/2 D3/2 | ~/2 Bb2/2 | ~/2 A2/4 C3/4 | A2/2 D3/2 | ~/2 C#3/2 | D3/1",
  },
  "punctus-d2-3v-upper-s5-middle": {
    middle:
      "r/2 D4/2 | ~/4 E4/4 F4/4 E4/4 | C4/4 D4/8 E4/8 F4/4 G4/4 | E4/2 G4/2 | ~/4 F4/8 G4/8 F4/2 | ~/4 G4/4 A4/4 Bb4/4 | A4/4 G4/8 F4/8 G4/4 A4/4 | C5/2 A4/2 | ~/4 G4/4 A4/2 | ~/4 G4/8 F4/8 E4/2 | A4/1",
    lower: "D3 D3 E3 C3 A2 Bb2 D3 C3 D3 C#3 D3",
  },
  "punctus-e1-3v-lower-s2-middle": {
    upper: "B4 G4 A4 B4 C5 B4 A4 B4 C5 B4 D5 E5",
    middle:
      "r/2 E4/2 | D4/2 E4/2 | F4/2 D4/2 | G4/2 F4/2 | E4/2 F4/2 | G4/2 F4/2 | E4/2 F4/2 | G4/2 F4/2 | E4/2 F4/2 | G4/2 E4/2 | F4/2 A4/2 | B4/1",
  },
  "punctus-e1-3v-lower-s2-upper": {
    upper:
      "r/2 Bb4/2 | G4/2 Bb4/2 | A4/2 Bb4/2 | C5/2 Bb4/2 | A4/2 C5/2 | Bb4/2 A4/2 | G4/2 A4/2 | G4/2 B4/2 | C5/2 D5/2 | E5/2 D5/2 | F5/2 D5/2 | E5/1",
    middle: "G4 E4 F4 G4 F4 G4 E4 D4 E4 G4 A4 B4",
  },
  "punctus-e1-3v-lower-s3-middle": {
    upper: "B4 G4 A4 B4 C5 B4 A4 B4 C5 B4 D5 B4",
    middle:
      "r/4 E4/4 F4/4 G4/4 | E4/4 F4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 A4/4 | G4/4 F4/4 G4/4 F4/4 | E4/4 F4/4 E4/4 D4/4 | E4/4 F4/4 G4/4 F4/4 | E4/4 D4/4 E4/4 D4/4 | B3/4 C4/4 D4/4 C4/4 | A3/4 B3/4 C4/4 D4/4 | E4/4 F4/4 G4/4 E4/4 | D4/4 F4/4 E4/4 D4/4 | E4/1",
  },
  "punctus-e1-3v-lower-s3-upper": {
    upper:
      "r/4 B4/4 A4/4 G4/4 | B4/4 A4/4 B4/4 C5/4 | D5/4 C5/4 B4/4 A4/4 | B4/4 A4/4 B4/4 C5/4 | A4/4 B4/4 C5/4 D5/4 | E5/4 D5/4 C5/4 B4/4 | A4/4 B4/4 C5/4 B4/4 | G4/4 A4/4 B4/4 G4/4 | C5/4 B4/4 C5/4 A4/4 | B4/4 A4/4 B4/4 C5/4 | D5/4 C5/4 B4/4 A4/4 | E4/1",
    middle: "E4 D4 F4 G4 F4 G4 E4 G4 F4 D4 D4 E4",
  },
  "punctus-e1-3v-lower-s4-middle": {
    upper: "B4 G4 A4 B4 C5 B4 A4 B4 C5 B4 D5 E5",
    middle:
      "r/2 E4/2 | ~/2 D4/2 | ~/2 F4/2 | G4/2 E4/2 | ~/2 F4/2 | G4/2 B4/2 | E4/2 A4/2 | ~/2 G4/2 | ~/2 F4/2 | ~/2 E4/2 | F4/2 A4/2 | E4/1",
  },
  "punctus-e1-3v-lower-s4-upper": {
    upper:
      "r/2 G4/2 | ~/2 B4/2 | ~/2 A4/2 | B4/2 C5/2 | ~/2 A4/2 | B4/2 G4/2 | ~/2 A4/2 | ~/2 G4/2 | A4/2 C5/2 | ~/2 B4/2 | C5/2 D5/2 | E5/1",
    middle: "G4 E4 F4 G4 F4 G4 E4 D4 E4 G4 A4 B4",
  },
  "punctus-e1-3v-lower-s5-middle": {
    upper: "B4 G4 A4 B4 C5 B4 A4 B4 C5 B4 D5 E5",
    middle:
      "r/2 E4/2 | ~/4 D4/4 E4/4 D4/4 | F4/2 G4/4 A4/4 | G4/2 E4/2 | ~/2 D4/4 C4/4 | D4/4 C4/8 B3/8 A3/4 G3/4 | A3/4 B3/4 C4/4 E4/4 | D4/2 G4/4 F4/8 G4/8 | F4/2 E4/2 | ~/4 G4/4 B4/2 | ~/2 A4/2 | E4/1",
  },
  "punctus-e1-3v-lower-s5-upper": {
    upper:
      "r/2 B4/2 | ~/4 C5/4 D5/4 E5/4 | D5/2 C5/4 B4/4 | C5/2 B4/2 | ~/2 A4/4 G4/4 | E4/4 F4/8 G4/8 F4/4 E4/4 | A4/4 B4/4 C5/4 A4/4 | G4/2 B4/4 C5/8 D5/8 | C5/2 E5/2 | ~/4 D5/4 E5/2 | ~/2 D5/2 | E5/1",
    middle: "G4 E4 F4 G4 F4 G4 E4 D4 E4 G4 A4 B4",
  },
  "punctus-e1-3v-middle-s2-lower": {
    upper: "E5 D5 F5 C5 D5 C5 E5 D5 E5 C5 D5 B4",
    lower:
      "r/2 E3/2 | B2/2 C3/2 | D3/2 A2/2 | C3/2 E3/2 | D3/2 F3/2 | E3/2 D3/2 | C3/2 A2/2 | B2/2 D3/2 | C3/2 D3/2 | E3/2 C3/2 | F3/2 D3/2 | E3/1",
  },
  "punctus-e1-3v-middle-s2-upper": {
    upper:
      "r/2 B4/2 | G4/2 B4/2 | C5/2 D5/2 | E5/2 C5/2 | D5/2 C5/2 | E5/2 G5/2 | E5/2 G5/2 | F5/2 G5/2 | A5/2 E5/2 | C5/2 E5/2 | ~/2 D5/2 | B4/1",
    lower: "E3 B2 A2 C3 F3 E3 C3 D3 C3 E3 D3 E3",
  },
  "punctus-e1-3v-middle-s3-lower": {
    upper: "B4 C5 B4 C5 F5 E5 F5 G5 A5 E5 A4 E5",
    lower:
      "r/4 E3/4 F3/4 G3/4 | E3/4 D3/4 E3/4 C3/4 | D3/4 E3/4 F3/4 G3/4 | A3/4 Bb3/4 C4/4 Bb3/4 | A3/4 G3/4 A3/4 F3/4 | C4/4 Bb3/4 A3/4 G3/4 | F3/4 E3/4 F3/4 A3/4 | B3/4 A3/4 B3/4 G3/4 | C4/4 B3/4 C4/4 B3/4 | C4/4 B3/4 A3/4 G3/4 | A3/4 G3/4 A3/4 D3/4 | E3/1",
  },
  "punctus-e1-3v-middle-s3-upper": {
    upper:
      "E4/4 F4/4 G4/4 A4/4 | B4/4 C5/4 D5/4 E5/4 | F5/4 E5/4 D5/4 C5/4 | E5/4 D5/4 C5/4 B4/4 | A4/4 B4/4 C5/4 D5/4 | C5/4 B4/4 C5/4 D5/4 | E5/4 D5/4 C5/4 A4/4 | F5/4 E5/4 F5/4 G5/4 | A5/4 G5/4 F5/4 E5/4 | C5/4 D5/4 E5/4 C5/4 | B4/4 A4/4 B4/4 A4/4 | E4/1",
    lower: "E3 B2 A2 C3 F3 E3 C3 D3 C3 E3 D3 E3",
  },
  "punctus-e1-3v-middle-s4-lower": {
    upper: "G4 B4 C5 A4 C5 B4 E5 F5 D5 C5 D5 B4",
    lower:
      "r/2 E3/2 | ~/2 G3/2 | A3/2 A2/2 | ~/2 C3/2 | ~/2 A2/2 | B2/2 E3/2 | C3/2 E3/2 | ~/2 D3/2 | ~/2 F3/2 | ~/2 E3/2 | F3/2 D3/2 | E3/1",
  },
  "punctus-e1-3v-middle-s4-upper": {
    upper:
      "r/2 G4/2 | ~/2 D5/2 | ~/2 C5/2 | ~/2 A4/2 | ~/2 C5/2 | ~/2 B4/2 | ~/2 A4/2 | B4/2 D5/2 | E5/2 C5/2 | ~/2 B4/2 | ~/2 A4/2 | E4/1",
    lower: "E3 B2 A2 C3 F3 E3 C3 D3 C3 E3 D3 E3",
  },
  "punctus-e1-3v-middle-s5-lower": {
    upper: "G4 B4 A4 B4 C5 D5 E5 D5 C5 E5 A4 E5",
    lower:
      "r/2 E3/2 | ~/2 D3/4 C3/4 | D3/4 C3/4 Bb2/4 A2/4 | G2/4 F2/8 E2/8 F2/4 G2/4 | A2/2 C3/2 | ~/4 B2/8 A2/8 B2/2 | ~/4 A2/4 C3/4 A2/4 | D3/2 C3/4 B2/4 | C3/4 B2/4 A2/4 B2/4 | C3/2 E3/2 | ~/4 F3/4 D3/2 | E3/1",
  },
  "punctus-e1-3v-middle-s5-upper": {
    upper:
      "r/2 B4/2 | ~/4 C5/4 D5/4 G4/4 | A4/2 B4/4 C5/4 | A4/2 C5/2 | ~/2 D5/2 | ~/2 C5/4 Bb4/4 | A4/2. G4/4 | F4/2 F5/2 | ~/2 E5/2 | ~/4 D5/4 C5/2 | ~/4 Bb4/4 A4/2 | E4/1",
    lower: "E3 B2 A2 C3 F3 E3 C3 D3 C3 E3 D3 E3",
  },
  "punctus-e1-3v-upper-s2-lower": {
    middle: "B3 D4 C4 B3 C4 D4 C4 D4 C4 E4 D4 B3",
    lower:
      "E3/2 G3/2 | B3/2 G3/2 | A3/2 F3/2 | G3/2 E3/2 | C3/2 F3/2 | Bb2/2 Bb3/2 | A3/2 F3/2 | D3/2 E3/2 | F3/2 C3/2 | G3/2 E3/2 | F3/2 D3/2 | E3/1",
  },
  "punctus-e1-3v-upper-s2-middle": {
    middle:
      "r/2 E4/2 | D4/2 E4/2 | F4/2 A4/2 | B4/2 G4/2 | E4/2 F4/2 | G4/2 F4/2 | E4/2 F4/2 | G4/2 F4/2 | E4/2 F4/2 | E4/2 C4/2 | B3/2 D4/2 | B3/1",
    lower: "E3 B2 A2 G2 C3 B2 A2 G2 A2 C3 D3 E3",
  },
  "punctus-e1-3v-upper-s3-lower": {
    middle: "G3 B3 A3 B3 C4 B3 E4 F4 F4 E4 D4 B3",
    lower:
      "E3/4 F3/4 G3/4 F3/4 | E3/4 F3/4 G3/4 F3/4 | D3/4 E3/4 F3/4 D3/4 | G3/4 F3/4 E3/4 D3/4 | C3/4 B2/4 C3/4 D3/4 | E3/4 D3/4 E3/4 D3/4 | C3/4 D3/4 E3/4 C3/4 | D3/4 E3/4 F3/4 G3/4 | A3/4 G3/4 A3/4 G3/4 | E3/4 F3/4 G3/4 C3/4 | D3/4 F3/4 E3/4 D3/4 | E3/1",
  },
  "punctus-e1-3v-upper-s3-middle": {
    middle:
      "r/4 E4/4 F4/4 G4/4 | E4/4 F4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 A4/4 | Bb4/4 A4/4 Bb4/4 A4/4 | F4/4 G4/4 A4/4 G4/4 | E4/4 F4/4 G4/4 F4/4 | E4/4 D4/4 C4/4 D4/4 | E4/4 F4/4 G4/4 E4/4 | A4/4 G4/4 F4/4 E4/4 | D4/4 E4/4 D4/4 E4/4 | F4/4 E4/4 D4/4 B3/4 | B4/1",
    lower: "E3 E3 F3 G3 F3 G3 A3 G3 F3 G3 D3 E3",
  },
  "punctus-e1-3v-upper-s4-lower": {
    middle: "G3 B3 A3 B3 C4 B3 E4 F4 F4 E4 D4 B3",
    lower:
      "E2/2 G2/2 | ~/2 E2/2 | F2/2 A2/2 | ~/2 G2/2 | ~/2 F2/2 | G2/2 E2/2 | ~/2 E3/2 | ~/2 D3/2 | ~/2 F3/2 | G3/2 C3/2 | F3/2 D3/2 | E3/1",
  },
  "punctus-e1-3v-upper-s4-middle": {
    middle:
      "r/2 B3/2 | ~/2 D4/2 | ~/2 C4/2 | ~/2 B3/2 | C4/2 E4/2 | ~/2 D4/2 | E4/2 F4/2 | ~/2 E4/2 | ~/2 F4/2 | ~/2 E4/2 | ~/2 D4/2 | B3/1",
    lower: "E3 B2 A2 G2 C3 B2 A2 G2 A2 C3 D3 E3",
  },
  "punctus-e1-3v-upper-s5-lower": {
    middle: "G3 B3 A3 B3 C4 B3 E4 F4 F4 D4 D4 B3",
    lower:
      "E3/2 G3/2 | ~/2 F3/4 E3/4 | F3/2 G3/4 A3/4 | G3/4 E3/8 F3/8 E3/4 D3/4 | C3/4 D3/4 E3/4 F3/4 | G3/2 E3/2 | ~/4 C4/4 A3/2 | ~/4 G3/4 F3/4 E3/4 | F3/2 A3/4 Bb3/8 A3/8 | Bb3/2 Bb2/2 | ~/2 D3/2 | E3/1",
  },
  "punctus-e1-3v-upper-s5-middle": {
    middle:
      "r/2 E4/2 | ~/4 D4/4 C4/4 B3/4 | C4/2 B3/4 A3/4 | B3/2 E4/2 | ~/2 D4/4 C4/4 | D4/4 E4/8 F4/8 G4/4 F4/4 | E4/4 F4/4 G4/4 A4/4 | B4/2 A4/4 G4/8 F4/8 | E4/2 F4/2 | ~/4 G4/4 E4/2 | ~/2 D4/2 | B3/1",
    lower: "E3 B2 A2 G2 C3 B2 A2 G2 A2 C3 D3 E3",
  },
  "punctus-f1-3v-lower-s2-middle": {
    upper: "C5 Bb4 A4 G4 A4 Bb4 A4 F4 E4 F4",
    middle:
      "r/2 A3/2 | Bb3/2 G3/2 | F3/2 F4/2 | E4/2 D4/2 | C4/2 E4/2 | D4/2 F4/2 | E4/2 D4/2 | C4/2 D4/2 | E4/2 G4/2 | C4/1",
  },
  "punctus-f1-3v-lower-s2-upper": {
    upper:
      "r/2 A4/2 | B4/2 E5/2 | C5/2 B4/2 | A4/2 G4/2 | A4/2 C5/2 | Bb4/2 A4/2 | C5/2 D5/2 | E5/2 C5/2 | D5/2 E5/2 | F5/1",
    middle: "F4 E4 F4 E4 F4 D4 E4 C4 B3 C4",
  },
  "punctus-f1-3v-lower-s3-middle": {
    upper: "C5 B4 A4 G4 A4 B4 A4 A4 B4 A4",
    middle:
      "r/4 F4/4 E4/4 D4/4 | E4/4 D4/4 E4/4 D4/4 | C4/4 D4/4 E4/4 F4/4 | E4/4 F4/4 G4/4 E4/4 | F4/4 E4/4 D4/4 C4/4 | D4/4 E4/4 F4/4 E4/4 | C4/4 D4/4 E4/4 D4/4 | E4/4 F4/4 E4/4 F4/4 | E4/4 G4/4 F4/4 E4/4 | F4/1",
  },
  "punctus-f1-3v-lower-s3-upper": {
    upper:
      "r/4 C5/4 B4/4 A4/4 | G4/4 A4/4 B4/4 E5/4 | A4/4 B4/4 C5/4 B4/4 | A4/4 G4/4 A4/4 G4/4 | F4/4 G4/4 A4/4 G4/4 | F4/4 G4/4 A4/4 B4/4 | C5/4 D5/4 E5/4 D5/4 | C5/4 D5/4 E5/4 F5/4 | E5/4 D5/4 E5/4 E4/4 | F4/1",
    middle: "C4 E4 F4 E4 F4 D4 E4 F4 Bb3 C4",
  },
  "punctus-f1-3v-lower-s4-middle": {
    upper: "C5 Bb4 A4 G4 A4 Bb4 A4 F4 E4 F4",
    middle:
      "r/2 F4/2 | ~/2 E4/2 | ~/2 F4/2 | ~/2 E4/2 | ~/2 F4/2 | ~/2 D4/2 | E4/2 C4/2 | ~/2 F4/2 | G4/2 E4/2 | C4/1",
  },
  "punctus-f1-3v-lower-s4-upper": {
    upper:
      "r/2 A4/2 | ~/2 G4/2 | F4/2 A4/2 | ~/2 G4/2 | A4/2 C5/2 | ~/2 B4/2 | ~/2 A4/2 | ~/2 F4/2 | ~/2 E4/2 | F4/1",
    middle: "F4 E4 F4 E4 F4 D4 E4 C4 B3 C4",
  },
  "punctus-f1-3v-lower-s5-middle": {
    upper: "C5 Bb4 A4 G4 A4 Bb4 A4 F4 E4 F4",
    middle:
      "r/2 F4/2 | ~/4 E4/4 D4/4 E4/4 | F4/2 E4/4 F4/4 | E4/2 G4/2 | ~/2 F4/4 E4/4 | D4/4 E4/8 D4/8 E4/4 F4/4 | E4/4 D4/4 E4/4 D4/4 | C4/2 C5/2 | ~/2 B4/2 | A4/1",
  },
  "punctus-f1-3v-lower-s5-upper": {
    upper:
      "r/2 A4/2 | ~/4 B4/4 G4/4 G5/4 | F5/2 E5/4 D5/4 | C5/2 E5/2 | ~/2 D5/4 C5/4 | B4/4 A4/8 B4/8 A4/4 G4/4 | A4/4 B4/4 C5/4 D5/4 | E5/2 F5/2 | ~/2 E5/2 | F5/1",
    middle: "F4 E4 F4 E4 F4 D4 E4 C4 B3 C4",
  },
  "punctus-f1-3v-middle-s2-lower": {
    upper: "C5 E5 D5 E5 D5 F5 E5 D5 C5 A4",
    lower:
      "r/2 F2/2 | E2/2 G2/2 | F2/2 F3/2 | E3/2 C3/2 | D3/2 F3/2 | D3/2 F3/2 | A3/2 G3/2 | F3/2 D3/2 | E3/2 E2/2 | F2/1",
  },
  "punctus-f1-3v-middle-s2-upper": {
    upper:
      "r/2 C5/2 | E5/2 D5/2 | C5/2 D5/2 | C5/2 E5/2 | D5/2 E5/2 | F5/2 A5/2 | F5/2 E5/2 | D5/2 C5/2 | E5/2 C5/2 | A4/1",
    lower: "F2 E2 F2 E2 F2 F2 A2 F2 E2 F2",
  },
  "punctus-f1-3v-middle-s3-lower": {
    upper: "C5 E5 D5 E5 D5 F5 E5 D5 C5 A4",
    lower:
      "r/4 F3/4 E3/4 D3/4 | C3/4 D3/4 E3/4 C3/4 | F3/4 E3/4 F3/4 E3/4 | C3/4 D3/4 E3/4 C3/4 | F3/4 E3/4 D3/4 C3/4 | D3/4 E3/4 F3/4 E3/4 | C3/4 D3/4 E3/4 C3/4 | F3/4 E3/4 F3/4 D3/4 | E3/4 C3/4 D3/4 E3/4 | F3/1",
  },
  "punctus-f1-3v-middle-s3-upper": {
    upper:
      "A4/4 B4/4 C5/4 D5/4 | C5/4 D5/4 E5/4 D5/4 | C5/4 B4/4 C5/4 B4/4 | G4/4 A4/4 B4/4 C5/4 | D5/4 C5/4 B4/4 A4/4 | F4/4 G4/4 A4/4 B4/4 | C5/4 D5/4 E5/4 F5/4 | D5/4 C5/4 Bb4/4 A4/4 | C5/4 Bb4/4 C5/4 Bb4/4 | A4/1",
    lower: "F2 E2 F2 E2 F2 F2 A2 F2 E2 F2",
  },
  "punctus-f1-3v-middle-s4-lower": {
    upper: "C5 E5 D5 E5 D5 F5 E5 D5 C5 A4",
    lower:
      "r/2 F3/2 | E3/2 G3/2 | ~/2 F3/2 | E3/2 C3/2 | D3/2 F3/2 | ~/2 D3/2 | E3/2 C3/2 | D3/2 F3/2 | ~/2 E3/2 | F3/1",
  },
  "punctus-f1-3v-middle-s4-upper": {
    upper:
      "r/2 A4/2 | G4/2 B4/2 | A4/2 C5/2 | ~/2 E5/2 | ~/2 D5/2 | ~/2 F5/2 | ~/2 E5/2 | ~/2 D5/2 | ~/2 C5/2 | A4/1",
    lower: "F2 E2 F2 E2 F2 F2 A2 F2 E2 F2",
  },
  "punctus-f1-3v-middle-s5-lower": {
    upper: "A4 B4 C5 E5 C5 F5 E5 D5 C5 C5",
    lower:
      "r/2 F3/2 | ~/4 E3/8 F3/8 E3/2 | ~/2 D3/4 C3/4 | A2/4 B2/4 C3/4 B2/4 | C3/2 B2/4 A2/4 | F2/4 E2/4 F2/4 G2/4 | A2/2. G2/4 | F2/2 F3/2 | ~/4 E3/8 F3/8 E3/2 | F3/1",
  },
  "punctus-f1-3v-middle-s5-upper": {
    upper:
      "r/2 C5/2 | ~/4 D5/4 E5/4 C5/4 | D5/2 C5/4 A4/4 | G4/2 C5/2 | ~/2 D5/2 | ~/2 C5/4 Bb4/4 | C5/2. Bb4/4 | C5/2 D5/2 | ~/4 C5/8 Bb4/8 C5/2 | F5/1",
    lower: "F2 E2 F2 E2 F2 F2 A2 F2 E2 F2",
  },
  "punctus-f1-3v-upper-s2-lower": {
    middle: "C4 E4 F4 G4 F4 D4 E4 F4 E4 C4",
    lower:
      "F3/2 A3/2 | G3/2 E3/2 | D3/2 F3/2 | E3/2 C3/2 | D3/2 E3/2 | F3/2 G3/2 | E3/2 C3/2 | D3/2 F3/2 | ~/2 E3/2 | F3/1",
  },
  "punctus-f1-3v-upper-s2-middle": {
    middle:
      "r/2 A3/2 | B3/2 C4/2 | F3/2 G3/2 | A3/2 C4/2 | F4/2 E4/2 | D4/2 E4/2 | F4/2 E4/2 | F4/2 D4/2 | ~/2 C4/2 | A3/1",
    lower: "F3 E3 D3 C3 D3 B2 A2 D3 E3 F3",
  },
  "punctus-f1-3v-upper-s3-lower": {
    middle: "A3 B3 A3 E4 C4 F4 E4 C4 C4 A3",
    lower:
      "F3/4 E3/4 F3/4 A3/4 | E3/4 D3/4 E3/4 D3/4 | C3/4 B2/4 A2/4 G2/4 | A2/4 G2/4 F2/4 E2/4 | F2/4 G2/4 A2/4 G2/4 | F2/4 G2/4 A2/4 Bb2/4 | C3/4 D3/4 E3/4 C3/4 | F3/4 E3/4 D3/4 C3/4 | E3/4 C3/4 D3/4 E3/4 | F3/1",
  },
  "punctus-f1-3v-upper-s3-middle": {
    middle:
      "r/4 F4/4 E4/4 D4/4 | E4/4 F4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 E4/4 | C4/4 D4/4 E4/4 D4/4 | C4/4 D4/4 E4/4 F4/4 | A4/4 G4/4 F4/4 A4/4 | G4/4 F4/4 E4/4 D4/4 | C4/4 B3/4 A3/4 B3/4 | C4/4 B3/4 C4/4 B3/4 | A3/1",
    lower: "F3 E3 F3 E3 F3 D3 E3 F3 E3 F3",
  },
  "punctus-f1-3v-upper-s4-lower": {
    middle: "C4 E4 F4 G4 F4 D4 E4 F4 E4 C4",
    lower:
      "F3/2 A3/2 | G3/2 E3/2 | ~/2 D3/2 | C3/2 E3/2 | ~/2 D3/2 | ~/2 B2/2 | ~/2 A2/2 | A3/2 F3/2 | G3/2 E3/2 | F3/1",
  },
  "punctus-f1-3v-upper-s4-middle": {
    middle:
      "r/2 C4/2 | ~/2 B3/2 | A3/2 D4/2 | E4/2 C4/2 | ~/2 D4/2 | ~/2 F4/2 | ~/2 E4/2 | ~/2 F4/2 | ~/2 E4/2 | C4/1",
    lower: "F3 E3 F3 E3 F3 D3 E3 A3 E3 F3",
  },
  "punctus-f1-3v-upper-s5-lower": {
    middle: "A3 B3 A3 E4 C4 F4 E4 C4 C4 C4",
    lower:
      "F3/2 D3/2 | ~/4 C3/4 D3/4 E3/4 | F3/2 G3/4 A3/8 Bb3/8 | A3/4 G3/4 A3/4 G3/4 | A3/2. G3/4 | F3/2 D3/4 C3/4 | A2/4 B2/8 C3/8 B2/4 A2/4 | C3/2 F3/2 | ~/2 E3/2 | F3/1",
  },
  "punctus-f1-3v-upper-s5-middle": {
    middle:
      "r/2 C4/2 | ~/2 D4/4 E4/4 | D4/2. F4/4 | G4/2 E4/2 | ~/4 D4/4 F4/2 | ~/4 A4/8 G4/8 F4/2 | ~/2 E4/2 | ~/4 F4/8 G4/8 F4/2 | ~/2 E4/2 | C4/1",
    lower: "F3 E3 F3 E3 F3 D3 E3 A3 E3 F3",
  },
  "punctus-g1-3v-lower-s2-middle": {
    upper: "Bb4 C5 A4 G4 E4 F4 E4 G4 F#4 G4",
    middle:
      "r/2 G4/2 | E4/2 D4/2 | C4/2 E4/2 | D4/2 C4/2 | B3/2 C4/2 | D4/2 F4/2 | G4/2 E4/2 | D4/2 B3/2 | C4/2 A3/2 | B3/1",
  },
  "punctus-g1-3v-lower-s2-upper": {
    upper:
      "r/2 B4/2 | A4/2 C5/2 | A4/2 G4/2 | B4/2 G4/2 | E4/2 G4/2 | F4/2 G4/2 | A4/2 G4/2 | B4/2 G4/2 | ~/2 F#4/2 | G4/1",
    middle: "G4 F4 E4 D4 C4 B3 C4 D4 A3 B3",
  },
  "punctus-g1-3v-lower-s3-middle": {
    upper: "Bb4 C5 A4 G4 C5 B4 A4 B4 C5 D5",
    middle:
      "r/4 G4/4 A4/4 Bb4/4 | A4/4 G4/4 F4/4 G4/4 | A4/4 G4/4 A4/4 C5/4 | D5/4 C5/4 B4/4 A4/4 | G4/4 F4/4 E4/4 G4/4 | F4/4 E4/4 F4/4 E4/4 | C4/4 D4/4 E4/4 F4/4 | G4/4 F4/4 G4/4 F4/4 | E4/4 F#4/4 E4/4 F#4/4 | G4/1",
  },
  "punctus-g1-3v-lower-s3-upper": {
    upper:
      "r/4 D5/4 C5/4 Bb4/4 | C5/4 Bb4/4 C5/4 Bb4/4 | A4/4 Bb4/4 C5/4 A4/4 | G4/4 F4/4 G4/4 F4/4 | E4/4 F4/4 G4/4 A4/4 | B4/4 C5/4 D5/4 C5/4 | A4/4 Bb4/4 C5/4 A4/4 | G4/4 A4/4 B4/4 D5/4 | E5/4 D5/4 E5/4 F#5/4 | G5/1",
    middle: "D4 C4 E4 D4 C4 D4 E4 D4 C4 D4",
  },
  "punctus-g1-3v-lower-s4-middle": {
    upper: "Bb4 C5 A4 G4 E4 F4 E4 G4 F#4 G4",
    middle:
      "r/2 Bb3/2 | ~/2 A3/2 | ~/2 C4/2 | D4/2 G3/2 | ~/2 B3/2 | ~/2 A3/2 | ~/2 E4/2 | ~/2 D4/2 | ~/2 C4/2 | B3/1",
  },
  "punctus-g1-3v-lower-s4-upper": {
    upper:
      "r/2 D5/2 | ~/2 C5/2 | ~/2 A4/2 | ~/2 G4/2 | ~/2 C5/2 | D5/2 B4/2 | ~/2 A4/2 | ~/2 G4/2 | ~/2 F#4/2 | G4/1",
    middle: "G4 F4 E4 D4 C4 B3 C4 D4 A3 B3",
  },
  "punctus-g1-3v-lower-s5-middle": {
    upper: "B4 C5 A4 G4 E4 F4 G4 B4 F#4 G4",
    middle:
      "r/2 G4/2 | ~/4 E4/4 F4/2 | ~/2 E4/4 F4/4 | G4/4 F4/8 E4/8 D4/4 C4/4 | B3/2 A3/4 G3/8 A3/8 | B3/2 A3/4 B3/4 | E4/4 D4/4 C4/4 E4/4 | G4/2 D4/2 | ~/2 C4/2 | B3/1",
  },
  "punctus-g1-3v-lower-s5-upper": {
    upper:
      "r/2 B4/2 | ~/4 A4/4 B4/4 C5/4 | A4/2 B4/4 C5/4 | D5/2 B4/2 | ~/2 A4/4 G4/4 | B4/4 A4/8 B4/8 C5/4 D5/4 | E5/4 D5/4 C5/4 A4/4 | G4/2 G5/2 | ~/2 F#5/2 | G5/1",
    middle: "G4 F4 E4 D4 C4 B3 C4 D4 A3 B3",
  },
  "punctus-g1-3v-middle-s2-lower": {
    upper: "G4 F4 E4 D4 G4 A4 F4 E4 F#4 G4",
    lower:
      "r/2 G2/2 | D3/2 A2/2 | E3/2 C3/2 | D3/2 B2/2 | G2/2 C3/2 | F2/2 G2/2 | A2/2 A3/2 | G3/2 E3/2 | ~/2 D3/2 | G3/1",
  },
  "punctus-g1-3v-middle-s2-upper": {
    upper:
      "r/2 D4/2 | F4/2 G4/2 | A4/2 G4/2 | B4/2 D5/2 | A4/2 G4/2 | F4/2 G4/2 | A4/2 F4/2 | E4/2 G4/2 | A4/2 F#4/2 | G4/1",
    lower: "G2 D3 C3 D3 C3 D3 F3 G3 D3 G2",
  },
  "punctus-g1-3v-middle-s3-lower": {
    upper: "G4 F4 E4 D4 G4 A4 F4 E4 F#4 G4",
    lower:
      "r/4 G2/4 A2/4 Bb2/4 | A2/4 Bb2/4 C3/4 D3/4 | E3/4 D3/4 E3/4 D3/4 | B2/4 C3/4 D3/4 G3/4 | E3/4 D3/4 C3/4 E3/4 | F3/4 E3/4 D3/4 C3/4 | A2/4 Bb2/4 C3/4 D3/4 | E3/4 D3/4 E3/4 G3/4 | A3/4 G3/4 A3/4 F#3/4 | B3/1",
  },
  "punctus-g1-3v-middle-s3-upper": {
    upper:
      "r/4 G4/4 F4/4 E4/4 | D4/4 E4/4 F4/4 G4/4 | A4/4 B4/4 C5/4 A4/4 | F5/4 E5/4 D5/4 B4/4 | C5/4 B4/4 C5/4 B4/4 | D5/4 C5/4 D5/4 C5/4 | A4/4 B4/4 C5/4 D5/4 | E5/4 F5/4 G5/4 E5/4 | F5/4 E5/4 F#5/4 F#4/4 | G4/1",
    lower: "G2 D3 C3 D3 E3 F3 C3 G3 D3 G2",
  },
  "punctus-g1-3v-middle-s4-lower": {
    upper: "G4 F4 E4 F4 G4 F4 G4 E4 F#4 G4",
    lower:
      "r/2 G3/2 | D3/2 A3/2 | ~/2 E3/2 | ~/2 D3/2 | ~/2 C3/2 | D3/2 F3/2 | ~/2 E3/2 | ~/2 G3/2 | A3/2 F#3/2 | B3/1",
  },
  "punctus-g1-3v-middle-s4-upper": {
    upper:
      "r/2 Bb4/2 | ~/2 A4/2 | ~/2 G4/2 | ~/2 F4/2 | G4/2 A4/2 | ~/2 Bb4/2 | ~/2 A4/2 | ~/2 G4/2 | A4/2 F#4/2 | G4/1",
    lower: "G2 D3 C3 D3 C3 D3 F3 G3 D3 G2",
  },
  "punctus-g1-3v-middle-s5-upper": {
    upper:
      "r/2 B4/2 | ~/4 A4/4 D5/4 F5/4 | E5/2 F5/4 G5/4 | D5/2 F5/2 | ~/2 E5/4 D5/4 | B4/4 C5/8 D5/8 C5/4 B4/4 | A4/4 C5/4 B4/4 A4/4 | B4/2 G4/2 | ~/2 F#4/2 | G4/1",
    lower: "G2 D3 C3 D3 C3 D3 F3 G3 D3 G2",
  },
  "punctus-g1-3v-upper-s2-lower": {
    middle: "Bb3 A3 E4 D4 G4 F4 E4 D4 D4 B3",
    lower:
      "G3/2 Bb3/2 | C4/2 Bb3/2 | A3/2 E3/2 | G3/2 F3/2 | E3/2 C3/2 | D3/2 F3/2 | A3/2 E3/2 | G3/2 D3/2 | ~/2 F#3/2 | G3/1",
  },
  "punctus-g1-3v-upper-s2-middle": {
    middle:
      "r/2 Bb4/2 | A4/2 F4/2 | G4/2 E4/2 | D4/2 E4/2 | C4/2 E4/2 | F4/2 G4/2 | A4/2 G4/2 | B4/2 C5/2 | D5/2 C5/2 | B4/1",
    lower: "G2 F2 E2 G2 C3 Bb2 C3 G2 F#2 G2",
  },
  "punctus-g1-3v-upper-s3-lower": {
    middle: "Bb3 A3 E4 D4 G4 F4 E4 D4 D4 B3",
    lower:
      "G3/4 F3/4 G3/4 F3/4 | D3/4 E3/4 F3/4 G3/4 | A3/4 G3/4 A3/4 E3/4 | B3/4 A3/4 B3/4 A3/4 | G3/4 A3/4 B3/4 C4/4 | F3/4 G3/4 A3/4 Bb3/4 | C4/4 Bb3/4 A3/4 A2/4 | D3/4 C3/4 D3/4 E3/4 | F3/4 D3/4 E3/4 F#3/4 | G3/1",
  },
  "punctus-g1-3v-upper-s3-middle": {
    middle:
      "r/4 G4/4 A4/4 B4/4 | A4/4 G4/4 A4/4 G4/4 | E4/4 F4/4 G4/4 A4/4 | B4/4 A4/4 G4/4 F4/4 | E4/4 F4/4 G4/4 F4/4 | G4/4 A4/4 Bb4/4 A4/4 | G4/4 F4/4 G4/4 A4/4 | G4/4 A4/4 B4/4 C5/4 | D5/4 C5/4 D5/4 C5/4 | B4/1",
    lower: "G2 F2 E2 G2 C3 Bb2 C3 G2 F#2 G2",
  },
  "punctus-g1-3v-upper-s4-lower": {
    middle: "D4 F4 G4 F4 G4 F4 G4 D4 D4 B3",
    lower:
      "G3/2 Bb3/2 | A3/2 F3/2 | ~/2 E3/2 | ~/2 D3/2 | G3/2 C3/2 | D3/2 F3/2 | ~/2 E3/2 | D3/2 G3/2 | ~/2 F#3/2 | G3/1",
  },
  "punctus-g1-3v-upper-s4-middle": {
    middle:
      "r/2 Bb3/2 | A3/2 C4/2 | ~/2 E4/2 | ~/2 D4/2 | ~/2 C4/2 | D4/2 F4/2 | ~/2 E4/2 | ~/2 D4/2 | ~/2 A3/2 | B3/1",
    lower: "G2 F2 E2 G2 C3 Bb2 C3 G2 F#2 G2",
  },
  "punctus-g1-3v-upper-s5-lower": {
    middle: "Bb3 A3 E4 D4 G4 F4 E4 D4 D4 B3",
    lower:
      "G2/2 G3/2 | ~/2 F3/4 E3/4 | C3/2 D3/4 E3/8 F3/8 | G3/2. F3/4 | E3/4 D3/8 E3/8 D3/4 C3/4 | D3/2. C3/4 | A2/4 B2/8 C3/8 B2/4 A2/4 | B2/2 D3/2 | ~/4 E3/4 F#3/2 | G3/1",
  },
  "punctus-g1-3v-upper-s5-middle": {
    middle:
      "r/2 D4/2 | ~/2 C4/2 | ~/4 Bb3/8 A3/8 G3/2 | ~/2 D4/4 C4/4 | B3/2 A3/4 G3/4 | A3/4 B3/8 A3/8 B3/4 A3/4 | C4/2. E4/4 | D4/2 G4/2 | ~/4 F#4/8 E4/8 F#4/2 | D4/1",
    lower: "G2 F2 E2 B2 G2 D3 A2 B2 F#2 G2",
  },
};
