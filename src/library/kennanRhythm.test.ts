// Freer rhythm in the library (rulebook-tonal-rhythm.md §8): every exercise offered opens, starts
// empty against its locked cantus, and has a kept answer with no error or warning.
import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import { isRhythm } from "../counterpoint/tonal/rhythmScore";
import { checkInvariants } from "../model/invariants";
import { libraryFor } from "./cantus";
import { floridRatios, kennanExercise, oneToOneOffered } from "./kennan";
import {
  KENNAN_RHYTHM_ANSWERS,
  KENNAN_RHYTHM_LIBRARY,
  rhythmAnswer,
  rhythmRatios,
  rhythmTokens,
} from "./kennanRhythm";

const offered = KENNAN_RHYTHM_LIBRARY.flatMap((e) =>
  (e.kennan ?? []).flatMap((side) => rhythmRatios(e, side).map((r) => [e, side, r] as const)),
);

describe("freer rhythm exercises", () => {
  it("are offered by the Kennan profile in the florid stages only", () => {
    const lib = libraryFor("kennan-tonal-1to1");
    for (const e of KENNAN_RHYTHM_LIBRARY) {
      expect(lib).toContain(e);
      const side = e.kennan?.[0] ?? "above";
      expect(oneToOneOffered(e, side)).toBe(false);
      expect(floridRatios(e, side)).toEqual(rhythmRatios(e, side));
    }
    expect(offered.length).toBe(Object.keys(KENNAN_RHYTHM_ANSWERS).length);
  });
  it("writes a cantus in its values on the pulse grid", () => {
    expect(rhythmTokens("E4:2 D4 C4 | C4:3/2 D4:1/2 | C4:4", 2)).toBe(
      "E4 - - - D4 - C4 - | C4 - - D4 | C4",
    );
    expect(rhythmTokens("C5 A4:2/3 B4:1/3 | A4:4", 3)).toBe("C5 - - A4 - B4 | A4");
  });
  for (const [e, side, r] of offered)
    it(`${e.id} ${side} ${r}:1 opens empty and keeps a clean answer`, () => {
      const score = kennanExercise(e, side, r);
      expect(isRhythm(score)).toBe(true);
      expect(checkInvariants(score)).toEqual([]);
      const cp = score.voices.find((v) => v.role === "counterpoint");
      expect(cp?.events.every((x) => x.kind === "slot")).toBe(true);
      expect(analyse(score).unsupported).toBeUndefined();
      const answer = rhythmAnswer(score);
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
