// "Show other solutions": valid, distinct, ranked by the textbooks' priorities (rulebook §4.1).
import { describe, expect, it } from "vitest";
import { STARTERS, starterScore, type Starter } from "../app/exercises";
import { parsePitch, pitchName } from "../music/pitch";
import { analyse } from "./analysis";
import { otherSolutions, preference, qualities, WEIGHTS } from "./solutions";
import { flatCorrective, withLine } from "./solver";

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
      "shape",
      "imperfect",
      "contrary",
      "noRepeats",
      "climax",
      "stepwise",
      "noDominant",
    ]);
    for (let i = 1; i < w.length; i++) expect(w[i]).toBe((w[i - 1] as number) / 2);
  });

  it("ranks by the musical-shape reading after the rules (Q69)", () => {
    const score = starterScore(cf1, "above");
    // both clean; the second climbs to its high point in the penultimate bar (worth another look)
    const good = line("D5 D5 C5 B4 D5 C5 E5 D5 C#5 D5");
    const late = line("A4 A4 B4 C5 B4 A4 B4 C5 E5 D5");
    expect(qualities(score, good).shape).toBeGreaterThan(qualities(score, late).shape);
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

describe("B-flat in the answers shown (Q11)", () => {
  const none = () => null;
  it("counts a B-flat as a correction only against an F", () => {
    const at = (s: string) => line(s);
    // B-natural would outline the tritone F4-B4 in a rising run
    expect(flatCorrective(at("F4 G4 A4 Bb4"), 3, none, false)).toBe(true);
    // ...or in a falling run down to F4
    expect(flatCorrective(at("C5 Bb4 A4 G4 F4"), 1, none, false)).toBe(true);
    // against a cantus F
    expect(flatCorrective(at("D5 Bb4 A4"), 1, () => parsePitch("F3"), false)).toBe(true);
    // no F anywhere in its motion: a colour, not a correction
    expect(flatCorrective(at("D5 C5 Bb4 A4 B4"), 2, none, false)).toBe(false);
    // a cantus that uses B-flat itself
    expect(flatCorrective(at("D5 C5 Bb4 A4"), 2, none, true)).toBe(true);
  });

  it("is undecided while the line runs on into empty slots", () => {
    expect(flatCorrective([...line("D5 C5 Bb4"), null], 2, () => null, false)).toBeNull();
  });

  it("never offers a B-flat that corrects nothing", { timeout: 120_000 }, () => {
    for (const st of STARTERS)
      for (const pos of ["above", "below"] as const) {
        const score = starterScore(st, pos);
        const cf = score.voices.find((v) => v.role === "cantus");
        const cfPitches = (cf?.events ?? []).flatMap((e) => (e.kind === "note" ? [e.pitch] : []));
        const hasFlat = cfPitches.some((p) => p.step === "B" && p.alter === -1);
        for (const s of otherSolutions(score, { count: 3 }))
          s.line.forEach((p, i) => {
            if (p.step === "B" && p.alter === -1)
              expect(
                flatCorrective(s.line, i, (x) => cfPitches[x] ?? null, hasFlat),
                `${st.id} ${pos}: ${s.line.map(pitchName).join(" ")}`,
              ).toBe(true);
          });
      }
  });
});
