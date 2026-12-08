import { describe, expect, it } from "vitest";
import { profileDifferences } from "./profileDiff";

describe("profile differences", () => {
  it("come from the profile data", () => {
    expect(profileDifferences("strict-fux-2v")).toEqual([]);
    expect(profileDifferences("renaissance-vocal")).toEqual([]);
    expect(profileDifferences("fux-literal")).toEqual([
      { kind: "rule", ruleId: "MEL.REPEAT.TRIPLE", from: "error", to: "warning" },
      { kind: "param", name: "closing_classes", from: "1, 8", to: "1, 5, 8" },
    ]);
    expect(profileDifferences("kennan-tonal-1to1")).toContainEqual(
      expect.objectContaining({ kind: "rule", ruleId: "CP1.PERFECT.CONSECUTIVE_CONTRARY" }),
    );
  });
});
