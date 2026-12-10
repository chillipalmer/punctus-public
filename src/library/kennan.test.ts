// The tonal stage's exercises (docs/rulebook-tonal.md §5): each side offered has a Kennan 1:1
// solution with no error or warning, found by the solver.
import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import { solve } from "../counterpoint/solver";
import { findCantus, KENNAN_OFFER, libraryFor, TONAL_LIBRARY } from "./cantus";
import { KENNAN_LIBRARY, KENNAN_SIDES, kennanExercise } from "./kennan";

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
