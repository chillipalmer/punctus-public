// Three-voice exercises (library/three.ts): every offered exercise can be solved, Punctus's kept
// answers and Fux's figures are clean, and the solver finds answers of its own.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import { solveThree, withAnswer } from "../counterpoint/three/solve";
import { midi, parsePitch } from "../music/pitch";
import type { Score } from "../model/types";
import { findCantus, libraryFor } from "./cantus";
import { THREE_MODELS, modelScore } from "./models";
import {
  THREE_ANSWERS,
  threeAnswer,
  threeId,
  threeOffered,
  threeParts,
  threeVoiceExercise,
} from "./three";

const bad = (s: Score) =>
  analyse(s)
    .findings.filter((f) => f.severity === "error" || f.severity === "warning")
    .map((f) => `${f.ruleId}@${f.bars[0]}`);
const under = (s: Score, id: string): Score => ({ ...s, profile: { id, version: "" } });

const PROFILES = ["fux-literal", "strict-fux-2v", "kennan-tonal-1to1"];

describe("three-voice exercises", () => {
  it("are offered only where they can be solved", () => {
    let offered = 0;
    for (const profile of PROFILES)
      for (const e of libraryFor(profile))
        for (const part of threeOffered(e, profile)) {
          offered++;
          const id = threeId(e.id, part);
          expect(
            THREE_ANSWERS[id] !== undefined ||
              THREE_MODELS.some((m) => m.cantusId === e.id && m.three?.cf === part),
            id,
          ).toBe(true);
        }
    expect(offered).toBeGreaterThan(90);
  });

  it("keep answers free of errors and warnings", () => {
    for (const id of Object.keys(THREE_ANSWERS)) {
      const [cantusId, part] = id.split("-3v-") as [string, "upper" | "middle" | "lower"];
      const e = findCantus(cantusId);
      expect(e, id).toBeDefined();
      if (!e) continue;
      const tonal = e.style === "tonal";
      const profile = tonal ? "kennan-tonal-1to1" : "fux-literal";
      expect(threeParts(e, profile), id).toContain(part);
      const ex = threeVoiceExercise(e, part, profile);
      const answer = threeAnswer(ex);
      expect(answer, id).not.toBeNull();
      expect(bad(answer as Score), id).toEqual([]);
      // the cantus is the exercise's own
      const cf = (answer as Score).voices.find((v) => v.role === "cantus");
      expect(
        cf?.events.every((x) => x.kind === "note" && x.locked),
        id,
      ).toBe(true);
    }
  });

  it("place each cantus inside its part", () => {
    for (const id of ["fux-d", "fux-f", "fux-a"]) {
      const e = findCantus(id);
      if (!e) throw new Error(id);
      const ex = threeVoiceExercise(e, "lower", "fux-literal");
      const cf = ex.voices[2]?.events.map((x) => (x.kind === "note" ? midi(x.pitch) : 0)) ?? [];
      expect(Math.max(...cf)).toBeLessThanOrEqual(midi(parsePitch("C4")));
      expect(Math.min(...cf)).toBeGreaterThanOrEqual(midi(parsePitch("E2")));
    }
  });
});

describe("Fux's three-voice figures as models", () => {
  const fixtures = (
    JSON.parse(readFileSync("fixtures/three-voice-first.json", "utf8")) as {
      fixtures: { id: string; voices: Record<string, string>; cf: string }[];
    }
  ).fixtures;
  for (const m of THREE_MODELS)
    it(`${m.id} matches its fixture and raises no error or warning in fux-literal`, () => {
      const f = fixtures.find((x) => x.id === m.id);
      expect(f).toBeDefined();
      expect(m.three).toEqual({ cf: f?.cf, ...f?.voices });
      const score = modelScore(m);
      expect(bad(under(score, "fux-literal"))).toEqual([]);
      // the library cantus, up to its octave
      const lib = findCantus(m.cantusId)
        ?.cf.split(" ")
        .map((x) => midi(parsePitch(x)) % 12);
      expect(m.cf.split(" ").map((x) => midi(parsePitch(x)) % 12)).toEqual(lib);
    });
});

describe("the three-voice solver", () => {
  it("writes clean answers of its own, modal and tonal", () => {
    for (const [id, part, profile] of [
      ["fux-d", "middle", "strict-fux-2v"],
      ["fux-a", "upper", "fux-literal"],
      ["kennan-k2", "lower", "kennan-tonal-1to1"],
    ] as const) {
      const e = findCantus(id);
      if (!e) throw new Error(id);
      const ex = threeVoiceExercise(e, part, profile);
      const found = solveThree(ex, { count: 2, seed: 7 });
      expect(found.length, id).toBe(2);
      for (const a of found) expect(bad(withAnswer(ex, a)), id).toEqual([]);
    }
  });
});
