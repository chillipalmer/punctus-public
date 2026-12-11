// "Show other solutions": valid, distinct, ranked by the textbooks' priorities (rulebook §4.1).
import { describe, expect, it } from "vitest";
import { STARTERS, starterScore, type Starter } from "../app/exercises";
import { LIBRARY } from "../library/cantus";
import { speciesExercise } from "../library/exercises";
import { PROFILES } from "./profiles";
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

describe("an answer for every library exercise (reliability pass)", () => {
  // fourth species below the low F cantus: the short searches find nothing, the longer one does
  it("finds one where the short searches miss it", { timeout: 60_000 }, () => {
    const e = LIBRARY.find((x) => x.id === "punctus-f1");
    expect(e).toBeDefined();
    const score = speciesExercise(e!, "below", 4);
    const answers = otherSolutions(score, { count: 5 });
    expect(answers.length).toBeGreaterThan(0);
    for (const a of answers)
      expect(
        analyse(withLine(score, a.line)).findings.filter((f) => f.severity === "error"),
      ).toEqual([]);
  });

  // every cantus, species, side and profile a student can choose: about 30 minutes (SLOW=1)
  it.runIf(process.env.SLOW)("in every species, side and profile", { timeout: 3_600_000 }, () => {
    const missing: string[] = [];
    for (const id of ["strict-fux-2v", "fux-literal", "renaissance-vocal", "salzer-schachter"]) {
      const ref = { id, version: PROFILES[id]?.version ?? "" };
      for (const e of LIBRARY)
        for (const pos of ["above", "below"] as const)
          for (const sp of [1, 2, 3, 4, 5] as const) {
            const score = { ...speciesExercise(e, pos, sp), profile: ref };
            const a = otherSolutions(score, { count: 1 })[0];
            const full = a && (a.score ?? withLine(score, a.line));
            const r = full && analyse(full);
            if (!r || r.findings.some((f) => f.severity === "error") || r.deferred.length)
              missing.push(`${id} ${e.id} ${pos} ${sp}`);
          }
    }
    expect(missing).toEqual([]);
  });
});

describe("other solutions after the student has written an answer", () => {
  // a cantus with few answers in fourth species below (found 2026-12-11): once the student's
  // line is one of them, every answer is within a few bars of it; the list shows them anyway
  it(
    "is never empty when the answers found are all close to the student's",
    { timeout: 120_000 },
    () => {
      const starter: Starter = {
        id: "few",
        name: "few answers",
        final: "E",
        cf: "E4 F4 G4 B4 C5 B4 A4 G4 E4 F4 E4",
        source: "Generated by Punctus",
      };
      const blank = speciesExercise(starter, "below", 4);
      const first = otherSolutions(blank, { count: 5 });
      expect(first.length).toBeGreaterThan(0);
      const mine = withLine(blank, (first[0] as (typeof first)[number]).line);
      expect(otherSolutions(mine, { count: 5 }).length).toBeGreaterThan(0);
    },
  );
});
