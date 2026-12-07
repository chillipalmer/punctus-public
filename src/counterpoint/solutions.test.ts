// "Show other solutions": valid, distinct, ranked by the textbooks' priorities (rulebook §4.1).
import { describe, expect, it } from "vitest";
import { STARTERS, starterScore, type Starter } from "../app/exercises";
import { parsePitch, pitchName } from "../music/pitch";
import { analyse } from "./analysis";
import { otherSolutions, preference, qualities, WEIGHTS } from "./solutions";
import { withLine } from "./solver";

const cf1 = STARTERS.find((s) => s.id === "cf1") as Starter;
const line = (s: string) => s.split(" ").map(parsePitch);

describe("other solutions", () => {
  it("are valid, distinct by note name, and in preference order", { timeout: 30_000 }, () => {
    const score = starterScore(cf1, "above");
    const found = otherSolutions(score);
    expect(found).toHaveLength(5);
    for (const s of found)
      expect(
        analyse(withLine(score, s.line)).findings.filter((f) => f.severity === "error"),
      ).toEqual([]);
    const names = found.map((s) => s.line.map((p) => `${p.step}${p.alter}`));
    for (let a = 0; a < names.length; a++)
      for (let b = a + 1; b < names.length; b++)
        expect(
          (names[a] as string[]).filter((x, i) => x !== (names[b] as string[])[i]).length,
        ).toBeGreaterThanOrEqual(3);
    const prefs = found.map((s) => s.preference);
    expect(prefs).toEqual([...prefs].sort((x, y) => y - x));
  });

  it("weighs the priorities in the documented order, each half the one before", () => {
    const w = Object.values(WEIGHTS);
    expect(Object.keys(WEIGHTS)).toEqual([
      "clean",
      "imperfect",
      "contrary",
      "noRepeats",
      "climax",
      "stepwise",
      "noDominant",
    ]);
    for (let i = 1; i < w.length; i++) expect(w[i]).toBe((w[i - 1] as number) / 2);
  });

  it("prefers thirds and sixths to fifths and octaves, all else equal-ish", () => {
    const score = starterScore(cf1, "above");
    // two answers from the reference checker's clean set; the first has more imperfect consonances
    const a = line("D5 D5 C5 B4 D5 C5 E5 D5 C#5 D5");
    const b = line("A4 A4 B4 B4 D5 C5 G5 D5 C#5 D5");
    expect(qualities(score, a).imperfect).toBeGreaterThan(qualities(score, b).imperfect);
    expect(preference(score, a)).toBeGreaterThan(preference(score, b));
    expect(a.map(pitchName)).toHaveLength(10);
  });
});
