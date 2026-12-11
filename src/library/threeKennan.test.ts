import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import { explain } from "../feedback/explanations";
import { KENNAN3_ANSWERS } from "./threeKennanAnswers";
import {
  k3Id,
  K3_STAGES,
  kennan3Answer,
  kennan3Cantus,
  kennan3Exercise,
  kennan3Stages,
} from "./threeKennan";

describe("Kennan's later three-voice exercises", () => {
  const offered = kennan3Cantus().flatMap((c) =>
    kennan3Stages(c.id).map((st) => [c.id, st] as const),
  );

  it("offers an exercise of every kind", () => {
    for (const st of K3_STAGES)
      expect(
        offered.some(([, s]) => s === st),
        st,
      ).toBe(true);
    expect(Object.keys(KENNAN3_ANSWERS).length).toBe(offered.length);
  });

  for (const [cid, st] of offered)
    it(`${k3Id(cid, st)}: opens, and its kept answer is clean`, () => {
      const score = kennan3Exercise(cid, st);
      expect(score).not.toBeNull();
      if (!score) return;
      const open = analyse(score);
      expect(open.unsupported).toBeUndefined();
      for (const f of open.findings) expect(explain(score, f).text).not.toBe(f.ruleId);
      const answer = kennan3Answer(score);
      expect(answer).not.toBeNull();
      if (!answer) return;
      const a = analyse(answer);
      const bad = a.findings.filter((f) => f.severity === "error" || f.severity === "warning");
      expect(bad.map((f) => `${f.ruleId} ${f.bars.join("-")}`)).toEqual([]);
      expect(a.harmony?.every((h) => h !== null && h !== "?")).toBe(true);
      // the voices given stay as given
      score.voices.forEach((v, i) => {
        if (!v.editable) expect(answer.voices[i]?.events).toEqual(v.events);
      });
    });
});
