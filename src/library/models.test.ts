// Fux's own counterpoints shown as model solutions (cantus-sources.md §3B).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import { deadEnd } from "../counterpoint/corrections";
import { resolveProfile } from "../counterpoint/profiles";
import { counterpointLine, withLine } from "../counterpoint/solver";
import { LIBRARY } from "./cantus";
import { counterpointExercise } from "./exercises";
import { MODELS, modelCitation, modelScore, modelsFor } from "./models";

interface Fx {
  id: string;
  final: string;
  cfPosition: string;
  cf: string;
  cpt: string;
}
const FIXTURES = new Map(
  ["first", "second", "third", "fourth", "fifth"].flatMap((s, i) =>
    (
      JSON.parse(readFileSync(`fixtures/${s}-species.json`, "utf8")) as { fixtures: Fx[] }
    ).fixtures.map((f) => [f.id, { ...f, species: i + 1 }] as const),
  ),
);

describe("historical model solutions", () => {
  it("are Fux's figures for every mode and species he wrote them in", () => {
    expect(MODELS.length).toBe(45);
    expect(new Set(MODELS.map((m) => m.id)).size).toBe(MODELS.length);
    for (const sp of [1, 2, 3, 4, 5]) expect(MODELS.some((m) => m.species === sp)).toBe(true);
  });

  it.each(MODELS.map((m) => [m.id, m] as const))("%s matches its fixture", (_id, m) => {
    const f = FIXTURES.get(m.id);
    expect(f, `no fixture ${m.id}`).toBeDefined();
    expect({
      final: m.final,
      cf: m.cf,
      cpt: m.cpt,
      species: m.species,
      cfPosition: m.position === "above" ? "lower" : "upper",
    }).toEqual({
      final: f?.final,
      cf: f?.cf,
      cpt: f?.cpt,
      species: f?.species,
      cfPosition: f?.cfPosition,
    });
  });

  it.each(MODELS.map((m) => [m.id, m] as const))(
    "%s sits on a library cantus and raises no error in fux-literal",
    (_id, m) => {
      const cantus = LIBRARY.find((e) => e.id === m.cantusId);
      expect(cantus?.cf).toBe(m.cf);
      const score = modelScore(m);
      expect(score.context?.species ?? 1).toBe(m.species);
      expect(score.context?.provenance.sourceCitation).toBe(modelCitation(m));
      const errors = analyse({ ...score, profile: { id: "fux-literal", version: "1.1.0" } })
        .findings.filter((f) => f.severity === "error")
        .map((f) => `${f.ruleId} bar ${f.bars[0]}`);
      expect(errors).toEqual([]);
    },
  );

  it("are found for the exercise they belong to", () => {
    const d = LIBRARY.find((e) => e.id === "fux-d");
    expect(d).toBeDefined();
    expect(modelsFor("fux-d", 3, "above").map((m) => m.figure)).toEqual(["Fig.55"]);
    expect(modelsFor("fux-d", 1, "below").map((m) => m.figure)).toEqual(["Fig.6", "task 12"]);
    expect(modelsFor("fux-g", 3, "above")).toEqual([]);
    expect(modelsFor("cf1", 1, "above")).toEqual([]);
    // the exercise and the model put the cantus in the same voice
    const ex = counterpointExercise(d!, "above");
    const model = modelScore(modelsFor("fux-d", 1, "above")[0]!);
    expect(model.voices.map((v) => v.role)).toEqual(ex.voices.map((v) => v.role));
  });

  it("each exercise has at most one model", () => {
    const keys = MODELS.map((m) => `${m.cantusId} ${m.species} ${m.position}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  // reliability pass (2026-12-08): a student copying Fux's figure from the start is never told
  // that the notes so far break no rule but lead nowhere, nor shown an error he does not raise
  it.each(MODELS.map((m) => [m.id, m] as const))(
    "%s entered from the start: no error and no dead end on the way",
    { timeout: 60_000 },
    (_id, m) => {
      const ref = { id: "fux-literal", version: "1.1.0" };
      const profile = resolveProfile(ref);
      const score = { ...modelScore(m), profile: ref };
      const line = counterpointLine(score);
      for (let k = 1; k < line.length; k++) {
        const part = withLine(
          score,
          line.map((p, i) => (i < k ? p : null)),
        );
        const errors = analyse(part, { profile }).findings.filter((f) => f.severity === "error");
        expect(
          errors.map((f) => `${f.ruleId} bar ${f.bars[0]}`),
          `${k} notes`,
        ).toEqual([]);
        if (k % 3 === 1) expect(deadEnd(part, { profile }), `${k} notes`).toBeNull();
      }
    },
  );
});
