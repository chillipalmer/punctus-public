import { describe, expect, it } from "vitest";
import { cantusFixtures, engine, engineCantus, firstSpecies } from "../../tests/support/oracle";
import { analyse } from "../counterpoint/analysis";
import { RULES } from "../counterpoint/rules";
import { cantusFixtureToScore, fixtureToScore } from "../model/fixtureLoader";
import { EXPLANATIONS, explain } from "./explanations";
import { countsText, markerRows, noteMarks, pending, summarise } from "./feedback";

describe("explanations", () => {
  it("cover every rule, each with at least one source", () => {
    for (const r of RULES) {
      const ex = EXPLANATIONS[r.id];
      expect(ex, r.id).toBeDefined();
      expect(ex?.sources.length, r.id).toBeGreaterThan(0);
      expect(ex?.why.length, r.id).toBeGreaterThan(20);
    }
    expect(Object.keys(EXPLANATIONS).sort()).toEqual(RULES.map((r) => r.id).sort());
  });

  it("read naturally for every finding in every fixture", () => {
    const check = (
      score: ReturnType<typeof fixtureToScore>,
      findings: ReturnType<typeof analyse>["findings"],
    ) => {
      for (const f of findings) {
        const { title, text } = explain(score, f);
        expect(title, f.id).not.toBe(f.ruleId);
        expect(text, f.id).not.toMatch(
          /undefined|\bNaN\b|missing|unknown|an empty bar|\b[aA] [aeio]/,
        );
        expect(text.length, f.id).toBeGreaterThan(15);
      }
    };
    for (const fx of firstSpecies) check(fixtureToScore(fx), engine(fx).result.findings);
    for (const fx of cantusFixtures)
      check(cantusFixtureToScore(fx), engineCantus(fx).result.findings);
  });

  it("explains the parallel fifths of the brief's example (AC2)", () => {
    const fx = firstSpecies.find((f) => f.id === "F01-PAR5-BRIEF");
    if (!fx) throw new Error("F01 missing");
    const score = fixtureToScore(fx);
    const f = analyse(score).findings.find((x) => x.ruleId === "CP1.PERFECT.SIMILAR");
    if (!f) throw new Error("no finding");
    expect(explain(score, f).text).toContain("from a perfect fifth to a perfect fifth");
  });
});

describe("feedback presentation", () => {
  const byId = (id: string) => {
    const fx = firstSpecies.find((f) => f.id === id);
    if (!fx) throw new Error(id);
    const score = fixtureToScore(fx);
    return { score, analysis: analyse(score) };
  };

  it("calls a complete exercise with only suggestions correct (AC9)", () => {
    const { score, analysis } = byId("O3-ABOVE-VALID-BUT-PARALLEL");
    const s = summarise(score, analysis);
    expect(s.complete).toBe(true);
    expect(s.correct).toBe(true);
    expect(s.counts.suggestion).toBe(1);
    expect(countsText(s.counts)).toBe("1 suggestion");
  });

  it("is not correct while bars are empty, and lists what waits (AC10)", () => {
    const { score, analysis } = byId("O8-INCOMPLETE-LOCAL-ERROR");
    const s = summarise(score, analysis);
    expect(s.complete).toBe(false);
    expect(s.emptyBars).toBe(8);
    expect(s.correct).toBe(false);
    const p = pending(analysis);
    expect(p.map((g) => g.needs)).toEqual([
      "the last bar",
      "the last two bars",
      "the complete counterpoint",
    ]);
    expect(p[1]?.what).toBe("the cadence");
  });

  it("packs markers so no two in a row overlap", () => {
    for (const fx of firstSpecies) {
      const findings = engine(fx).result.findings;
      const rows = markerRows(findings);
      for (const a of findings)
        for (const b of findings) {
          if (a === b || rows.get(a.id) !== rows.get(b.id)) continue;
          expect(a.bars[1] < b.bars[0] || b.bars[1] < a.bars[0], `${fx.id} ${a.id} ${b.id}`).toBe(
            true,
          );
        }
    }
  });

  it("rings the notes of local findings with their worst severity", () => {
    const { analysis } = byId("F01-PAR5-BRIEF");
    const marks = noteMarks(analysis.findings);
    expect([...marks.values()]).toContain("error");
    // info findings never ring a note
    const infoOnly = byId("X-FUX-FIG5");
    expect(noteMarks(infoOnly.analysis.findings.filter((f) => f.severity === "info")).size).toBe(0);
  });
});
