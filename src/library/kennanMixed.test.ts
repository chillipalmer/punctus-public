// The mixed-ratio florid stage in the library (rulebook-tonal-mixed.md §8): every exercise offered
// opens empty against its locked cantus and has a kept answer with no error or warning.
import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import { isFigures } from "../counterpoint/tonal/rhythmScore";
import { checkInvariants } from "../model/invariants";
import { KENNAN_LIBRARY, kennanExercise } from "./kennan";
import { KENNAN_MIXED_ANSWERS, mixedAnswer, mixedOffered } from "./kennanMixed";

const offered = KENNAN_LIBRARY.flatMap((e) =>
  (["above", "below"] as const).filter((s) => mixedOffered(e, s)).map((s) => [e, s] as const),
);

describe("mixed-ratio florid exercises", () => {
  it("offer every kept answer", () => {
    expect(offered.length).toBe(Object.keys(KENNAN_MIXED_ANSWERS).length);
    expect(offered.length).toBe(10);
  });
  it("does not call empty beats a stop", () => {
    const [e, side] = offered[0] as (typeof offered)[number];
    const ids = analyse(kennanExercise(e, side, "mixed")).findings.map((f) => f.ruleId);
    expect(ids).not.toContain("TNF.STALL");
  });
  for (const [e, side] of offered)
    it(`${e.id} ${side} opens empty and keeps a clean answer`, () => {
      const score = kennanExercise(e, side, "mixed");
      expect(isFigures(score)).toBe(true);
      expect(checkInvariants(score)).toEqual([]);
      const cp = score.voices.find((v) => v.role === "counterpoint");
      expect(cp?.events.every((x) => x.kind === "slot")).toBe(true);
      expect(analyse(score).unsupported).toBeUndefined();
      const answer = mixedAnswer(score);
      expect(answer).not.toBeNull();
      if (!answer) return;
      expect(checkInvariants(answer)).toEqual([]);
      const a = analyse(answer);
      expect(a.unsupported).toBeUndefined();
      expect(a.findings.filter((f) => f.severity === "error" || f.severity === "warning")).toEqual(
        [],
      );
      expect(a.harmony?.every((x) => x !== null && x !== "?")).toBe(true);
    });
});
