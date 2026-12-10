import { describe, expect, it } from "vitest";
import { profileDifferences } from "./profileDiff";

describe("profile differences", () => {
  it("come from the profile data", () => {
    expect(profileDifferences("strict-fux-2v")).toEqual([]);
    expect(profileDifferences("renaissance-vocal")).toEqual([
      { kind: "rule", ruleId: "CP1.SPACING.TWELFTH", from: "off", to: "warning" },
      { kind: "param", name: "opening_unison_leap", from: "false", to: "true" },
      { kind: "param", name: "phrygian_fifth_close", from: "false", to: "true" },
    ]);
    expect(profileDifferences("fux-literal")).toEqual([
      { kind: "rule", ruleId: "MEL.REPEAT.TRIPLE", from: "error", to: "warning" },
      { kind: "param", name: "closing_classes", from: "1, 8", to: "1, 5, 8" },
    ]);
    expect(profileDifferences("salzer-schachter")).toEqual([
      { kind: "rule", ruleId: "CP1.OVERLAP", from: "suggestion", to: "warning" },
      { kind: "rule", ruleId: "CP1.PERFECT.CONSECUTIVE_CONTRARY", from: "off", to: "error" },
      { kind: "param", name: "crossing_suggest_bars", from: "4", to: "0" },
      { kind: "param", name: "major_sixth_up", from: "error", to: "off" },
      { kind: "param", name: "opening_unison_leap", from: "false", to: "true" },
    ]);
    expect(profileDifferences("kennan-tonal-1to1")).toContainEqual(
      expect.objectContaining({ kind: "rule", ruleId: "CP1.PERFECT.CONSECUTIVE_CONTRARY" }),
    );
  });
});
