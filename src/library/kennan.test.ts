// The tonal stage's exercises (docs/rulebook-tonal.md §5): each side offered has a Kennan 1:1
// solution with no error or warning, found by the solver.
import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import { parsePitch } from "../music/pitch";
import { solve, withLine } from "../counterpoint/solver";
import { findCantus, KENNAN_OFFER, libraryFor, TONAL_LIBRARY } from "./cantus";
import {
  dividedAnswer,
  dividedOffered,
  KENNAN_BASES,
  KENNAN_DIVIDED_ANSWERS,
  floridAnswer,
  floridRatios,
  KENNAN_FLORID_ANSWERS,
  KENNAN_SYNC_ANSWERS,
  KENNAN_LIBRARY,
  KENNAN_SIDES,
  kennanExercise,
  oneToOneOffered,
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

  for (const e of KENNAN_OFFER.filter((x) => !x.chromatic))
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

describe("chromatic exercises (rulebook-tonal-chromatic.md §8)", () => {
  const chromatic = KENNAN_LIBRARY.filter((e) => e.chromatic);
  it("are the ten chromatic cantus, with 3:1 and 4:1 only where an answer is kept", () => {
    const ids = Array.from({ length: 10 }, (_, i) => `kennan-kc${i + 1}`);
    expect(chromatic.map((e) => e.id)).toEqual(ids);
    const side = (e: (typeof chromatic)[number]) => e.kennan?.[0] ?? "above";
    expect(chromatic.filter((e) => oneToOneOffered(e, side(e))).map((e) => e.id)).toEqual(
      ids.filter((id) => id !== "kennan-kc4"),
    );
    const with_ = (r: 2 | 3 | 4) =>
      chromatic.filter((e) => floridRatios(e, side(e)).includes(r)).map((e) => e.id);
    expect(with_(2)).toEqual(ids);
    expect(with_(3)).toEqual(["kennan-kc1", "kennan-kc2", "kennan-kc4", "kennan-kc5"]);
    expect(with_(4)).toEqual(["kennan-kc1"]);
  });
  for (const e of chromatic)
    for (const side of e.kennan ?? [])
      if (oneToOneOffered(e, side))
        it(`${e.id} ${side}: chromatic, and the kept 1:1 answer has no error or warning`, () => {
          const score = kennanExercise(e, side);
          expect(score.context?.chromatic).toBe(true);
          const line = floridAnswer(score);
          expect(line, score.id).not.toBeNull();
          const a = analyse(withLine(score, line ?? []));
          const bad = a.findings.filter((f) => f.severity === "error" || f.severity === "warning");
          expect(bad.map((f) => `${f.ruleId}@${f.bars[1]}`)).toEqual([]);
          expect(a.harmony?.some((x) => x?.includes("/"))).toBe(true);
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

describe("tonal divided activity (stage V)", () => {
  const stages = ["div2", "div3", "div4"] as const;
  const offered = KENNAN_LIBRARY.flatMap((e) =>
    (e.kennan ?? []).flatMap((side) =>
      stages.filter((st) => dividedOffered(e, side, st)).map((st) => [e, side, st] as const),
    ),
  );
  it("every kept answer belongs to an offered exercise", () => {
    expect(offered.length).toBe(Object.keys(KENNAN_DIVIDED_ANSWERS).length);
  });
  for (const [id, basis] of Object.entries(KENNAN_BASES))
    it(`${id}: the given basis is a 1:1 setting with no error or warning`, () => {
      const e = KENNAN_LIBRARY.find((x) => x.id === id);
      const side = e?.kennan?.[0];
      expect(e && side).toBeTruthy();
      if (!e || !side) return;
      const a = analyse(withLine(kennanExercise(e, side), basis.split(" ").map(parsePitch)));
      const bad = a.findings.filter((f) => f.severity === "error" || f.severity === "warning");
      expect(bad.map((f) => `${f.ruleId}@${f.bars[1]}`)).toEqual([]);
      expect(a.harmony?.every((x) => x !== null && x !== "?")).toBe(true);
      // the exercise starts from it, one note a beat in each voice
      expect(analyse(kennanExercise(e, side, "div2")).unsupported).toBeUndefined();
    });
  for (const [e, side, st] of offered)
    it(`${e.id} ${side} ${st}: the kept answer has no error or warning`, () => {
      const score = kennanExercise(e, side, st);
      expect(score.context?.species).toBe("mixed");
      const answer = dividedAnswer(score);
      expect(answer, score.id).not.toBeNull();
      const a = analyse(answer as NonNullable<typeof answer>);
      expect(a.unsupported).toBeUndefined();
      const bad = a.findings.filter((f) => f.severity === "error" || f.severity === "warning");
      expect(bad.map((f) => `${f.ruleId}@${f.bars[1]}`)).toEqual([]);
      expect(a.harmony?.every((x) => x !== null && x !== "?")).toBe(true);
    });
});
