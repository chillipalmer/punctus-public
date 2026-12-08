// "Find the frame" (Unit 9): every question's answers are the frame reading's, and every
// wrong option is explained.
import { describe, expect, it } from "vitest";
import { frameCandidates, makeFrameQuestions, twoBars } from "./frameDrill";
import { LESSONS } from "./content";
import { MODELS, modelScore } from "../library/models";

const specs = LESSONS.flatMap((l) => l.drills.filter((d) => d.kind === "frame"));

describe("find the frame", () => {
  it("draws on bars of every florid species of Fux", () => {
    const c = frameCandidates();
    for (const sp of [2, 3, 4, 5])
      expect(c.filter((x) => x.model.species === sp).length).toBeGreaterThan(20);
  });

  it("asks the set size, from the species the drill names, with the frame among the options", () => {
    expect(specs.length).toBe(2);
    for (const spec of specs)
      for (const seed of [1, 2, 3, 42, 2026]) {
        const qs = makeFrameQuestions(spec, seed);
        expect(qs.length).toBe(spec.questions);
        for (const q of qs) {
          expect(q.options).toContain(q.answer);
          expect(q.accepted).toContain(q.answer);
          expect(new Set(q.options).size).toBe(q.options.length);
          expect(q.options.some((o) => !q.accepted.includes(o))).toBe(true);
          for (const o of q.options)
            if (!q.accepted.includes(o)) expect(q.why[o], `${q.source} ${o}`).toBeTruthy();
          expect(spec.species).toContain(q.species);
          expect(
            q.score.voices.every((v) => v.events.every((e) => e.onset.n / e.onset.d < 2)),
          ).toBe(true);
        }
      }
  });

  it("is the same set for the same seed", () => {
    const spec = specs[0];
    if (!spec) throw new Error("no frame drill");
    expect(makeFrameQuestions(spec, 7).map((q) => q.source)).toEqual(
      makeFrameQuestions(spec, 7).map((q) => q.source),
    );
  });

  it("cuts two bars out of a figure without a tie into nothing", () => {
    const m = MODELS.find((x) => x.species === 4);
    if (!m) throw new Error("no fourth-species figure");
    const s = twoBars(modelScore(m), 2);
    for (const v of s.voices) {
      const last = v.events[v.events.length - 1];
      expect(last?.kind === "note" && last.tieToNext).toBe(false);
      expect(v.events[0]?.onset.n).toBe(0);
    }
  });
});
