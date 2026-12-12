// Reduce to the basis (rulebook-tonal-drills.md §2): the shared fixtures, against
// tools/tdr_reference.py.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parsePitch, pitchName } from "../../music/pitch";
import { tonalFixtureToScore } from "../../model/tonalLoader";
import type { Score } from "../../model/types";
import { analyse } from "../analysis";
import type { PassageConstraint } from "../link";
import { resolveProfile } from "../profiles";
import { readBasis, type BasisStage } from "./basis";

interface ReduceFx {
  id: string;
  description: string;
  stage: BasisStage;
  key: string;
  metre: string;
  cfPosition: "lower" | "upper";
  cf: string;
  cpt: string;
  shown: string;
  accepted: string;
  analysis: string;
  hidden: string[];
  answers: { basis: string; expect: string[] }[];
}
const data = JSON.parse(readFileSync("fixtures/tonal-drills.json", "utf8")) as {
  reduce: ReduceFx[];
};
const profile = resolveProfile({ id: "kennan-tonal-1to1", version: "" });

/** The reduce exercise with the student's basis written in (one note a beat, "_" for none). */
function exercise(f: ReduceFx, basis: string, pins?: string): Score {
  const sizes = f.cf.split("|").map((b) => b.trim().split(/\s+/).length);
  const notes = basis.split(/\s+/);
  const bars: string[] = [];
  let k = 0;
  for (const n of sizes) {
    bars.push(notes.slice(k, k + n).join(" "));
    k += n;
  }
  const s = tonalFixtureToScore({
    id: f.id,
    description: f.description,
    key: f.key,
    metre: f.metre,
    cfPosition: f.cfPosition,
    cf: f.cf,
    cpt: bars.join(" | "),
    ...(pins ? { harmony: pins } : {}),
  });
  const c: PassageConstraint = {
    id: "link.passage",
    params: {
      species: f.stage === "sync" ? 4 : f.stage === 4 ? 3 : 2,
      cpt: f.cpt,
      origin: f.id,
      tonal: {
        stage: f.stage,
        cantus: "fixture",
        side: f.cfPosition === "upper" ? "below" : "above",
      },
    },
  };
  const ctx = s.context as NonNullable<Score["context"]>;
  return {
    ...s,
    context: {
      ...ctx,
      instructions: { ...ctx.instructions, text: "", lessonConstraints: [c] },
    },
  };
}

describe("reduce to the basis (fixtures/tonal-drills.json)", () => {
  for (const f of data.reduce)
    describe(`${f.id}: ${f.description}`, () => {
      it("reads the basis as the reference does", () => {
        const rows = readBasis(
          exercise(f, f.shown),
          f.stage,
          f.cpt.split(/\s+/).map(parsePitch),
          profile,
        );
        expect(rows).not.toBeNull();
        expect(rows?.map((b) => pitchName(b.shown)).join(" ")).toBe(f.shown);
        expect(rows?.map((b) => b.accepted.map(pitchName).join(" ")).join(" | ")).toBe(f.accepted);
        expect(rows?.map((b) => b.label).join(" ")).toBe(f.analysis);
      });
      it("shows what the basis hides, as notes", () => {
        const a = analyse(exercise(f, f.shown));
        const hid = a.findings
          .filter((x) => x.severity === "info")
          .map((x) => `${x.ruleId}@${x.bars[0]}`);
        expect(hid.sort()).toEqual([...f.hidden].sort());
        expect(a.harmony).toEqual(f.analysis.split(" "));
      });
      for (const ans of f.answers)
        it(`judges ${ans.basis}`, () => {
          const a = analyse(exercise(f, ans.basis));
          const got = a.findings
            .filter((x) => x.ruleId === "DR.REDUCE.BASIS_NOTE")
            .map((x) => `${x.case}@${x.bars[0]}`);
          // "missing" is the reference's word for a beat not written: the app waits for it
          expect(got.sort()).toEqual(ans.expect.filter((e) => !e.startsWith("missing")).sort());
          expect(
            a.findings.filter((x) => x.severity !== "info" && !x.ruleId.startsWith("DR.")),
          ).toEqual([]);
        });
      it("checks chord symbols against the passage", () => {
        const right = analyse(exercise(f, f.shown, f.analysis));
        expect(right.findings.filter((x) => x.ruleId === "DR.REDUCE.CHORD")).toEqual([]);
        // on each beat, a numeral none of the beat's readings has is marked
        const rows = readBasis(
          exercise(f, f.shown),
          f.stage,
          f.cpt.split(/\s+/).map(parsePitch),
          profile,
        );
        const names = ["I", "ii", "iii", "IV", "V", "vi", "i", "III", "iv", "VI"];
        const wrong = (rows ?? []).map(
          (b) => names.find((x) => !b.options.some((o) => o.reading.chord.name === x)) ?? "_",
        );
        const w = analyse(exercise(f, f.shown, wrong.join(" ")));
        expect(w.findings.filter((x) => x.ruleId === "DR.REDUCE.CHORD").length).toBe(
          wrong.filter((x) => x !== "_").length,
        );
      });
    });
});
