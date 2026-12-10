// The tonal stage's exercises (docs/rulebook-tonal.md §5): each side offered has a Kennan 1:1
// solution with no error or warning, found by the solver.
import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import { solve, withLine } from "../counterpoint/solver";
import { findCantus, KENNAN_OFFER, libraryFor, TONAL_LIBRARY } from "./cantus";
import {
  floridAnswer,
  floridRatios,
  KENNAN_FLORID_ANSWERS,
  KENNAN_SYNC_ANSWERS,
  KENNAN_LIBRARY,
  KENNAN_SIDES,
  kennanExercise,
  syncOffered,
} from "./kennan";

describe("tonal stage exercises", () => {
  it("are what the Kennan profile offers", () => {
    expect(libraryFor("kennan-tonal-1to1")).toEqual(KENNAN_OFFER);
    expect(KENNAN_OFFER.length).toBe(KENNAN_LIBRARY.length + Object.keys(KENNAN_SIDES).length);
    for (const id of Object.keys(KENNAN_SIDES))
      expect(
        TONAL_LIBRARY.some((e) => e.id === id),
        id,
      ).toBe(true);
    expect(findCantus("kennan-k1")?.metre).toBe("4/4");
  });

  it("open as tonal exercises with distinct ids", () => {
    const ids = new Set<string>();
    for (const e of KENNAN_OFFER)
      for (const side of e.kennan ?? []) {
        const score = kennanExercise(e, side);
        expect(score.frame.kind, e.id).toBe("key");
        expect(analyse(score).unsupported, e.id).toBeUndefined();
        ids.add(score.id);
      }
    expect(ids.size).toBe(KENNAN_OFFER.reduce((n, e) => n + (e.kennan?.length ?? 0), 0));
  });

  for (const e of KENNAN_OFFER)
    for (const side of e.kennan ?? [])
      it(`${e.id} has a clean solution ${side}`, () => {
        const r = solve({
          score: kennanExercise(e, side),
          limit: 1,
          avoid: ["error", "warning"],
          maxNodes: 150_000,
        });
        expect(r.outcome).toBe("solved");
      });
});

describe("tonal florid exercises (stages II and III)", () => {
  const offered = KENNAN_LIBRARY.flatMap((e) =>
    (e.kennan ?? []).flatMap((side) => floridRatios(e, side).map((r) => [e, side, r] as const)),
  );
  it("offer every ratio on most of the metred cantus", () => {
    expect(Object.keys(KENNAN_FLORID_ANSWERS).length).toBe(offered.length);
    for (const r of [2, 3, 4]) expect(offered.filter((x) => x[2] === r).length).toBeGreaterThan(5);
  });
  for (const [e, side, ratio] of offered)
    it(`${e.id} ${ratio}:1 ${side}: the kept answer has no error or warning`, () => {
      const score = kennanExercise(e, side, ratio);
      expect(score.context?.ratio).toEqual([ratio, 1]);
      expect(analyse(score).unsupported).toBeUndefined();
      const line = floridAnswer(score);
      expect(line, score.id).not.toBeNull();
      const a = analyse(withLine(score, line ?? []));
      const bad = a.findings.filter((f) => f.severity === "error" || f.severity === "warning");
      expect(bad.map((f) => `${f.ruleId}@${f.bars[1]}`)).toEqual([]);
      expect(a.harmony?.every((x) => x !== null && x !== "?")).toBe(true);
    });
});

describe("tonal fourth-species exercises (stage IV)", () => {
  const offered = KENNAN_LIBRARY.flatMap((e) =>
    (e.kennan ?? []).filter((side) => syncOffered(e, side)).map((side) => [e, side] as const),
  );
  it("are offered on most of the metred cantus", () => {
    expect(Object.keys(KENNAN_SYNC_ANSWERS).length).toBe(offered.length);
    expect(offered.length).toBeGreaterThan(5);
  });
  for (const [e, side] of offered)
    it(`${e.id} syncopated ${side}: the kept answer has no error or warning`, () => {
      const score = kennanExercise(e, side, "sync");
      expect(score.context?.species).toBe(4);
      expect(analyse(score).unsupported).toBeUndefined();
      const line = floridAnswer(score);
      expect(line, score.id).not.toBeNull();
      const a = analyse(withLine(score, line ?? []));
      const bad = a.findings.filter((f) => f.severity === "error" || f.severity === "warning");
      expect(bad.map((f) => `${f.ruleId}@${f.bars[1]}`)).toEqual([]);
      expect(a.harmony?.every((x) => x !== null && x !== "?")).toBe(true);
    });
});
