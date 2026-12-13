/**
 * Answers Punctus keeps for Kennan's later three-voice exercises (threeKennan.ts), one token a
 * pulse ("-" holds the note), for the voices the student writes. Found offline by decorating the
 * kept 1:1 settings beat by beat under the app's own analysis (generator in the project files,
 * gen_kennan3_answers.test.ts); src/library/threeKennan.test.ts checks each is free of errors and
 * warnings. An exercise without an answer here is not offered.
 */
import type { Voice3 } from "../counterpoint/three/params";

export const KENNAN3_ANSWERS: Readonly<Record<string, Partial<Record<Voice3, string>>>> = {
  "kennan-k1-k3-susp": {
    middle: "G4 - F4 - - E4 D4 - C4 - D4 - E4 - F4 - E4",
  },
  "kennan-k1-k3-conv2": {
    upper: "E5 G5 D5 F5 C5 A4 G4 F4 A4 G4 F4 A4 G4 - B4 D5 C5",
    middle: "G4 - F4 - E4 C4 D4 - C4 - D4 - E4 - F4 - E4",
    lower: "C3 A2 B2 G2 C3 - B2 - A2 - D3 B2 C3 A2 G2 - C3",
  },
  "kennan-k1-k3-conv3": {
    upper: "E5 - F5 D5 - - C5 - - G4 - - A4 - - F4 - - G4 - - B4 - - C5",
    middle: "G4 E4 D4 F4 C4 D4 E4 C4 B3 D4 C4 B3 C4 A3 - D4 C4 B3 E4 - - F4 D4 C4 E4",
    lower: "C3 - - B2 - - C3 - - B2 - - A2 G2 C3 D3 - - C3 B2 A2 G2 - - C3",
  },
  "kennan-k1-k3-conv4": {
    upper: "E5 B4 D5 C5 D5 - - - C5 - - - G4 - - - A4 - - - F4 - - - G4 - B4 C5 B4 - - - C5",
    middle:
      "G4 - - - F4 D4 E4 D4 E4 C4 D4 C4 D4 B3 C4 B3 C4 B3 - A3 D4 A3 C4 B3 E4 - - - F4 D4 C4 D4 E4",
    lower: "C3 - - - B2 - - - C3 - - - B2 - - - A2 - B2 C3 D3 - - - C3 G2 - A2 G2 - - - C3",
  },
  "kennan-k1-k3-middle": {
    middle: "G4 A4 F4 G4 E4 F4 D4 E4 C4 B3 D4 B3 E4 D4 F4 D4 E4",
  },
  "kennan-k1-k3-below": {
    middle: "G4 E4 F4 G4 E4 G4 D4 - C4 B3 D4 - E4 G4 F4 G4 E4",
    lower: "C3 E3 B2 - C3 - B2 C3 A2 - D3 E3 C3 A2 G2 - C3",
  },
  "kennan-k2-k3-susp": {
    middle: "C4 - E4 D4 - C4 D4 - E4 - F4 - E4 - D4 - B3 - C4",
  },
  "kennan-k2-k3-conv2": {
    upper: "C5 - A4 - C5 - B4 - C5 - D5 - C5 - B4 - G#4 F#4 A4",
    middle: "C4 - E4 - C4 A3 D4 B3 E4 D4 F4 D4 E4 G4 D4 C4 B3 - C4",
    lower: "A2 D3 C3 B2 E3 - D3 F3 C3 - B2 - C3 - D3 B2 E3 - A2",
  },
  "kennan-k2-k3-conv3": {
    upper: "C5 A4 B4 A4 - - C5 - - B4 - - C5 - - D5 - - C5 - - B4 D5 A4 G#4 - - A4",
    middle: "C4 B3 E4 E4 - C4 C4 E4 - D4 - - E4 - - F4 G4 D4 E4 D4 G4 D4 C4 B3 B3 - - C4",
    lower: "A2 - - C3 F3 D3 E3 B2 C3 D3 E3 F3 C3 B2 E3 B2 - - C3 - - D3 - - E3 C3 B2 A2",
  },
  "kennan-k2-k3-conv4": {
    upper:
      "C5 - - - A4 B4 - D5 C5 E5 D5 E5 B4 - - - C5 F5 D5 E5 D5 F5 E5 F5 C5 - - - B4 A4 D5 A4 G#4 - - - A4",
    middle:
      "C4 B3 A3 D4 E4 - - - C4 - - - D4 - - - E4 - - - F4 - - - E4 F4 C4 B3 D4 - - - B3 C4 D4 E4 C4",
    lower:
      "A2 - - - C3 B2 E3 D3 E3 - - - D3 B2 E3 F3 C3 - - - B2 - - - C3 - - - D3 - - - E3 - - - A2",
  },
  "kennan-k2-k3-middle": {
    middle: "C4 B3 E4 B3 C4 B3 D4 C4 E4 G4 F4 G4 E4 G4 D4 E4 B3 A3 C4",
  },
  "kennan-k3-k3-susp": {
    middle: "F#4 A4 - G4 F#4 - E4 - G4 - A4 - F#4 - G4",
  },
  "kennan-k3-k3-conv2": {
    upper: "C5 A4 B4 - D5 - C5 - B4 A4 C5 - A4 - B4",
    middle: "F#4 - G4 B4 F#4 - E4 A4 G4 - A4 E4 F#4 E4 G4",
    lower: "D3 A2 G2 F#2 B2 A2 C3 D3 E3 - A2 - D3 A2 G2",
  },
  "kennan-k3-k3-conv3": {
    upper: "C5 - - B4 E5 C5 D5 A4 B4 C5 - - B4 - - C5 - - A4 D5 C5 B4",
    middle: "F#4 - - G4 - - F#4 - - E4 D4 - G4 - - A4 - - F#4 - - G4",
    lower: "D3 A2 C3 G2 - - B2 A2 - C3 - B2 E3 B2 C3 A2 G2 C3 D3 - - G2",
  },
  "kennan-k3-k3-conv4": {
    upper: "C5 - - - B4 - - - D5 - - - C5 - - - B4 - - - C5 - - - A4 - - - B4",
    middle: "F#4 - - - G4 - - - F#4 - - - E4 G4 A4 F#4 G4 - - - A4 G4 C5 G4 F#4 - - - G4",
    lower: "D3 E3 C3 A2 G2 C3 B2 A2 B2 A2 D3 E3 C3 - - - E3 C3 B2 C3 A2 - - - D3 C3 B2 A2 G2",
  },
  "kennan-k3-k3-middle": {
    middle: "F#4 A4 G4 B4 F#4 G4 E4 A4 G4 B4 A4 G4 F#4 E4 G4",
  },
  "kennan-k4-k3-susp": {
    middle: "F4 - G4 F4 - E4 F4 - D4 - C4 - F3 - Bb3 - A3",
  },
  "kennan-k4-k3-conv2": {
    upper: "A4 - C5 A4 Bb4 - A4 C5 G4 E4 F4 - D4 F4 E4 - F4",
    middle: "F4 A4 G4 A4 E4 - F4 - D4 - C4 A3 F3 - Bb3 G3 A3",
    lower: "F2 G2 E2 - G2 F2 A2 - Bb2 - A2 - Bb2 - C3 - F3",
  },
  "kennan-k4-k3-conv3": {
    upper: "A4 - - C5 - - Bb4 - - A4 G4 C5 G4 - E4 F4 - - D4 - - E4 - - F4",
    middle: "F4 - - G4 D4 F4 E4 - - F4 - - D4 - - C4 - - F3 G3 A3 Bb3 G3 C4 A3",
    lower: "F2 E2 A2 E2 - - G2 Bb2 C3 A2 - - Bb2 C3 G2 A2 Bb2 C3 Bb2 D3 - C3 - - F3",
  },
  "kennan-k4-k3-conv4": {
    upper: "A4 G4 C5 D5 C5 - - - Bb4 - - - A4 D5 Bb4 C5 G4 - A4 Bb4 F4 - - - D4 - - - E4 - - - F4",
    middle:
      "F4 - - - G4 - E4 F4 E4 - A4 G4 F4 - G4 - D4 Bb3 C4 Bb3 C4 D4 A3 G3 F3 A3 Bb3 A3 Bb3 G3 C4 D4 A3",
    lower: "F2 A2 G2 A2 E2 F2 G2 F2 G2 F2 Bb2 C3 A2 - - - Bb2 - - - A2 - - - Bb2 - - - C3 - - - F3",
  },
  "kennan-k4-k3-middle": {
    middle: "F4 A4 G4 A4 E4 D4 F4 C4 D4 Bb3 C4 A3 F3 A3 Bb3 G3 A3",
  },
  "kennan-k4-k3-below": {
    middle: "F4 E4 G4 D4 E4 - F4 - D4 Bb3 C4 A3 F3 - Bb3 C4 A3",
    lower: "F2 A2 E2 - G2 F2 A2 G2 Bb2 - A2 - Bb2 D3 C3 - F3",
  },
  "kennan-k6-k3-susp": {
    middle: "D4 - - E4 D4 - E4 - F#4 - E4 - A3 - B3 - G3 - F#3",
  },
  "kennan-k6-k3-conv2": {
    upper: "F#4 - A4 - G4 F#4 B4 - A4 B4 G4 - F#4 - G4 - E4 - D4",
    middle: "D4 F#4 E4 - D4 F#4 E4 - F#4 G4 E4 - A3 - B3 A3 G3 - F#3",
    lower: "D3 E3 C#3 E3 B2 - G2 B2 D3 - E3 C#3 D3 A2 G2 - A2 C#3 D3",
  },
  "kennan-k6-k3-conv3": {
    upper: "F#4 - - A4 - - G4 - - B4 - - A4 E4 F#4 G4 - - F#4 - - G4 - - E4 F#4 C#4 D4",
    middle: "D4 - - E4 - - D4 C#4 B3 E4 - - F#4 D4 C#4 E4 B3 C#4 A3 - - B3 G3 F#3 G3 F#3 A3 F#3",
    lower: "D3 C#3 F#3 C#3 B2 E3 B2 - - G2 F#2 B2 D3 - - E3 C#3 - D3 B2 A2 G2 - - A2 - - D3",
  },
  "kennan-k6-k3-conv4": {
    upper:
      "F#4 E4 A4 B4 A4 G4 F#4 E4 G4 - - - B4 - - - A4 - - - G4 - - - F#4 B4 G4 A4 G4 F#4 B4 F#4 E4 - - - D4",
    middle:
      "D4 - - - E4 - - - D4 - - - E4 F#4 G4 A4 F#4 C#4 D4 C#4 E4 D4 C#4 B3 A3 - - - B3 - - G3 G3 - F#3 A3 F#3",
    lower:
      "D3 F#3 E3 F#3 C#3 - - - B2 E3 D3 A2 G2 - - - D3 - - - E3 - - G3 D3 - - - G2 - - - A2 D3 C#3 B2 D3",
  },
  "kennan-k6-k3-middle": {
    middle: "D4 F#4 E4 F#4 D4 C#4 E4 G4 F#4 G4 E4 C#4 A3 G3 B3 F#3 G3 A3 F#3",
  },
  "kennan-k6-k3-below": {
    middle: "D4 F#4 E4 - D4 - E4 - F#4 G4 E4 C#4 A3 - B3 A3 G3 A3 F#3",
    lower: "D3 A2 C#3 A2 B2 A2 G2 B2 D3 - E3 - D3 A2 G2 F#2 A2 - D3",
  },
  "kennan-k7-k3-susp": {
    middle: "F4 - Eb4 - F4 - Eb4 G4 - F4 G4 - D4 - C4 - Eb4 - D4",
  },
  "kennan-k7-k3-conv2": {
    upper: "D5 F5 C5 - Bb4 - Eb5 F5 D5 Eb5 C5 G4 F4 Eb4 G4 - A4 - Bb4",
    middle: "F4 - Eb4 - F4 D4 Eb4 G4 F4 D4 G4 - D4 Bb3 C4 D4 Eb4 C4 D4",
    lower: "Bb2 A2 C3 Bb2 D3 - C3 - D3 - Eb3 - D3 - Eb3 - F3 - Bb3",
  },
  "kennan-k7-k3-conv3": {
    upper: "D5 - Eb5 C5 G4 A4 Bb4 - - Eb5 - - D5 F5 - C5 - - F4 - - G4 C5 Bb4 A4 Bb4 C5 Bb4",
    middle: "F4 D4 C4 Eb4 D4 - F4 - - Eb4 F4 G4 F4 - Eb4 G4 Eb4 F4 D4 Eb4 F4 C4 - - Eb4 D4 C4 D4",
    lower: "Bb2 - - C3 - - D3 A2 Bb2 C3 - - D3 - - Eb3 - - D3 - F3 Eb3 - - F3 - - Bb3",
  },
  "kennan-k7-k3-conv4": {
    upper:
      "D5 - - - C5 F5 D5 Eb5 Bb4 - - - Eb5 - - - D5 - - - C5 Bb4 A4 G4 F4 - - - G4 - - - A4 - - - Bb4",
    middle:
      "F4 C4 D4 C4 Eb4 C4 D4 C4 F4 C4 Eb4 D4 Eb4 G4 D4 C4 F4 - G4 D4 G4 - - - D4 C4 Bb3 A3 C4 Eb4 D4 Eb4 Eb4 - - - D4",
    lower:
      "Bb2 - - - C3 - - - D3 - - - C3 - - - D3 G3 - F3 Eb3 - - - D3 - - - Eb3 D3 - G3 F3 G3 A3 G3 Bb3",
  },
  "kennan-k7-k3-below": {
    middle: "F4 D4 Eb4 D4 F4 D4 Eb4 - F4 Eb4 G4 - D4 Eb4 C4 D4 Eb4 C4 D4",
    lower: "Bb2 - C3 - D3 - C3 Bb2 D3 - Eb3 F3 D3 C3 Eb3 - F3 - Bb3",
  },
  "kennan-k8-k3-susp": {
    middle: "E4 - - F4 D4 - C4 - Bb3 - C4 - D4 - F4 - E4 - F4 - G4 - D4 - G3 - A3",
  },
  "kennan-k8-k3-conv2": {
    upper: "C5 D5 A4 - G4 - F4 A4 Bb4 - A4 - D5 - C5 - Bb4 - A4 - Bb4 C5 G4 - E4 - F4",
    middle: "E4 - F4 C4 D4 - C4 - Bb3 A3 C4 - D4 C4 F4 G4 E4 G4 F4 E4 G4 - D4 - G3 - A3",
    lower: "C3 - D3 C3 Bb2 G2 A2 - G2 - A2 G2 Bb2 - A2 C3 G2 - A2 - G2 - Bb2 D3 C3 G2 F2",
  },
  "kennan-k8-k3-conv3": {
    upper:
      "C5 - - A4 - - G4 - - F4 G4 A4 Bb4 G4 - A4 Bb4 C5 D5 Bb4 - C5 - - Bb4 - - A4 G4 C5 Bb4 G4 F4 G4 - - E4 A4 G4 F4",
    middle:
      "E4 D4 G4 F4 E4 D4 D4 - - C4 - - Bb3 - - C4 A3 - D4 - F4 F4 E4 A4 E4 G4 A4 F4 - E4 G4 E4 F4 D4 Bb3 C4 G3 C4 Bb3 A3",
    lower:
      "C3 - - D3 - C3 Bb2 G2 F2 A2 - - G2 - F2 A2 - - Bb2 - - A2 - - G2 - C3 A2 - - G2 - - Bb2 - - C3 - - F2",
  },
  "kennan-k8-k3-conv4": {
    upper:
      "C5 - - - A4 - - - G4 - D4 E4 F4 - - - Bb4 G4 C5 D5 A4 - - - D5 Bb4 C5 Bb4 C5 G4 A4 G4 Bb4 F4 A4 G4 A4 D5 Bb4 C5 Bb4 - - - G4 - - - E4 D4 - G4 F4",
    middle:
      "E4 C4 D4 C4 F4 C4 D4 - D4 A3 Bb3 - C4 - - - Bb3 - - - C4 - - - D4 - - - F4 - - - E4 - - - F4 - - - G4 - - - D4 C4 Bb3 A3 G3 Bb3 C4 Bb3 A3",
    lower:
      "C3 - Bb2 - D3 E3 F3 C3 Bb2 - - - A2 G2 E2 F2 G2 - - - A2 Bb2 C3 D3 Bb2 - - - A2 - - - G2 F2 - Bb2 A2 - - - G2 A2 Bb2 C3 Bb2 - - - C3 - - - F2",
  },
  "kennan-k8-k3-middle": {
    middle: "E4 C4 F4 G4 D4 Bb3 C4 A3 Bb3 D4 C4 E4 D4 C4 F4 D4 E4 G4 F4 E4 G4 E4 D4 Bb3 G3 F3 A3",
  },
  "kennan-k8-k3-below": {
    middle: "E4 C4 F4 E4 D4 - C4 D4 Bb3 A3 C4 E4 D4 - F4 G4 E4 - F4 - G4 - D4 - G3 Bb3 A3",
    lower: "C3 - D3 - Bb2 C3 A2 - G2 - A2 - Bb2 D3 A2 - G2 C3 A2 Bb2 G2 A2 Bb2 A2 C3 - F2",
  },
  "kennan-k9-k3-susp": {
    middle: "Bb4 - A4 - - G4 Eb4 - D4 - G4 - A4 - G4 - A4 - D4 - Eb4 - C4 - Bb3",
  },
  "kennan-k9-k3-conv2": {
    upper: "D5 Bb4 C5 D5 Bb4 - A4 C5 G4 A4 Bb4 D5 Eb5 - D5 - C5 D5 Bb4 C5 A4 - F#4 - G4",
    middle: "Bb4 - A4 - G4 F4 Eb4 - D4 F#4 G4 - A4 - G4 - A4 - D4 - Eb4 D4 C4 - Bb3",
    lower: "G2 - A2 - Bb2 G2 C3 - Bb2 - G2 - C3 D3 Bb2 D3 A2 - Bb2 - C3 - D3 A2 G2",
  },
  "kennan-k9-k3-conv3": {
    upper:
      "D5 - - C5 A4 - Bb4 C5 D5 A4 - F#4 G4 - - Bb4 - - Eb5 D5 C5 D5 - - C5 D5 A4 Bb4 C5 D5 A4 - - F#4 - - G4",
    middle:
      "Bb4 A4 G4 A4 - - G4 - - Eb4 - - D4 - - G4 - - A4 - - G4 Bb4 C5 A4 - - D4 G4 F4 Eb4 - - C4 - - Bb3",
    lower:
      "G2 - Bb2 A2 D3 C3 Bb2 - A2 C3 A2 - Bb2 G2 A2 G2 Bb2 A2 C3 - - Bb2 - - A2 C3 D3 Bb2 - - C3 Eb3 F3 D3 C3 A2 G2",
  },
  "kennan-k9-k3-below": {
    middle: "Bb4 C5 A4 F#4 G4 D4 Eb4 F4 D4 - G4 F#4 A4 - G4 - A4 - D4 - Eb4 D4 C4 - Bb3",
    lower: "G2 - A2 - Bb2 - C3 Eb3 Bb2 C3 G2 - C3 Eb3 Bb2 C3 A2 G2 Bb2 D3 C3 - D3 A2 G2",
  },
  "kennan-k10-k3-susp": {
    middle: "E4 - D#4 - - C#4 A3 - B3 - A3 - F#3 - A3 - G#3",
  },
  "kennan-k10-k3-conv2": {
    upper: "G#4 A4 B4 C#5 A4 E4 D#4 - E4 G#4 A4 - C#4 - D#4 F#4 E4",
    middle: "E4 - D#4 - C#4 - A3 F#3 B3 - A3 - F#3 - A3 - G#3",
    lower: "E3 - G#3 - A3 - F#3 - G#3 D#3 C#3 G#2 A2 F#2 B2 D#3 E3",
  },
  "kennan-k10-k3-conv3": {
    upper: "G#4 - - B4 - - A4 - E4 D#4 - - E4 - - A4 - - C#4 - - D#4 - - E4",
    middle: "E4 F#4 G#4 D#4 C#4 B3 C#4 A3 B3 A3 - F#3 B3 - - A3 - - F#3 A3 B3 A3 F#3 B3 G#3",
    lower: "E3 - - G#3 - - A3 - - F#3 D#3 - G#3 D#3 E3 C#3 G#2 B2 A2 - - B2 - - E3",
  },
  "kennan-k10-k3-conv4": {
    upper:
      "G#4 A4 B4 C#5 B4 G#4 A4 G#4 A4 - - - D#4 - - - E4 - - G#4 A4 F#4 E4 F#4 C#4 - - - D#4 - - - E4",
    middle: "E4 - - - D#4 - - - C#4 A3 B3 A3 A3 - - - B3 - - - A3 - - - F#3 A3 G#3 A3 A3 - - - G#3",
    lower:
      "E3 A3 G#3 F#3 G#3 - F#3 - A3 - - - F#3 A3 E3 D#3 G#3 F#3 E3 F#3 C#3 - - - A2 - - - B2 E3 D#3 C#3 E3",
  },
  "kennan-k10-k3-middle": {
    middle: "E4 C#4 D#4 E4 C#4 B3 A3 G#3 B3 C#4 A3 B3 F#3 G#3 A3 F#3 G#3",
  },
  // chains of suspensions (Workbook p.49 B): ties only, found by brute force over the kept settings
  "kennan-k1-k3-chain": {
    upper: "E5 - D5 - C5 - G4 - A4 - F4 - G4 - B4 - C5",
    middle: "G4 - - F4 - E4 - D4 C4 - D4 - E4 - F4 - E4",
    lower: "C3 - B2 - C3 - B2 - A2 - D3 - C3 - G2 - C3",
  },
  "kennan-k2-k3-chain": {
    upper: "C5 - A4 - C5 - B4 - C5 - D5 - - C5 - B4 - G#4 A4",
    middle: "C4 - E4 - C4 - D4 - E4 - F4 - E4 - D4 - B3 - C4",
    lower: "A2 - C3 - E3 - D3 - C3 - B2 - C3 - D3 - E3 - A2",
  },
  "kennan-k3-k3-chain": {
    upper: "C5 - B4 - - D5 - C5 - B4 C5 - A4 - B4",
    middle: "F#4 - G4 - F#4 - E4 - G4 - A4 - F#4 - G4",
    lower: "D3 - G2 - B2 - C3 - E3 - A2 - D3 - G2",
  },
  "kennan-k4-k3-chain": {
    upper: "A4 - C5 - Bb4 - A4 - - G4 - F4 - D4 E4 - F4",
    middle: "F4 - G4 - E4 - F4 - D4 - C4 - F3 - Bb3 - A3",
    lower: "F2 - E2 - G2 - A2 - Bb2 - A2 - Bb2 - C3 - F3",
  },
  "kennan-k6-k3-chain": {
    upper: "F#4 - A4 - G4 - B4 - A4 - G4 - - F#4 - G4 - E4 D4",
    middle: "D4 - E4 - D4 - E4 - F#4 - E4 - A3 - B3 - G3 - F#3",
    lower: "D3 - C#3 - B2 - G2 - D3 - E3 - D3 - G2 - A2 - D3",
  },
  "kennan-k7-k3-chain": {
    upper: "D5 - C5 - Bb4 - Eb5 - D5 - C5 - F4 - G4 - A4 - Bb4",
    middle: "F4 - - Eb4 - F4 - Eb4 F4 - G4 - D4 - C4 - Eb4 - D4",
    lower: "Bb2 - C3 - D3 - C3 - D3 - Eb3 - D3 - Eb3 - F3 - Bb3",
  },
  "kennan-k8-k3-chain": {
    upper: "C5 - A4 - G4 - F4 - Bb4 - A4 - D5 - C5 - Bb4 - A4 - Bb4 - G4 - E4 - F4",
    middle: "E4 - F4 - D4 - - C4 - Bb3 - C4 D4 - F4 - E4 - F4 - G4 - D4 - G3 - A3",
    lower: "C3 - D3 - Bb2 - A2 - G2 - A2 - Bb2 - A2 - G2 - A2 - G2 - Bb2 - C3 - F2",
  },
  "kennan-k9-k3-chain": {
    upper: "D5 - - C5 - Bb4 - A4 G4 - Bb4 - Eb5 - D5 - C5 - Bb4 - A4 - F#4 - G4",
    middle: "Bb4 - A4 - G4 - Eb4 - D4 - G4 - A4 - G4 - A4 - D4 - Eb4 - C4 - Bb3",
    lower: "G2 - A2 - Bb2 - C3 - Bb2 - G2 - C3 - Bb2 - A2 - Bb2 - C3 - D3 - G2",
  },
};
