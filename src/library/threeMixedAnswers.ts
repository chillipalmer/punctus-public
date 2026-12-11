/**
 * One clean answer for each mixed-values exercise Punctus offers (rulebook-three-voice-mixed.md
 * §8): both moving voices, free of errors and warnings under fux-literal and strict. Written by
 * the solver (three/solveMixed.ts, generator kept in the project folder) and checked under both
 * profiles (threeMixed.test.ts).
 */
import type { Voice3 } from "../counterpoint/three/params";

export const THREE_MIXED_ANSWERS: Readonly<Record<string, Partial<Record<Voice3, string>>>> = {
  "albrechtsberger-c-3v-lower-mixed-qmiddle": {
    middle:
      "r/4 E4/4 F4/4 G4/4 | A4/4 G4/4 F4/4 E4/4 | D4/4 E4/4 F4/4 E4/4 | D4/4 C4/4 B3/4 A3/4 | G3/4 C4/4 B3/4 A3/4 | C4/4 D4/4 E4/4 D4/4 | C4/4 D4/4 E4/4 F4/4 | E4/4 D4/4 C4/4 Bb3/4 | F4/4 E4/4 D4/4 C4/4 | D4/4 B3/4 C4/4 D4/4 | C4/4 D4/4 E4/4 C4/4 | B3/4 A3/4 G3/4 G4/4 | F4/4 G4/4 A4/4 Bb4/4 | C5/1",
    upper:
      "r/2 C5/2 | F4/2 A4/2 | Bb4/2 A4/2 | G4/2 D5/2 | C5/2 D5/2 | E5/2 G5/2 | F5/2 A5/2 | G5/2 E5/2 | C5/2 F5/2 | G5/2 F5/2 | E5/2 C5/2 | G5/2 E5/2 | F5/2 D5/2 | E5/1",
  },
  "albrechtsberger-c-3v-lower-mixed-qupper": {
    middle:
      "r/2 C4/2 | E4/2 F4/2 | D4/2 F4/2 | D4/2 G4/2 | A4/2 G4/2 | E4/2 D4/2 | C4/2 D4/2 | E4/2 D4/2 | F4/2 E4/2 | D4/2 B3/2 | A3/2 B3/2 | C4/2 B3/2 | D4/2 B3/2 | C4/1",
    upper:
      "r/4 G4/4 F4/4 E4/4 | A4/4 G4/4 F4/4 A4/4 | B4/4 D5/4 C5/4 B4/4 | D5/4 B4/4 C5/4 D5/4 | C5/4 D5/4 E5/4 D5/4 | C5/4 E5/4 F5/4 G5/4 | A5/4 F5/4 G5/4 A5/4 | G5/4 E5/4 F5/4 G5/4 | C5/4 D5/4 E5/4 C5/4 | B4/4 A4/4 G4/4 D5/4 | C5/4 E5/4 F5/4 G5/4 | C5/4 D5/4 E5/4 D5/4 | B4/4 C5/4 D5/4 B4/4 | E5/1",
  },
  "albrechtsberger-c-3v-middle-mixed-qlower": {
    lower:
      "r/4 C3/4 E3/4 F3/4 | C3/4 B2/4 A2/4 D3/4 | B2/4 C3/4 D3/4 F3/4 | G3/4 E3/4 G3/4 F3/4 | E3/4 A3/4 G3/4 F3/4 | E3/4 G3/4 A3/4 C4/4 | F3/4 G3/4 A3/4 A2/4 | E3/4 D3/4 C3/4 E3/4 | F3/4 D3/4 E3/4 F3/4 | G3/4 E3/4 F3/4 G3/4 | C4/4 B3/4 A3/4 F3/4 | E3/4 D3/4 C3/4 G3/4 | F3/4 D3/4 C3/4 B2/4 | C3/1",
    upper:
      "r/2 C5/2 | E5/2 F5/2 | G5/2 F5/2 | E5/2 D5/2 | C5/2 D5/2 | E5/2 C5/2 | D5/2 C5/2 | B4/2 C5/2 | D5/2 C5/2 | B4/2 D5/2 | E5/2 F5/2 | G5/2 E5/2 | F5/2 G5/2 | E5/1",
  },
  "albrechtsberger-c-3v-middle-mixed-qupper": {
    lower:
      "r/2 C3/2 | F3/2 A3/2 | G3/2 B3/2 | G3/2 E3/2 | A3/2 B3/2 | C4/2 C3/2 | F3/2 D3/2 | E3/2 C3/2 | F3/2 D3/2 | G3/2 E3/2 | A3/2 F3/2 | E3/2 F3/2 | G3/2 Bb3/2 | C4/1",
    upper:
      "C5/4 B4/4 A4/4 C5/4 | D5/4 E5/4 F5/4 E5/4 | B4/4 C5/4 D5/4 G5/4 | E5/4 D5/4 E5/4 G5/4 | F5/4 E5/4 G5/4 G4/4 | A4/4 B4/4 C5/4 E5/4 | D5/4 C5/4 B4/4 A4/4 | C5/4 B4/4 A4/4 G4/4 | D5/4 C5/4 B4/4 A4/4 | E5/4 D5/4 C5/4 B4/4 | A4/4 E5/4 D5/4 C5/4 | G5/4 E5/4 D5/4 C5/4 | Bb4/4 A4/4 G4/4 Bb4/4 | G4/1",
  },
  "albrechtsberger-c-3v-upper-mixed-qmiddle": {
    lower:
      "C3/2 A2/2 | D3/2 E3/2 | F3/2 D3/2 | G3/2 F3/2 | E3/2 F3/2 | G3/2 E3/2 | A3/2 C4/2 | Bb3/2 G3/2 | F3/2 A3/2 | G3/2 F3/2 | E3/2 C3/2 | G3/2 E3/2 | B3/2 B2/2 | C3/1",
    middle:
      "r/4 G4/4 F4/4 E4/4 | F4/4 D4/4 C4/4 E4/4 | D4/4 C4/4 B3/4 A3/4 | G3/4 B3/4 C4/4 D4/4 | C4/4 B3/4 A3/4 C4/4 | B3/4 A3/4 G3/4 C4/4 | A3/4 G3/4 F3/4 A3/4 | Bb3/4 C4/4 D4/4 Bb3/4 | C4/4 D4/4 F4/4 E4/4 | B3/4 C4/4 D4/4 F4/4 | G4/4 F4/4 E4/4 G4/4 | E4/4 D4/4 C4/4 B3/4 | D4/4 C4/4 B3/4 G3/4 | G4/1",
  },
  "cf1-3v-lower-mixed-qmiddle": {
    middle:
      "r/4 D4/4 E4/4 F4/4 | C4/4 D4/4 E4/4 F4/4 | G4/4 F4/4 E4/4 D4/4 | E4/4 F4/4 G4/4 F4/4 | D4/4 E4/4 F4/4 A4/4 | E4/4 F4/4 G4/4 A4/4 | B4/4 G4/4 F4/4 E4/4 | D4/4 F4/4 G4/4 A4/4 | G4/4 F4/4 E4/4 C#4/4 | A4/1",
    upper:
      "r/2 A4/2 | F4/2 C5/2 | G4/2 A4/2 | Bb4/2 C5/2 | D5/2 C5/2 | A4/2 C5/2 | B4/2 C5/2 | D5/2 C5/2 | E5/2 C#5/2 | D5/1",
  },
  "cf1-3v-lower-mixed-qupper": {
    middle:
      "r/2 F4/2 | C4/2 D4/2 | E4/2 C4/2 | D4/2 E4/2 | F4/2 D4/2 | C4/2 D4/2 | E4/2 D4/2 | F4/2 A4/2 | ~/2 G4/2 | A4/1",
    upper:
      "r/4 D5/4 C5/4 B4/4 | A4/4 G4/4 F4/4 A4/4 | G4/4 B4/4 A4/4 G4/4 | B4/4 A4/4 G4/4 B4/4 | A4/4 C5/4 B4/4 A4/4 | C5/4 B4/4 A4/4 G4/4 | E4/4 F4/4 G4/4 B4/4 | A4/4 B4/4 C5/4 D5/4 | E5/4 C5/4 B4/4 C#5/4 | D5/1",
  },
  "cf1-3v-middle-mixed-qupper": {
    lower:
      "r/2 D3/2 | Bb2/2 D3/2 | C3/2 A2/2 | G2/2 Bb2/2 | A2/2 G2/2 | F2/2 F3/2 | E3/2 C3/2 | F3/2 D3/2 | A2/2 C#3/2 | D3/1",
    upper:
      "r/4 A4/4 Bb4/4 A4/4 | D5/4 C5/4 Bb4/4 A4/4 | C5/4 D5/4 E5/4 C5/4 | Bb4/4 A4/4 G4/4 Bb4/4 | C5/4 A4/4 D5/4 E5/4 | F5/4 D5/4 C5/4 D5/4 | C5/4 B4/4 A4/4 G4/4 | D5/4 C5/4 B4/4 A4/4 | C#5/4 D5/4 E5/4 C#5/4 | A5/1",
  },
  "cf1-3v-upper-mixed-qlower": {
    lower:
      "D3/4 C3/4 Bb2/4 D3/4 | Bb2/4 C3/4 D3/4 Bb2/4 | C3/4 A2/4 Bb2/4 C3/4 | G2/4 A2/4 Bb2/4 C3/4 | F3/4 G3/4 A3/4 Bb3/4 | C4/4 Bb3/4 A3/4 F3/4 | E3/4 C3/4 Bb2/4 G2/4 | D3/4 C3/4 Bb2/4 D3/4 | C#3/4 E3/4 D3/4 C#3/4 | D3/1",
    middle:
      "r/2 F4/2 | D4/2 Bb4/2 | A4/2 G4/2 | Bb4/2 G4/2 | A4/2 F4/2 | E4/2 F4/2 | G4/2 Bb4/2 | A4/2 D4/2 | E4/2 A4/2 | D4/1",
  },
  "cf1-3v-upper-mixed-qmiddle": {
    lower:
      "D3/2 C3/2 | Bb2/2 F2/2 | C3/2 A2/2 | Bb2/2 G2/2 | A2/2 Bb2/2 | C3/2 A2/2 | Bb2/2 C3/2 | D3/2 A2/2 | ~/2 C#3/2 | D3/1",
    middle:
      "r/4 F4/4 G4/4 A4/4 | F4/4 E4/4 D4/4 F4/4 | C4/4 D4/4 E4/4 C4/4 | D4/4 G4/4 E4/4 D4/4 | C4/4 F4/4 D4/4 F4/4 | E4/4 D4/4 C4/4 F4/4 | G4/4 F4/4 E4/4 C4/4 | B3/4 D4/4 E4/4 F4/4 | C4/4 D4/4 E4/4 C#4/4 | A4/1",
  },
  "cherubini-c-3v-lower-mixed-qmiddle": {
    middle:
      "r/4 E4/4 F4/4 G4/4 | F4/4 D4/4 E4/4 F4/4 | C4/4 D4/4 E4/4 F4/4 | G4/4 F4/4 E4/4 D4/4 | E4/4 F4/4 G4/4 E4/4 | D4/4 F4/4 G4/4 A4/4 | G4/4 F4/4 E4/4 C4/4 | B3/4 A3/4 G3/4 F3/4 | G3/1",
    upper:
      "r/2 C5/2 | Bb4/2 A4/2 | F4/2 A4/2 | G4/2 A4/2 | Bb4/2 C5/2 | D5/2 C5/2 | E5/2 C5/2 | D5/2 Bb4/2 | C5/1",
  },
  "cherubini-c-3v-lower-mixed-qupper": {
    middle:
      "r/2 C4/2 | Bb3/2 C4/2 | D4/2 C4/2 | E4/2 C4/2 | D4/2 E4/2 | F4/2 A4/2 | G4/2 A4/2 | Bb4/2 D5/2 | G4/1",
    upper:
      "r/4 G4/4 F4/4 E4/4 | D4/4 E4/4 F4/4 A4/4 | F4/4 G4/4 A4/4 F4/4 | G4/4 E4/4 F4/4 G4/4 | Bb4/4 A4/4 G4/4 E4/4 | D4/4 F4/4 E4/4 D4/4 | E4/4 G4/4 F4/4 E4/4 | F4/4 G4/4 A4/4 B4/4 | C5/1",
  },
  "cherubini-c-3v-middle-mixed-qlower": {
    lower:
      "C3/4 D3/4 E3/4 C3/4 | B2/4 G3/4 D3/4 C3/4 | D3/4 E3/4 F3/4 F2/4 | C3/4 B2/4 A2/4 C3/4 | B2/4 G3/4 F3/4 E3/4 | D3/4 E3/4 F3/4 D3/4 | C3/4 D3/4 E3/4 C3/4 | B2/4 D3/4 C3/4 B2/4 | C3/1",
    upper:
      "r/2 C5/2 | G4/2 A4/2 | B4/2 A4/2 | G4/2 A4/2 | B4/2 C5/2 | B4/2 A4/2 | E5/2 C5/2 | D5/2 G5/2 | E5/1",
  },
  "cherubini-c-3v-middle-mixed-qupper": {
    lower:
      "r/2 C3/2 | G2/2 Bb2/2 | D3/2 A2/2 | G2/2 G3/2 | E3/2 C3/2 | F3/2 G3/2 | A3/2 G3/2 | F3/2 Bb3/2 | C4/1",
    upper:
      "r/4 G4/4 A4/4 G4/4 | B4/4 A4/4 G4/4 D5/4 | A4/4 G4/4 F4/4 A4/4 | Bb4/4 A4/4 G4/4 E4/4 | C5/4 B4/4 A4/4 G4/4 | D5/4 C5/4 B4/4 D5/4 | C5/4 D5/4 E5/4 G5/4 | A5/4 F5/4 G5/4 F5/4 | E5/1",
  },
  "cherubini-c-3v-upper-mixed-qlower": {
    lower:
      "r/4 C3/4 F3/4 E3/4 | D3/4 C3/4 Bb2/4 C3/4 | D3/4 E3/4 F3/4 D3/4 | G3/4 G2/4 C3/4 D3/4 | E3/4 D3/4 C3/4 E3/4 | F3/4 G3/4 A3/4 D3/4 | E3/4 F3/4 G3/4 A3/4 | Bb3/4 G3/4 A3/4 Bb3/4 | C4/1",
    middle:
      "r/2 C4/2 | F4/2 G4/2 | F4/2 A4/2 | Bb4/2 A4/2 | G4/2 E4/2 | D4/2 F4/2 | C4/2 E4/2 | G4/2 F4/2 | E4/1",
  },
  "cherubini-c-3v-upper-mixed-qmiddle": {
    lower:
      "C3/2 E3/2 | D3/2 F3/2 | D3/2 F3/2 | G3/2 F3/2 | E3/2 C3/2 | F3/2 G3/2 | A3/2 C4/2 | ~/2 B3/2 | C4/1",
    middle:
      "E4/4 F4/4 G4/4 E4/4 | F4/4 G4/4 A4/4 F4/4 | A4/4 G4/4 F4/4 A4/4 | G4/4 E4/4 D4/4 C4/4 | E4/4 F4/4 G4/4 E4/4 | D4/4 F4/4 E4/4 D4/4 | C4/4 D4/4 E4/4 G4/4 | A4/4 G4/4 B4/4 G4/4 | C5/1",
  },
  "fux-a-3v-lower-mixed-qmiddle": {
    middle:
      "r/4 E4/4 D4/4 C4/4 | E4/4 D4/4 C4/4 E4/4 | D4/4 B3/4 C4/4 D4/4 | F4/4 D4/4 E4/4 F4/4 | E4/4 G4/4 F4/4 E4/4 | G4/4 F4/4 E4/4 D4/4 | C4/4 D4/4 F4/4 E4/4 | C4/4 D4/4 E4/4 D4/4 | B3/4 C4/4 D4/4 F4/4 | E4/4 D4/4 C4/4 E4/4 | D4/4 C4/4 B3/4 G#3/4 | E4/1",
    upper:
      "r/2 A4/2 | G4/2 A4/2 | B4/2 G4/2 | B4/2 A4/2 | C5/2 A4/2 | G4/2 B4/2 | A4/2 B4/2 | C5/2 B4/2 | D5/2 B4/2 | C5/2 A4/2 | B4/2 G#4/2 | A4/1",
  },
  "fux-a-3v-lower-mixed-qupper": {
    middle:
      "r/2 C4/2 | E4/2 F4/2 | G4/2 D4/2 | F4/2 G4/2 | A4/2 E4/2 | G4/2 E4/2 | C4/2 D4/2 | G4/2 E4/2 | F4/2 G4/2 | A4/2 E4/2 | D4/2 D5/2 | A4/1",
    upper:
      "r/4 E4/4 F4/4 G4/4 | A4/4 C5/4 B4/4 A4/4 | B4/4 C5/4 D5/4 B4/4 | A4/4 F4/4 E4/4 D4/4 | E4/4 F4/4 G4/4 C4/4 | C5/4 B4/4 A4/4 G4/4 | A4/4 C5/4 B4/4 A4/4 | C5/4 B4/4 A4/4 G4/4 | A4/4 B4/4 C5/4 D5/4 | A4/4 B4/4 C5/4 A4/4 | G4/4 B4/4 A4/4 G#4/4 | A4/1",
  },
  "fux-a-3v-middle-mixed-qupper": {
    lower:
      "r/2 C4/2 | F3/2 A3/2 | G3/2 E3/2 | D3/2 G3/2 | A3/2 F3/2 | G3/2 E3/2 | A3/2 F3/2 | G3/2 E3/2 | F3/2 G3/2 | C4/2 A3/2 | E3/2 G#3/2 | A3/1",
    upper:
      "r/4 A4/4 G4/4 F4/4 | A4/4 G4/4 F4/4 E4/4 | G4/4 A4/4 B4/4 E4/4 | F4/4 A4/4 G4/4 B4/4 | C5/4 E5/4 D5/4 C5/4 | B4/4 A4/4 G4/4 B4/4 | A4/4 B4/4 C5/4 D5/4 | E5/4 D5/4 C5/4 B4/4 | D5/4 C5/4 B4/4 G4/4 | A4/4 B4/4 C5/4 A4/4 | G4/4 A4/4 B4/4 G#4/4 | E5/1",
  },
  "fux-a-3v-upper-mixed-qlower": {
    lower:
      "A3/4 G3/4 F3/4 E3/4 | C3/4 D3/4 E3/4 C3/4 | D3/4 C3/4 B2/4 G2/4 | F2/4 F3/4 D3/4 F3/4 | E3/4 D3/4 C3/4 E3/4 | C3/4 B2/4 A2/4 A3/4 | D3/4 E3/4 F3/4 D3/4 | G3/4 C3/4 D3/4 E3/4 | F3/4 E3/4 D3/4 B2/4 | A2/4 B2/4 C3/4 A2/4 | G2/4 B2/4 A2/4 G#2/4 | A2/1",
    middle:
      "r/2 C4/2 | E4/2 G4/2 | F4/2 G4/2 | A4/2 F4/2 | G4/2 E4/2 | G4/2 A4/2 | B4/2 A4/2 | G4/2 B4/2 | A4/2 B4/2 | C5/2 A4/2 | B4/2 E4/2 | A4/1",
  },
  "fux-a-3v-upper-mixed-qmiddle": {
    lower:
      "A2/2 C3/2 | A2/2 C3/2 | D3/2 E3/2 | F3/2 D3/2 | A2/2 C3/2 | G2/2 E2/2 | A2/2 Bb2/2 | G2/2 A2/2 | Bb2/2 F2/2 | A2/2 E2/2 | ~/2 G#2/2 | A2/1",
    middle:
      "r/4 C5/4 A4/4 G4/4 | F4/4 G4/4 A4/4 G4/4 | B4/4 A4/4 G4/4 E4/4 | D4/4 C4/4 B3/4 D4/4 | E4/4 F4/4 E4/4 G4/4 | E4/4 F4/4 G4/4 B4/4 | C5/4 A4/4 G4/4 F4/4 | G4/4 F4/4 E4/4 F4/4 | G4/4 F4/4 D4/4 F4/4 | E4/4 F4/4 G4/4 E4/4 | G#4/4 A4/4 B4/4 G#4/4 | E5/1",
  },
  "fux-c-3v-lower-mixed-qmiddle": {
    middle:
      "r/4 G4/4 F4/4 E4/4 | G4/4 F4/4 E4/4 G4/4 | A4/4 F4/4 G4/4 A4/4 | E4/4 G4/4 F4/4 E4/4 | G4/4 A4/4 B4/4 G4/4 | A4/4 G4/4 F4/4 E4/4 | G4/4 A4/4 B4/4 A4/4 | G4/4 E4/4 F4/4 G4/4 | F4/4 E4/4 D4/4 F4/4 | G4/4 E4/4 F4/4 G4/4 | F4/4 D4/4 E4/4 F4/4 | C5/1",
    upper:
      "r/2 C5/2 | B4/2 C5/2 | D5/2 C5/2 | G4/2 B4/2 | C5/2 B4/2 | A4/2 C5/2 | E5/2 D5/2 | C5/2 B4/2 | A4/2 B4/2 | C5/2 B4/2 | D5/2 B4/2 | C5/1",
  },
  "fux-c-3v-lower-mixed-qupper": {
    middle:
      "r/2 C4/2 | G4/2 E4/2 | D4/2 F4/2 | E4/2 F4/2 | G4/2 F4/2 | E4/2 F4/2 | E4/2 D4/2 | E4/2 G4/2 | F4/2 D4/2 | C4/2 E4/2 | F4/2 D4/2 | E4/1",
    upper:
      "r/4 G4/4 A4/4 C5/4 | B4/4 G4/4 A4/4 B4/4 | D5/4 C5/4 B4/4 A4/4 | G4/4 A4/4 B4/4 A4/4 | G4/4 A4/4 B4/4 C5/4 | A4/4 G4/4 F4/4 A4/4 | B4/4 C5/4 D5/4 B4/4 | C5/4 D5/4 E5/4 B4/4 | A4/4 C5/4 B4/4 A4/4 | C5/4 B4/4 A4/4 G4/4 | F4/4 G4/4 A4/4 Bb4/4 | C5/1",
  },
  "fux-c-3v-middle-mixed-qupper": {
    lower:
      "r/2 C3/2 | G3/2 G2/2 | A2/2 D3/2 | Bb2/2 G2/2 | A2/2 G2/2 | F2/2 A2/2 | Bb2/2 G2/2 | A2/2 C3/2 | Bb2/2 D3/2 | C3/2 E3/2 | F3/2 Bb2/2 | C3/1",
    upper:
      "r/4 G4/4 A4/4 G4/4 | E4/4 F4/4 G4/4 B4/4 | A4/4 C5/4 B4/4 A4/4 | G4/4 F4/4 E4/4 B4/4 | A4/4 C5/4 B4/4 E4/4 | F4/4 D4/4 E4/4 F4/4 | G4/4 A4/4 Bb4/4 D5/4 | C5/4 Bb4/4 A4/4 C5/4 | D5/4 C5/4 Bb4/4 A4/4 | E5/4 D5/4 C5/4 B4/4 | D5/4 E5/4 F5/4 G5/4 | E5/1",
  },
  "fux-c-3v-upper-mixed-qlower": {
    lower:
      "r/4 C3/4 E3/4 F3/4 | C3/4 D3/4 E3/4 C3/4 | D3/4 E3/4 F3/4 D3/4 | E3/4 C3/4 Bb2/4 G2/4 | G3/4 E3/4 D3/4 C3/4 | F3/4 E3/4 D3/4 C3/4 | Bb2/4 A2/4 G2/4 Bb2/4 | C3/4 Bb2/4 A2/4 C3/4 | D3/4 F3/4 Bb2/4 D3/4 | C3/4 E3/4 D3/4 C3/4 | Bb2/4 A2/4 G2/4 Bb2/4 | C3/1",
    middle:
      "r/2 C4/2 | A3/2 G3/2 | F3/2 A3/2 | G3/2 Bb3/2 | G3/2 A3/2 | F3/2 A3/2 | D4/2 Bb3/2 | G3/2 A3/2 | D4/2 Bb3/2 | C4/2 A3/2 | Bb3/2 D4/2 | E4/1",
  },
  "fux-c-3v-upper-mixed-qmiddle": {
    lower:
      "C3/2 A2/2 | G2/2 E2/2 | A2/2 Bb2/2 | G2/2 Bb2/2 | C3/2 Bb2/2 | A2/2 F2/2 | G2/2 Bb2/2 | C3/2 Bb2/2 | A2/2 Bb2/2 | G2/2 C3/2 | ~/2 Bb2/2 | C3/1",
    middle:
      "r/4 G4/4 F4/4 E4/4 | G4/4 A4/4 B4/4 G4/4 | F4/4 E4/4 D4/4 F4/4 | E4/4 F4/4 G4/4 D4/4 | C4/4 E4/4 F4/4 G4/4 | F4/4 E4/4 D4/4 C4/4 | B3/4 E4/4 F4/4 G4/4 | C4/4 E4/4 F4/4 G4/4 | F4/4 E4/4 D4/4 F4/4 | G4/4 F4/4 E4/4 G4/4 | A4/4 G4/4 Bb4/4 G4/4 | C5/1",
  },
  "fux-d-3v-lower-mixed-qmiddle": {
    middle:
      "r/4 D4/4 E4/4 F4/4 | C4/4 D4/4 E4/4 F4/4 | G4/4 F4/4 E4/4 D4/4 | B3/4 C4/4 D4/4 F4/4 | E4/4 G4/4 F4/4 E4/4 | F4/4 D4/4 E4/4 F4/4 | E4/4 F4/4 G4/4 A4/4 | B4/4 G4/4 A4/4 B4/4 | C5/4 A4/4 G4/4 F4/4 | G4/4 F4/4 E4/4 C#4/4 | A4/1",
    upper:
      "r/2 A4/2 | F4/2 C5/2 | G4/2 A4/2 | B4/2 A4/2 | B4/2 C5/2 | D5/2 C5/2 | A4/2 C5/2 | B4/2 D5/2 | A4/2 C5/2 | E5/2 C#5/2 | D5/1",
  },
  "fux-d-3v-lower-mixed-qupper": {
    middle:
      "r/2 F4/2 | C4/2 D4/2 | E4/2 C4/2 | F4/2 E4/2 | D4/2 E4/2 | F4/2 C4/2 | A3/2 C4/2 | D4/2 E4/2 | F4/2 A4/2 | ~/2 G4/2 | A4/1",
    upper:
      "r/4 D5/4 C5/4 B4/4 | A4/4 F4/4 G4/4 A4/4 | G4/4 B4/4 A4/4 G4/4 | A4/4 B4/4 A4/4 B4/4 | G4/4 B4/4 A4/4 G4/4 | A4/4 B4/4 C5/4 A4/4 | C5/4 B4/4 A4/4 C5/4 | B4/4 G4/4 A4/4 B4/4 | A4/4 B4/4 C5/4 D5/4 | E5/4 C5/4 B4/4 C#5/4 | D5/1",
  },
  "fux-d-3v-middle-mixed-qlower": {
    lower:
      "D3/4 Bb2/4 C3/4 D3/4 | Bb2/4 C3/4 D3/4 A2/4 | C3/4 Bb2/4 A2/4 C3/4 | Bb2/4 G2/4 A2/4 Bb2/4 | G2/4 A2/4 Bb2/4 G2/4 | A2/4 Bb2/4 A2/4 F2/4 | F3/4 E3/4 D3/4 F3/4 | G3/4 E3/4 F3/4 G3/4 | A3/4 G3/4 F3/4 D3/4 | C#3/4 E3/4 D3/4 C#3/4 | D3/1",
    upper:
      "r/2 A4/2 | Bb4/2 A4/2 | G4/2 A4/2 | G4/2 F4/2 | E4/2 D4/2 | F4/2 A4/2 | D4/2 F4/2 | E4/2 D4/2 | F4/2 D4/2 | E4/2 A4/2 | D4/1",
  },
  "fux-d-3v-middle-mixed-qupper": {
    lower:
      "r/2 D3/2 | Bb2/2 D3/2 | C3/2 A2/2 | Bb2/2 G2/2 | G3/2 G2/2 | A2/2 F2/2 | F3/2 D3/2 | G3/2 G2/2 | Bb2/2 D3/2 | ~/2 C#3/2 | D3/1",
    upper:
      "r/4 A4/4 B4/4 A4/4 | D5/4 E5/4 F5/4 D5/4 | A5/4 G5/4 F5/4 E5/4 | G5/4 F5/4 E5/4 D5/4 | B4/4 C5/4 D5/4 B4/4 | A4/4 B4/4 C5/4 A4/4 | D5/4 C5/4 B4/4 A4/4 | B4/4 C5/4 D5/4 E5/4 | D5/4 C5/4 Bb4/4 A4/4 | Bb4/4 A4/4 E5/4 C#5/4 | A5/1",
  },
  "fux-d-3v-upper-mixed-qlower": {
    lower:
      "D3/4 C3/4 Bb2/4 D3/4 | Bb2/4 C3/4 D3/4 Bb2/4 | C3/4 A2/4 Bb2/4 C3/4 | D3/4 E3/4 F3/4 G3/4 | C3/4 D3/4 E3/4 C3/4 | D3/4 E3/4 F3/4 D3/4 | C3/4 B2/4 A2/4 C3/4 | B2/4 B3/4 A3/4 G3/4 | D3/4 E3/4 F3/4 D3/4 | C3/4 E3/4 D3/4 C#3/4 | D3/1",
    middle:
      "r/2 F4/2 | D4/2 Bb4/2 | A4/2 G4/2 | F4/2 D4/2 | E4/2 C4/2 | B3/2 A3/2 | C4/2 E4/2 | D4/2 E4/2 | F4/2 D4/2 | E4/2 A4/2 | D4/1",
  },
  "fux-d-3v-upper-mixed-qmiddle": {
    lower:
      "D3/2 C3/2 | Bb2/2 F2/2 | C3/2 A2/2 | D3/2 B2/2 | G2/2 G3/2 | D3/2 F3/2 | C3/2 A2/2 | B2/2 C3/2 | D3/2 A2/2 | ~/2 C#3/2 | D3/1",
    middle:
      "r/4 F4/4 G4/4 A4/4 | F4/4 E4/4 D4/4 C4/4 | E4/4 D4/4 C4/4 E4/4 | F4/4 E4/4 D4/4 B3/4 | E4/4 F4/4 G4/4 E4/4 | D4/4 B3/4 C4/4 D4/4 | C4/4 D4/4 E4/4 F4/4 | G4/4 F4/4 E4/4 C4/4 | B3/4 D4/4 E4/4 F4/4 | C4/4 D4/4 E4/4 C#4/4 | A4/1",
  },
  "fux-e-3v-lower-mixed-qmiddle": {
    middle:
      "r/4 E4/4 F4/4 G4/4 | A4/4 G4/4 F4/4 E4/4 | F4/4 D4/4 E4/4 F4/4 | G4/4 A4/4 B4/4 C5/4 | C4/4 D4/4 E4/4 F4/4 | A4/4 G4/4 F4/4 E4/4 | G4/4 F4/4 E4/4 D4/4 | G4/4 E4/4 F4/4 G4/4 | A4/4 G4/4 F4/4 A4/4 | B4/1",
    upper:
      "r/2 Bb4/2 | C5/2 Bb4/2 | A4/2 Bb4/2 | C5/2 E5/2 | F5/2 A5/2 | A4/2 C5/2 | B4/2 A4/2 | G4/2 B4/2 | A4/2 D5/2 | E5/1",
  },
  "fux-e-3v-lower-mixed-qupper": {
    middle:
      "r/2 B4/2 | A4/2 G4/2 | B4/2 D5/2 | G4/2 A4/2 | F4/2 G4/2 | A4/2 F4/2 | G4/2 E4/2 | C4/2 E4/2 | D4/2 A4/2 | E4/1",
    upper:
      "r/4 G4/4 F4/4 E4/4 | C5/4 A4/4 B4/4 C5/4 | B4/4 A4/4 G4/4 F4/4 | C5/4 B4/4 A4/4 C5/4 | C4/4 D4/4 E4/4 C4/4 | C5/4 A4/4 B4/4 C5/4 | B4/4 D5/4 C5/4 B4/4 | C5/4 B4/4 A4/4 G4/4 | A4/4 B4/4 C5/4 D5/4 | E5/1",
  },
  "fux-e-3v-middle-mixed-qlower": {
    lower:
      "E3/4 C3/4 D3/4 E3/4 | F3/4 G3/4 A3/4 E3/4 | D3/4 G3/4 F3/4 D3/4 | E3/4 A2/4 C3/4 B2/4 | C3/4 F3/4 E3/4 D3/4 | C3/4 F3/4 G3/4 A3/4 | E3/4 F3/4 G3/4 E3/4 | A3/4 G3/4 F3/4 E3/4 | A3/4 F3/4 E3/4 D3/4 | E3/1",
    upper:
      "r/2 B4/2 | A4/2 C5/2 | B4/2 A4/2 | C5/2 G4/2 | A4/2 B4/2 | C5/2 E5/2 | C5/2 B4/2 | A4/2 C5/2 | A4/2 B4/2 | E4/1",
  },
  "fux-e-3v-middle-mixed-qupper": {
    lower:
      "r/2 E3/2 | F3/2 E3/2 | D3/2 B2/2 | A2/2 C3/2 | D3/2 F3/2 | A3/2 F3/2 | G3/2 E3/2 | C3/2 E3/2 | ~/2 D3/2 | E3/1",
    upper:
      "r/4 B4/4 C5/4 B4/4 | A4/4 B4/4 C5/4 E5/4 | B4/4 A4/4 G4/4 B4/4 | C5/4 B4/4 A4/4 G4/4 | F4/4 E4/4 D4/4 C4/4 | C5/4 B4/4 A4/4 C5/4 | B4/4 A4/4 G4/4 E4/4 | A4/4 B4/4 C5/4 E5/4 | B4/4 C5/4 B4/4 A4/4 | E4/1",
  },
  "fux-e-3v-upper-mixed-qlower": {
    lower:
      "E3/4 C3/4 D3/4 E3/4 | F3/4 G3/4 A3/4 E3/4 | D3/4 E3/4 F3/4 D3/4 | E3/4 D3/4 C3/4 A2/4 | A3/4 G3/4 F3/4 D3/4 | C3/4 B2/4 A2/4 F3/4 | E3/4 D3/4 C3/4 C4/4 | G3/4 F3/4 E3/4 A3/4 | A2/4 Bb2/4 C3/4 D3/4 | E3/1",
    middle:
      "r/2 B4/2 | A4/2 C5/2 | B4/2 A4/2 | G4/2 E4/2 | C4/2 D4/2 | E4/2 F4/2 | G4/2 A4/2 | B4/2 C5/2 | F4/2 A4/2 | E4/1",
  },
  "fux-e-3v-upper-mixed-qmiddle": {
    lower:
      "r/2 E3/2 | F3/2 E3/2 | D3/2 F3/2 | A3/2 E3/2 | F3/2 A3/2 | F3/2 C3/2 | E3/2 D3/2 | C3/2 E3/2 | ~/2 D3/2 | E3/1",
    middle:
      "r/4 E4/4 C4/4 B3/4 | A3/4 B3/4 C4/4 E4/4 | F4/4 G4/4 A4/4 F4/4 | E4/4 D4/4 C4/4 G4/4 | F4/4 D4/4 E4/4 F4/4 | C4/4 D4/4 E4/4 C4/4 | B3/4 G3/4 A3/4 B3/4 | C4/4 A3/4 B3/4 C4/4 | B3/4 C4/4 B3/4 A3/4 | E4/1",
  },
  "fux-f-3v-lower-mixed-qmiddle": {
    middle:
      "r/4 C4/4 D4/4 F4/4 | E4/4 D4/4 C4/4 Bb3/4 | F4/4 E4/4 F4/4 G4/4 | A4/4 G4/4 F4/4 E4/4 | F4/4 D4/4 E4/4 F4/4 | G4/4 F4/4 E4/4 G4/4 | A4/4 F4/4 G4/4 A4/4 | G4/4 F4/4 E4/4 G4/4 | F4/4 G4/4 A4/4 G4/4 | A4/4 F4/4 G4/4 A4/4 | G4/4 E4/4 D4/4 E4/4 | F4/1",
    upper:
      "r/2 A4/2 | B4/2 E5/2 | C5/2 B4/2 | A4/2 C5/2 | B4/2 A4/2 | G4/2 C5/2 | D5/2 C5/2 | E5/2 C5/2 | F5/2 E5/2 | D5/2 C5/2 | E5/2 G5/2 | C5/1",
  },
  "fux-f-3v-lower-mixed-qupper": {
    middle:
      "r/2 F4/2 | E4/2 D4/2 | C4/2 Bb3/2 | A3/2 C4/2 | D4/2 F4/2 | E4/2 G4/2 | F4/2 D4/2 | E4/2 G4/2 | A4/2 F4/2 | A4/2 F4/2 | ~/2 E4/2 | F4/1",
    upper:
      "r/4 C5/4 B4/4 A4/4 | B4/4 G4/4 A4/4 B4/4 | C5/4 D5/4 E5/4 F5/4 | D5/4 E5/4 F5/4 E5/4 | F5/4 D5/4 C5/4 B4/4 | C5/4 D5/4 E5/4 C5/4 | D5/4 E5/4 F5/4 G5/4 | A5/4 E5/4 D5/4 C5/4 | F5/4 E5/4 D5/4 C5/4 | D5/4 C5/4 B4/4 A4/4 | B4/4 A4/4 G4/4 E4/4 | C5/1",
  },
  "fux-f-3v-middle-mixed-qlower": {
    lower:
      "F3/4 E3/4 D3/4 F3/4 | E3/4 F3/4 G3/4 G2/4 | C3/4 B2/4 A2/4 C3/4 | D3/4 E3/4 F3/4 D3/4 | F3/4 E3/4 D3/4 F3/4 | G3/4 E3/4 D3/4 C3/4 | D3/4 E3/4 F3/4 D3/4 | C3/4 A2/4 B2/4 C3/4 | D3/4 A2/4 B2/4 C3/4 | F3/4 G3/4 A3/4 F3/4 | E3/4 C3/4 D3/4 E3/4 | F3/1",
    upper:
      "r/2 F5/2 | C5/2 Bb4/2 | A4/2 C5/2 | Bb4/2 A4/2 | F4/2 A4/2 | G4/2 A4/2 | B4/2 A4/2 | E4/2 G4/2 | F4/2 G4/2 | A4/2 C5/2 | G4/2 B4/2 | A4/1",
  },
  "fux-f-3v-upper-mixed-qlower": {
    lower:
      "F3/4 E3/4 D3/4 F3/4 | E3/4 C3/4 D3/4 E3/4 | F3/4 D3/4 E3/4 F3/4 | D3/4 F3/4 D3/4 E3/4 | F3/4 E3/4 D3/4 B2/4 | A2/4 C3/4 D3/4 E3/4 | D3/4 F3/4 E3/4 D3/4 | E3/4 D3/4 C3/4 A2/4 | D3/4 E3/4 F3/4 D3/4 | F3/4 G3/4 A3/4 F3/4 | E3/4 G3/4 F3/4 E3/4 | F3/1",
    middle:
      "r/2 F4/2 | C4/2 B3/2 | A3/2 C4/2 | D4/2 B3/2 | A3/2 B3/2 | C4/2 B3/2 | D4/2 B3/2 | G3/2 A3/2 | F3/2 A3/2 | D4/2 C4/2 | E4/2 C4/2 | A3/1",
  },
  "fux-f-3v-upper-mixed-qmiddle": {
    lower:
      "F3/2 A3/2 | G3/2 E3/2 | C3/2 F3/2 | D3/2 E3/2 | F3/2 D3/2 | G3/2 E3/2 | D3/2 F3/2 | E3/2 C3/2 | D3/2 E3/2 | F3/2 D3/2 | E3/2 E2/2 | F2/1",
    middle:
      "A4/4 G4/4 F4/4 A4/4 | B4/4 D5/4 C5/4 B4/4 | A4/4 G4/4 F4/4 A4/4 | B4/4 D5/4 C5/4 B4/4 | D5/4 C5/4 B4/4 A4/4 | G4/4 A4/4 B4/4 C5/4 | D5/4 B4/4 A4/4 C5/4 | G4/4 F4/4 E4/4 G4/4 | F4/4 D4/4 C4/4 E4/4 | D4/4 C4/4 B3/4 A3/4 | E4/4 D4/4 C4/4 B3/4 | A3/1",
  },
  "fux-g-3v-lower-mixed-qmiddle": {
    middle:
      "r/4 G4/4 F4/4 E4/4 | A4/4 G4/4 F4/4 E4/4 | B4/4 A4/4 G4/4 A4/4 | B4/4 D5/4 C5/4 B4/4 | A4/4 G4/4 F4/4 E4/4 | G4/4 E4/4 D4/4 C4/4 | D4/4 E4/4 F4/4 A4/4 | G4/4 F4/4 E4/4 D4/4 | G4/4 F4/4 E4/4 D4/4 | E4/4 C4/4 D4/4 E4/4 | F4/4 G4/4 A4/4 F4/4 | G4/4 B4/4 C5/4 D5/4 | C5/4 A4/4 B4/4 C5/4 | D5/1",
    upper:
      "r/2 Bb4/2 | A4/2 C5/2 | D5/2 C5/2 | B4/2 G4/2 | A4/2 C5/2 | G4/2 A4/2 | B4/2 D5/2 | B4/2 A4/2 | G4/2 B4/2 | A4/2 G4/2 | B4/2 A4/2 | B4/2 G4/2 | A4/2 F#4/2 | G4/1",
  },
  "fux-g-3v-lower-mixed-qupper": {
    middle:
      "r/2 B4/2 | E4/2 F4/2 | G4/2 A4/2 | B4/2 G4/2 | E4/2 F4/2 | G4/2 E4/2 | F4/2 E4/2 | D4/2 E4/2 | G4/2 F4/2 | E4/2 C4/2 | B3/2 D4/2 | G4/2 D4/2 | C4/2 C5/2 | B4/1",
    upper:
      "r/4 B4/4 D5/4 E5/4 | C5/4 B4/4 A4/4 C5/4 | G4/4 B4/4 C5/4 D5/4 | B4/4 C5/4 D5/4 E5/4 | A4/4 C5/4 B4/4 A4/4 | G4/4 A4/4 B4/4 C5/4 | B4/4 D5/4 C5/4 B4/4 | G4/4 B4/4 A4/4 G4/4 | C5/4 B4/4 C5/4 D5/4 | E5/4 G5/4 F5/4 E5/4 | D5/4 C5/4 B4/4 A4/4 | B4/4 G4/4 A4/4 B4/4 | C5/4 D5/4 E5/4 F#5/4 | G5/1",
  },
  "fux-g-3v-middle-mixed-qlower": {
    lower:
      "r/4 G3/4 E3/4 D3/4 | C3/4 D3/4 E3/4 F3/4 | G3/4 E3/4 F3/4 G3/4 | B3/4 A3/4 G3/4 B3/4 | E3/4 F3/4 G3/4 A3/4 | E3/4 D3/4 C3/4 A2/4 | D3/4 C3/4 B2/4 D3/4 | E3/4 C3/4 E3/4 D3/4 | E3/4 C3/4 D3/4 E3/4 | F3/4 G3/4 A3/4 E3/4 | F3/4 E3/4 D3/4 F3/4 | E3/4 F3/4 G3/4 F3/4 | D3/4 E3/4 F#3/4 F#2/4 | G2/1",
    upper:
      "r/2 B4/2 | A4/2 C5/2 | E5/2 D5/2 | B4/2 D5/2 | C5/2 E5/2 | G5/2 E5/2 | F5/2 D5/2 | C5/2 B4/2 | C5/2 B4/2 | A4/2 C5/2 | A4/2 D5/2 | E5/2 D5/2 | ~/2 A4/2 | B4/1",
  },
  "fux-g-3v-middle-mixed-qupper": {
    lower:
      "r/2 G3/2 | F3/2 A3/2 | E3/2 F3/2 | G3/2 E3/2 | A3/2 F3/2 | E3/2 C3/2 | F3/2 F2/2 | G2/2 E2/2 | A2/2 Bb2/2 | C3/2 A2/2 | F3/2 D3/2 | E3/2 G3/2 | ~/2 F#3/2 | G3/1",
    upper:
      "r/4 D5/4 E5/4 D5/4 | A4/4 G4/4 F4/4 E4/4 | G4/4 E4/4 D4/4 F4/4 | E4/4 F4/4 G4/4 E4/4 | F4/4 G4/4 A4/4 C5/4 | G4/4 B4/4 A4/4 G4/4 | A4/4 B4/4 C5/4 D5/4 | E5/4 D5/4 C5/4 B4/4 | C5/4 A4/4 G4/4 F4/4 | E4/4 G4/4 A4/4 C5/4 | F4/4 G4/4 A4/4 F4/4 | G4/4 F4/4 E4/4 D4/4 | E4/4 D4/4 A4/4 F#4/4 | B4/1",
  },
  "fux-g-3v-upper-mixed-qlower": {
    lower:
      "r/4 G3/4 E3/4 D3/4 | C3/4 D3/4 E3/4 A2/4 | B2/4 C3/4 D3/4 B2/4 | C3/4 E3/4 F3/4 G3/4 | E3/4 F3/4 G3/4 A3/4 | E3/4 F3/4 G3/4 A3/4 | F3/4 E3/4 D3/4 F3/4 | E3/4 F3/4 G3/4 C3/4 | G3/4 F3/4 E3/4 G3/4 | A3/4 G3/4 F3/4 A3/4 | F3/4 G3/4 F3/4 D3/4 | G3/4 F3/4 E3/4 G3/4 | A3/4 G3/4 F#3/4 F#2/4 | G2/1",
    middle:
      "r/2 B4/2 | A4/2 E4/2 | D4/2 B3/2 | E4/2 D4/2 | C4/2 E4/2 | G4/2 E4/2 | F4/2 A4/2 | G4/2 E4/2 | B4/2 G4/2 | E4/2 F4/2 | D4/2 F4/2 | D4/2 E4/2 | ~/2 D4/2 | G4/1",
  },
  "fux-g-3v-upper-mixed-qmiddle": {
    lower:
      "G2/2 B2/2 | A2/2 C3/2 | D3/2 B2/2 | C3/2 B2/2 | A2/2 C3/2 | G2/2 C3/2 | F2/2 F3/2 | E3/2 F3/2 | G3/2 E3/2 | A3/2 G3/2 | F3/2 D3/2 | G3/2 D3/2 | ~/2 F#3/2 | G3/1",
    middle:
      "B3/4 C4/4 D4/4 B3/4 | E4/4 D4/4 C4/4 E4/4 | D4/4 F4/4 G4/4 B4/4 | E4/4 F4/4 G4/4 B4/4 | E4/4 F4/4 A4/4 G4/4 | E4/4 F4/4 G4/4 A4/4 | A3/4 B3/4 C4/4 D4/4 | B3/4 C4/4 D4/4 C4/4 | E4/4 D4/4 C4/4 B3/4 | A3/4 C4/4 D4/4 E4/4 | F4/4 G4/4 A4/4 D4/4 | E4/4 G4/4 F4/4 D4/4 | F#4/4 G4/4 A4/4 F#4/4 | D5/1",
  },
  "punctus-a1-3v-lower-mixed-qmiddle": {
    middle:
      "r/4 E4/4 D4/4 C4/4 | E4/4 D4/4 C4/4 E4/4 | D4/4 B3/4 C4/4 D4/4 | E4/4 G4/4 F4/4 E4/4 | F4/4 D4/4 E4/4 F4/4 | G4/4 F4/4 E4/4 D4/4 | C4/4 D4/4 E4/4 F4/4 | G4/4 A4/4 B4/4 C5/4 | D5/4 B4/4 C5/4 D5/4 | A4/4 B4/4 C5/4 B4/4 | G4/4 A4/4 B4/4 G#4/4 | E5/1",
    upper:
      "r/2 A4/2 | G4/2 A4/2 | B4/2 A4/2 | G4/2 A4/2 | B4/2 A4/2 | C5/2 A4/2 | F4/2 A4/2 | C5/2 G4/2 | F4/2 G4/2 | A4/2 G4/2 | B4/2 G#4/2 | A4/1",
  },
  "punctus-a1-3v-lower-mixed-qupper": {
    middle:
      "r/2 C4/2 | E4/2 F4/2 | G4/2 F4/2 | E4/2 G4/2 | F4/2 G4/2 | A4/2 C5/2 | D5/2 C5/2 | G4/2 A4/2 | Bb4/2 A4/2 | C5/2 E5/2 | ~/2 D5/2 | E5/1",
    upper:
      "r/4 C5/4 A4/4 G4/4 | A4/4 C5/4 B4/4 A4/4 | B4/4 C5/4 D5/4 B4/4 | C5/4 E5/4 D5/4 C5/4 | B4/4 D5/4 C5/4 B4/4 | A4/4 G4/4 F4/4 E4/4 | F4/4 G4/4 A4/4 F4/4 | G4/4 E4/4 D4/4 C4/4 | F4/4 D4/4 E4/4 F4/4 | G4/4 A4/4 G4/4 A4/4 | G#4/4 B4/4 A4/4 G#4/4 | A4/1",
  },
  "punctus-a1-3v-middle-mixed-qupper": {
    lower:
      "r/2 C4/2 | A3/2 F3/2 | G3/2 F3/2 | E3/2 C3/2 | F3/2 D3/2 | E3/2 F3/2 | A3/2 F3/2 | G3/2 C3/2 | F3/2 D3/2 | F3/2 A3/2 | ~/2 G#3/2 | A3/1",
    upper:
      "r/4 A4/4 G4/4 F4/4 | A4/4 B4/4 C5/4 A4/4 | G4/4 B4/4 C5/4 D5/4 | C5/4 B4/4 A4/4 G4/4 | D5/4 C5/4 B4/4 A4/4 | C5/4 B4/4 A4/4 C5/4 | A4/4 B4/4 C5/4 D5/4 | E5/4 B4/4 A4/4 G4/4 | A4/4 G4/4 F4/4 D4/4 | A4/4 G4/4 F4/4 E4/4 | F4/4 E4/4 B4/4 G#4/4 | E5/1",
  },
  "punctus-a1-3v-upper-mixed-qlower": {
    lower:
      "A2/4 B2/4 C3/4 A2/4 | E3/4 D3/4 C3/4 A2/4 | G2/4 A2/4 B2/4 D3/4 | C3/4 B2/4 A2/4 C3/4 | D3/4 C3/4 B2/4 G3/4 | E3/4 D3/4 C3/4 E3/4 | D3/4 E3/4 F3/4 Bb2/4 | C3/4 A2/4 G2/4 G3/4 | F3/4 E3/4 D3/4 G3/4 | A3/4 G3/4 F3/4 C3/4 | D3/4 B2/4 A2/4 G#2/4 | A2/1",
    middle:
      "r/2 E4/2 | G4/2 A4/2 | B4/2 B3/2 | C4/2 E4/2 | F4/2 D4/2 | G4/2 E4/2 | B3/2 D4/2 | C4/2 B3/2 | A3/2 B3/2 | C4/2 A3/2 | B3/2 E4/2 | A3/1",
  },
  "punctus-a1-3v-upper-mixed-qmiddle": {
    lower:
      "A3/2 C4/2 | A3/2 E3/2 | G3/2 F3/2 | E3/2 C3/2 | D3/2 F3/2 | E3/2 C3/2 | A2/2 B2/2 | C3/2 E3/2 | F3/2 D3/2 | E3/2 A3/2 | ~/2 G#3/2 | A3/1",
    middle:
      "r/4 C5/4 A4/4 G4/4 | F4/4 E4/4 C4/4 E4/4 | D4/4 B3/4 C4/4 D4/4 | G4/4 F4/4 E4/4 G4/4 | F4/4 E4/4 D4/4 F4/4 | G4/4 F4/4 E4/4 G4/4 | F4/4 E4/4 D4/4 B3/4 | E4/4 D4/4 C4/4 B3/4 | A3/4 D4/4 B3/4 A3/4 | E4/4 D4/4 C4/4 E4/4 | F4/4 E4/4 G#4/4 G#3/4 | E4/1",
  },
  "punctus-c1-3v-lower-mixed-qmiddle": {
    middle:
      "r/4 G4/4 F4/4 E4/4 | G4/4 F4/4 E4/4 G4/4 | F4/4 D4/4 E4/4 F4/4 | D4/4 E4/4 F4/4 D4/4 | G4/4 F4/4 E4/4 D4/4 | C4/4 D4/4 E4/4 F4/4 | E4/4 G4/4 F4/4 E4/4 | F4/4 A4/4 G4/4 F4/4 | G4/4 E4/4 F4/4 G4/4 | F4/4 D4/4 E4/4 F4/4 | E4/1",
    upper:
      "r/2 C5/2 | B4/2 C5/2 | B4/2 A4/2 | F4/2 A4/2 | G4/2 B4/2 | A4/2 C5/2 | E5/2 B4/2 | A4/2 B4/2 | C5/2 B4/2 | D5/2 B4/2 | C5/1",
  },
  "punctus-c1-3v-lower-mixed-qupper": {
    middle:
      "r/2 C4/2 | G4/2 E4/2 | F4/2 G4/2 | A4/2 F4/2 | G4/2 F4/2 | E4/2 F4/2 | G4/2 E4/2 | F4/2 D4/2 | E4/2 G4/2 | D4/2 F4/2 | E4/1",
    upper:
      "r/4 G5/4 F5/4 E5/4 | C5/4 B4/4 A4/4 G4/4 | A4/4 B4/4 C5/4 D5/4 | C5/4 B4/4 A4/4 C5/4 | G4/4 A4/4 B4/4 C5/4 | A4/4 C5/4 B4/4 A4/4 | B4/4 G4/4 A4/4 B4/4 | D5/4 C5/4 B4/4 A4/4 | G4/4 A4/4 B4/4 C5/4 | D5/4 B4/4 A4/4 B4/4 | C5/1",
  },
  "punctus-c1-3v-middle-mixed-qlower": {
    lower:
      "C3/4 A2/4 B2/4 C3/4 | A2/4 B2/4 C3/4 E3/4 | F3/4 D3/4 C3/4 B2/4 | A2/4 G2/4 F2/4 A2/4 | G2/4 G3/4 F3/4 E3/4 | F3/4 D3/4 E3/4 F3/4 | G3/4 A3/4 Bb3/4 G3/4 | A3/4 D3/4 F3/4 E3/4 | C3/4 D3/4 E3/4 C3/4 | B2/4 A2/4 G2/4 G3/4 | C3/1",
    upper:
      "r/2 G4/2 | A4/2 G4/2 | F4/2 G4/2 | F4/2 A4/2 | Bb4/2 C5/2 | D5/2 C5/2 | Bb4/2 D5/2 | F5/2 C5/2 | E5/2 G5/2 | G4/2 B4/2 | C5/1",
  },
  "punctus-c1-3v-middle-mixed-qupper": {
    lower:
      "r/2 C3/2 | A2/2 C3/2 | B2/2 G2/2 | F2/2 A2/2 | G2/2 G3/2 | F3/2 C3/2 | E3/2 B2/2 | A2/2 B2/2 | C3/2 A2/2 | ~/2 G2/2 | C3/1",
    upper:
      "C5/4 B4/4 A4/4 G4/4 | C5/4 B4/4 A4/4 G4/4 | B4/4 C5/4 D5/4 G4/4 | A4/4 D4/4 E4/4 F4/4 | G4/4 A4/4 B4/4 G4/4 | C5/4 B4/4 A4/4 C5/4 | B4/4 A4/4 G4/4 B4/4 | C5/4 A4/4 D5/4 B4/4 | A4/4 B4/4 C5/4 E5/4 | F5/4 F4/4 G4/4 Bb4/4 | C5/1",
  },
  "punctus-c1-3v-upper-mixed-qlower": {
    lower:
      "C3/4 E3/4 C3/4 B2/4 | C3/4 B2/4 A2/4 C3/4 | D3/4 C3/4 B2/4 G2/4 | F2/4 G2/4 A2/4 D3/4 | C3/4 D3/4 E3/4 C3/4 | F3/4 D3/4 E3/4 F3/4 | G3/4 E3/4 F3/4 G3/4 | A3/4 G3/4 F3/4 F2/4 | G2/4 C3/4 Bb2/4 A2/4 | Bb2/4 G2/4 A2/4 Bb2/4 | C3/1",
    middle:
      "r/2 G4/2 | E4/2 C4/2 | F4/2 G4/2 | A4/2 F4/2 | G4/2 E4/2 | D4/2 C4/2 | B3/2 D4/2 | C4/2 D4/2 | E4/2 F4/2 | G4/2 F4/2 | C4/1",
  },
  "punctus-c1-3v-upper-mixed-qmiddle": {
    lower:
      "C3/2 E3/2 | C3/2 E3/2 | F3/2 E3/2 | D3/2 F3/2 | G3/2 E3/2 | F3/2 A3/2 | Bb3/2 G3/2 | A3/2 F3/2 | G3/2 A3/2 | Bb3/2 Bb2/2 | C3/1",
    middle:
      "E4/4 D4/4 C4/4 B3/4 | A3/4 G3/4 C4/4 B3/4 | D4/4 A3/4 B3/4 C4/4 | D4/4 B3/4 C4/4 D4/4 | E4/4 F4/4 G4/4 E4/4 | D4/4 E4/4 F4/4 E4/4 | G4/4 F4/4 E4/4 D4/4 | F4/4 E4/4 D4/4 C4/4 | G4/4 F4/4 E4/4 F4/4 | G4/4 F4/4 G4/4 F4/4 | C5/1",
  },
  "punctus-d2-3v-lower-mixed-qmiddle": {
    middle:
      "r/4 D4/4 E4/4 F4/4 | C4/4 D4/4 E4/4 F4/4 | G4/4 E4/4 D4/4 C4/4 | D4/4 E4/4 F4/4 G4/4 | C4/4 D4/4 E4/4 F4/4 | A4/4 F4/4 E4/4 D4/4 | F4/4 E4/4 D4/4 C4/4 | B3/4 A3/4 G3/4 B3/4 | A3/4 C4/4 B3/4 A3/4 | G3/4 B3/4 A3/4 G3/4 | A3/1",
    upper:
      "r/2 A4/2 | F4/2 C5/2 | G4/2 A4/2 | Bb4/2 D5/2 | A4/2 C5/2 | A4/2 G4/2 | F4/2 A4/2 | G4/2 G5/2 | F5/2 D5/2 | ~/2 C#5/2 | D5/1",
  },
  "punctus-d2-3v-lower-mixed-qupper": {
    middle:
      "r/2 F4/2 | C4/2 D4/2 | E4/2 C4/2 | D4/2 E4/2 | F4/2 G4/2 | A4/2 G4/2 | F4/2 D4/2 | C4/2 E4/2 | D4/2 F4/2 | G4/2 G3/2 | A3/1",
    upper:
      "r/4 D5/4 C5/4 B4/4 | A4/4 C5/4 B4/4 A4/4 | G4/4 B4/4 A4/4 G4/4 | B4/4 G4/4 A4/4 B4/4 | A4/4 B4/4 C5/4 B4/4 | A4/4 B4/4 C5/4 D5/4 | B4/4 C5/4 D5/4 B4/4 | C5/4 G4/4 A4/4 B4/4 | D5/4 A4/4 B4/4 C5/4 | E5/4 C5/4 B4/4 C#5/4 | D5/1",
  },
  "punctus-d2-3v-middle-mixed-qlower": {
    lower:
      "D3/4 Bb2/4 C3/4 D3/4 | Bb2/4 C3/4 D3/4 F3/4 | G3/4 E3/4 D3/4 C3/4 | G2/4 A2/4 Bb2/4 C3/4 | A2/4 Bb2/4 C3/4 A2/4 | Bb2/4 D3/4 A2/4 G2/4 | F2/4 Bb2/4 C3/4 D3/4 | C3/4 A2/4 B2/4 C3/4 | D3/4 E3/4 F3/4 D3/4 | C3/4 E3/4 D3/4 C#3/4 | D3/1",
    upper:
      "r/2 A4/2 | Bb4/2 A4/2 | G4/2 A4/2 | Bb4/2 G4/2 | F4/2 E4/2 | D4/2 E4/2 | F4/2 A4/2 | E4/2 G4/2 | F4/2 D4/2 | E4/2 A4/2 | D4/1",
  },
  "punctus-d2-3v-middle-mixed-qupper": {
    lower:
      "r/2 D3/2 | Bb2/2 D3/2 | C3/2 A2/2 | G2/2 Bb2/2 | A2/2 F2/2 | Bb2/2 C3/2 | D3/2 F3/2 | E3/2 C3/2 | Bb2/2 D3/2 | ~/2 C#3/2 | D3/1",
    upper:
      "r/4 A4/4 Bb4/4 A4/4 | D5/4 C5/4 Bb4/4 A4/4 | C5/4 D5/4 E5/4 C5/4 | Bb4/4 A4/4 G4/4 Bb4/4 | C5/4 E5/4 D5/4 C5/4 | D5/4 Bb4/4 A4/4 G4/4 | F4/4 G4/4 A4/4 F4/4 | G4/4 E4/4 A4/4 G4/4 | D5/4 C5/4 Bb4/4 A4/4 | Bb4/4 A4/4 E5/4 C#5/4 | A5/1",
  },
  "punctus-d2-3v-upper-mixed-qlower": {
    lower:
      "D3/4 F3/4 G3/4 F3/4 | D3/4 E3/4 F3/4 F2/4 | C3/4 A2/4 G2/4 F2/4 | E2/4 F2/4 G2/4 B2/4 | C3/4 B2/4 A2/4 F2/4 | F3/4 D3/4 A3/4 G3/4 | F3/4 D3/4 G3/4 F3/4 | G3/4 E3/4 D3/4 C3/4 | D3/4 E3/4 F3/4 D3/4 | C3/4 E3/4 D3/4 C#3/4 | D3/1",
    middle:
      "r/2 D4/2 | B3/2 D4/2 | C4/2 D4/2 | E4/2 D4/2 | C4/2 F4/2 | D4/2 E4/2 | F4/2 D4/2 | G4/2 A4/2 | B4/2 A4/2 | E5/2 A4/2 | D5/1",
  },
  "punctus-d2-3v-upper-mixed-qmiddle": {
    lower:
      "D3/2 Bb2/2 | A2/2 Bb2/2 | C3/2 D3/2 | E3/2 D3/2 | C3/2 F3/2 | D3/2 F3/2 | G3/2 F3/2 | E3/2 C3/2 | D3/2 A2/2 | ~/2 C#3/2 | D3/1",
    middle:
      "r/4 A4/4 G4/4 F4/4 | A4/4 G4/4 F4/4 G4/4 | A4/4 G4/4 B4/4 A4/4 | G4/4 A4/4 B4/4 D5/4 | E5/4 D5/4 C5/4 A4/4 | B4/4 C5/4 D5/4 C5/4 | B4/4 G4/4 A4/4 F4/4 | C5/4 B4/4 A4/4 G4/4 | F4/4 G4/4 A4/4 C5/4 | C4/4 D4/4 E4/4 C#4/4 | A4/1",
  },
  "punctus-e1-3v-lower-mixed-qmiddle": {
    middle:
      "r/4 E4/4 F4/4 G4/4 | D4/4 E4/4 F4/4 G4/4 | A4/4 G4/4 F4/4 E4/4 | C4/4 D4/4 E4/4 G4/4 | F4/4 A4/4 G4/4 F4/4 | E4/4 D4/4 E4/4 F4/4 | G4/4 F4/4 E4/4 D4/4 | B3/4 C4/4 D4/4 G4/4 | F4/4 A4/4 G4/4 F4/4 | G4/4 E4/4 F4/4 G4/4 | A4/4 F4/4 G4/4 A4/4 | E5/1",
    upper:
      "r/2 Bb4/2 | G4/2 Bb4/2 | A4/2 Bb4/2 | C5/2 Bb4/2 | A4/2 C5/2 | Bb4/2 A4/2 | G4/2 A4/2 | G4/2 B4/2 | C5/2 D5/2 | E5/2 D5/2 | F5/2 D5/2 | E5/1",
  },
  "punctus-e1-3v-lower-mixed-qupper": {
    middle:
      "r/2 B4/2 | E4/2 B3/2 | C4/2 D4/2 | G4/2 F4/2 | E4/2 F4/2 | G4/2 F4/2 | E4/2 F4/2 | G4/2 F4/2 | E4/2 F4/2 | G4/2 E4/2 | F4/2 A4/2 | B4/1",
    upper:
      "r/4 E4/4 F4/4 G4/4 | B4/4 C5/4 D5/4 E5/4 | A4/4 C5/4 B4/4 A4/4 | B4/4 G4/4 A4/4 B4/4 | C5/4 E5/4 D5/4 C5/4 | B4/4 G4/4 A4/4 B4/4 | A4/4 C5/4 B4/4 A4/4 | B4/4 C5/4 D5/4 B4/4 | C5/4 A4/4 B4/4 C5/4 | E5/4 D5/4 C5/4 B4/4 | A4/4 B4/4 C5/4 D5/4 | E5/1",
  },
  "punctus-e1-3v-middle-mixed-qlower": {
    lower:
      "E3/4 C3/4 D3/4 E3/4 | C3/4 D3/4 E3/4 G3/4 | A3/4 D3/4 E3/4 F3/4 | G3/4 F3/4 E3/4 D3/4 | C3/4 D3/4 C3/4 A2/4 | B2/4 A2/4 G2/4 C3/4 | F2/4 G2/4 A2/4 C3/4 | D3/4 C3/4 B2/4 G2/4 | F2/4 G2/4 A2/4 C3/4 | B2/4 A2/4 G2/4 C3/4 | D3/4 Bb2/4 A2/4 D3/4 | E3/1",
    upper:
      "r/2 B4/2 | C5/2 B4/2 | A4/2 C5/2 | G4/2 B4/2 | A4/2 C5/2 | D5/2 E5/2 | F5/2 E5/2 | D5/2 G5/2 | A5/2 E5/2 | G5/2 E5/2 | D5/2 A5/2 | E5/1",
  },
  "punctus-e1-3v-middle-mixed-qupper": {
    lower:
      "r/2 E3/2 | B2/2 C3/2 | D3/2 F3/2 | G3/2 E3/2 | C3/2 F3/2 | Bb2/2 Bb3/2 | A3/2 E3/2 | G3/2 D3/2 | F3/2 A3/2 | E3/2 C3/2 | F3/2 D3/2 | E3/1",
    upper:
      "r/4 B4/4 C5/4 B4/4 | G4/4 B4/4 A4/4 G4/4 | B4/4 C5/4 D5/4 C5/4 | E5/4 D5/4 C5/4 B4/4 | C5/4 E5/4 D5/4 C5/4 | D5/4 C5/4 Bb4/4 D5/4 | E5/4 F5/4 G5/4 E5/4 | D5/4 C5/4 B4/4 D5/4 | C5/4 B4/4 A4/4 F4/4 | C5/4 B4/4 A4/4 G4/4 | D5/4 C5/4 B4/4 A4/4 | E5/1",
  },
  "punctus-e1-3v-upper-mixed-qlower": {
    lower:
      "r/4 E3/4 C3/4 B2/4 | G2/4 A2/4 B2/4 C3/4 | F2/4 A2/4 G2/4 F2/4 | G2/4 A2/4 B2/4 C3/4 | F3/4 E3/4 D3/4 F3/4 | G3/4 E3/4 F3/4 G3/4 | A3/4 F3/4 E3/4 C3/4 | D3/4 C3/4 B2/4 E3/4 | F3/4 E3/4 D3/4 F3/4 | G3/4 F3/4 E3/4 G3/4 | D3/4 F3/4 E3/4 D3/4 | E3/1",
    middle:
      "r/2 G4/2 | B4/2 G4/2 | A4/2 D4/2 | E4/2 G4/2 | C4/2 D4/2 | E4/2 D4/2 | C4/2 E4/2 | F4/2 G4/2 | A4/2 F4/2 | E4/2 G4/2 | A4/2 B4/2 | E4/1",
  },
  "punctus-e1-3v-upper-mixed-qmiddle": {
    lower:
      "E3/2 C3/2 | B2/2 C3/2 | D3/2 F3/2 | G3/2 E3/2 | C3/2 D3/2 | E3/2 D3/2 | C3/2 E3/2 | D3/2 E3/2 | F3/2 A3/2 | E3/2 C3/2 | F3/2 D3/2 | E3/1",
    middle:
      "r/4 B4/4 A4/4 G4/4 | B4/4 A4/4 G4/4 E4/4 | D4/4 B3/4 C4/4 D4/4 | E4/4 D4/4 C4/4 B3/4 | C4/4 E4/4 D4/4 F4/4 | E4/4 G4/4 A4/4 B4/4 | E4/4 F4/4 G4/4 E4/4 | F4/4 D4/4 C4/4 B3/4 | D4/4 E4/4 F4/4 E4/4 | G4/4 F4/4 E4/4 G4/4 | A4/4 C5/4 Bb4/4 A4/4 | E4/1",
  },
  "punctus-f1-3v-lower-mixed-qmiddle": {
    middle:
      "r/4 F4/4 E4/4 D4/4 | E4/4 G4/4 F4/4 E4/4 | F4/4 G4/4 A4/4 G4/4 | E4/4 F4/4 G4/4 A4/4 | C5/4 B4/4 A4/4 C5/4 | F4/4 G4/4 A4/4 F4/4 | E4/4 C4/4 Bb3/4 A3/4 | C4/4 D4/4 E4/4 A3/4 | B3/4 C4/4 D4/4 E4/4 | F4/1",
    upper:
      "r/2 A4/2 | G4/2 Bb4/2 | A4/2 C5/2 | A4/2 C5/2 | F4/2 A4/2 | Bb4/2 A4/2 | C5/2 D5/2 | E5/2 C5/2 | B4/2 G5/2 | C5/1",
  },
  "punctus-f1-3v-lower-mixed-qupper": {
    middle:
      "r/2 F4/2 | D4/2 E4/2 | C4/2 D4/2 | E4/2 D4/2 | C4/2 E4/2 | D4/2 F4/2 | E4/2 C4/2 | E4/2 F4/2 | G4/2 E4/2 | F4/1",
    upper:
      "r/4 C5/4 B4/4 A4/4 | G4/4 B4/4 A4/4 G4/4 | C5/4 B4/4 A4/4 G4/4 | A4/4 C5/4 B4/4 A4/4 | C5/4 B4/4 A4/4 G4/4 | F4/4 A4/4 B4/4 D5/4 | A4/4 B4/4 C5/4 A4/4 | C5/4 B4/4 A4/4 C5/4 | B4/4 A4/4 G4/4 B4/4 | A4/1",
  },
  "punctus-f1-3v-middle-mixed-qlower": {
    lower:
      "F3/4 G3/4 A3/4 F3/4 | E3/4 G3/4 A3/4 Bb3/4 | C4/4 C3/4 D3/4 F3/4 | E3/4 A3/4 G3/4 F3/4 | A3/4 G3/4 F3/4 A3/4 | Bb3/4 A3/4 G3/4 G2/4 | C3/4 D3/4 E3/4 C3/4 | F3/4 G3/4 A3/4 F3/4 | E3/4 D3/4 C3/4 C4/4 | F3/1",
    upper:
      "r/2 A4/2 | G4/2 F4/2 | E4/2 D4/2 | C4/2 D4/2 | E4/2 A4/2 | G4/2 Bb4/2 | A4/2 C5/2 | D5/2 C5/2 | ~/2 E5/2 | F5/1",
  },
  "punctus-f1-3v-middle-mixed-qupper": {
    lower:
      "r/2 F3/2 | E3/2 D3/2 | C3/2 Bb2/2 | A2/2 C3/2 | F3/2 E3/2 | D3/2 F3/2 | A3/2 G3/2 | F3/2 A3/2 | C4/2 C3/2 | F3/1",
    upper:
      "r/4 A4/4 C5/4 D5/4 | E5/4 C5/4 D5/4 B4/4 | C5/4 E5/4 F5/4 D5/4 | E5/4 F5/4 A5/4 G5/4 | F5/4 D5/4 C5/4 E5/4 | F5/4 G5/4 A5/4 F5/4 | E5/4 F5/4 E5/4 G5/4 | A5/4 G5/4 F5/4 E5/4 | C5/4 D5/4 E5/4 E4/4 | F4/1",
  },
  "punctus-f1-3v-upper-mixed-qlower": {
    lower:
      "F3/4 E3/4 D3/4 F3/4 | E3/4 C3/4 D3/4 E3/4 | F3/4 A3/4 G3/4 F3/4 | E3/4 D3/4 C3/4 E3/4 | F3/4 A3/4 G3/4 F3/4 | D3/4 E3/4 F3/4 D3/4 | E3/4 D3/4 C3/4 E3/4 | F3/4 D3/4 E3/4 F3/4 | E3/4 G3/4 F3/4 E3/4 | F3/1",
    middle:
      "r/2 F4/2 | C4/2 B3/2 | A3/2 D4/2 | C4/2 E4/2 | C4/2 D4/2 | B3/2 A3/2 | G3/2 C4/2 | D4/2 C4/2 | E4/2 C4/2 | A3/1",
  },
  "punctus-f1-3v-upper-mixed-qmiddle": {
    lower:
      "F3/2 A3/2 | G3/2 E3/2 | C3/2 D3/2 | E3/2 C3/2 | F3/2 E3/2 | D3/2 Bb2/2 | C3/2 A2/2 | C3/2 D3/2 | E3/2 E2/2 | F2/1",
    middle:
      "A4/4 G4/4 F4/4 A4/4 | B4/4 D5/4 C5/4 B4/4 | A4/4 G4/4 F4/4 A4/4 | G4/4 F4/4 E4/4 G4/4 | F4/4 A4/4 B4/4 C5/4 | B4/4 A4/4 G4/4 F4/4 | E4/4 D4/4 C4/4 E4/4 | C4/4 B3/4 A3/4 B3/4 | C4/4 D4/4 E4/4 B3/4 | A3/1",
  },
  "punctus-g1-3v-lower-mixed-qmiddle": {
    middle:
      "r/4 G4/4 A4/4 Bb4/4 | A4/4 F4/4 G4/4 A4/4 | E4/4 D4/4 C4/4 E4/4 | D4/4 C4/4 B3/4 D4/4 | C4/4 B3/4 A3/4 G3/4 | D4/4 B3/4 C4/4 D4/4 | E4/4 C4/4 D4/4 E4/4 | D4/4 B3/4 C4/4 D4/4 | C4/4 A3/4 B3/4 C4/4 | D4/1",
    upper:
      "r/2 D4/2 | F4/2 E4/2 | C4/2 C5/2 | G4/2 B4/2 | C5/2 E5/2 | B4/2 A4/2 | C5/2 A4/2 | B4/2 G4/2 | A4/2 F#4/2 | G4/1",
  },
  "punctus-g1-3v-lower-mixed-qupper": {
    middle:
      "r/2 B4/2 | A4/2 E4/2 | A4/2 E4/2 | D4/2 D5/2 | C5/2 B4/2 | D5/2 B4/2 | C5/2 E5/2 | D5/2 B4/2 | C5/2 A4/2 | B4/1",
    upper:
      "r/4 G5/4 F5/4 E5/4 | C5/4 B4/4 A4/4 G4/4 | E4/4 F4/4 G4/4 A4/4 | B4/4 G4/4 A4/4 B4/4 | C5/4 D5/4 E5/4 D5/4 | B4/4 C5/4 D5/4 B4/4 | A4/4 C5/4 B4/4 A4/4 | B4/4 C5/4 D5/4 D4/4 | E4/4 F4/4 E4/4 F#4/4 | G4/1",
  },
  "punctus-g1-3v-middle-mixed-qlower": {
    lower:
      "r/4 G3/4 A3/4 B3/4 | C4/4 A3/4 B3/4 C4/4 | C3/4 F3/4 E3/4 C3/4 | D3/4 B2/4 C3/4 D3/4 | E3/4 C3/4 D3/4 E3/4 | F3/4 G3/4 F3/4 D3/4 | E3/4 A3/4 G3/4 F3/4 | G3/4 E3/4 G3/4 E3/4 | F3/4 G3/4 A3/4 F#3/4 | B3/1",
    upper:
      "r/2 D4/2 | F4/2 G4/2 | A4/2 G4/2 | B4/2 A4/2 | G4/2 B4/2 | D5/2 A4/2 | C5/2 D5/2 | E5/2 E4/2 | A4/2 F#4/2 | G4/1",
  },
  "punctus-g1-3v-middle-mixed-qupper": {
    lower:
      "r/2 Bb3/2 | C4/2 F3/2 | A3/2 E3/2 | G3/2 F3/2 | E3/2 C3/2 | F3/2 G3/2 | A3/2 F3/2 | G3/2 E3/2 | A3/2 C4/2 | B3/1",
    upper:
      "r/4 G4/4 F4/4 E4/4 | F4/4 G4/4 A4/4 F4/4 | E4/4 D4/4 C4/4 E4/4 | D4/4 E4/4 F4/4 D4/4 | C4/4 D4/4 E4/4 G4/4 | A4/4 F4/4 E4/4 D4/4 | F4/4 G4/4 A4/4 F4/4 | E4/4 F4/4 G4/4 E4/4 | F#4/4 A4/4 G4/4 F#4/4 | G4/1",
  },
  "punctus-g1-3v-upper-mixed-qlower": {
    lower:
      "G3/4 F3/4 E3/4 G3/4 | F3/4 D3/4 E3/4 F3/4 | E3/4 C3/4 E3/4 F3/4 | D3/4 G3/4 E3/4 F3/4 | G3/4 F3/4 E3/4 A3/4 | B3/4 A3/4 G3/4 B3/4 | A3/4 E3/4 F3/4 A3/4 | B3/4 A3/4 G3/4 D3/4 | F3/4 D3/4 F#3/4 F#2/4 | G2/1",
    middle:
      "r/2 B4/2 | A4/2 C5/2 | E5/2 C5/2 | D5/2 C5/2 | B4/2 C5/2 | D5/2 B4/2 | C5/2 F4/2 | G4/2 D4/2 | ~/2 D5/2 | D4/1",
  },
  "punctus-g1-3v-upper-mixed-qmiddle": {
    lower:
      "G3/2 Bb3/2 | C4/2 Bb3/2 | A3/2 E3/2 | G3/2 F3/2 | E3/2 C3/2 | D3/2 F3/2 | A3/2 E3/2 | G3/2 D3/2 | ~/2 F#3/2 | G3/1",
    middle:
      "r/4 D4/4 G4/4 F4/4 | E4/4 A4/4 F4/4 G4/4 | A4/4 F4/4 E4/4 C4/4 | D4/4 E4/4 F4/4 D4/4 | C4/4 B3/4 A3/4 C4/4 | B3/4 C4/4 D4/4 F4/4 | E4/4 D4/4 C4/4 E4/4 | D4/4 E4/4 F4/4 D4/4 | F#4/4 G4/4 A4/4 F#4/4 | B4/1",
  },
};
