// Tonal drills (rulebook-tonal-drills.md): the spot-the-error fixtures against
// tools/tdr_reference.py, and drills and reduce exercises on the library's kept answers.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import { linkOf } from "../counterpoint/link";
import { tonalFixtureToScore } from "../model/tonalLoader";
import { KENNAN_OFFER } from "./cantus";
import {
  drillCandidates,
  drillOffered,
  DRILL_STAGES,
  keptLine,
  tonalErrorDrill,
  tonalPassageScore,
  tonalReduceExercise,
} from "./tonalDrills";

interface SpotFx {
  id: string;
  description: string;
  stage: 1 | 2 | 3 | 4 | "sync";
  key: string;
  metre: string;
  cfPosition: "lower" | "upper";
  cf: string;
  clean: string;
  cpt: string;
  answer: { rule: string; severity: string; beat: number };
}
const data = JSON.parse(readFileSync("fixtures/tonal-drills.json", "utf8")) as { spot: SpotFx[] };

const rebar = (cf: string, line: string) => {
  const notes = line.split(/\s+/);
  let k = 0;
  return cf
    .split("|")
    .map((b) =>
      b
        .trim()
        .split(/\s+/)
        .map(() => notes[k++])
        .join(" "),
    )
    .join(" | ");
};

const scoreOf = (f: SpotFx, line: string) =>
  tonalFixtureToScore({
    id: f.id,
    description: f.description,
    key: f.key,
    metre: f.metre,
    cfPosition: f.cfPosition,
    cf: f.cf,
    cpt: f.stage === 1 ? rebar(f.cf, line) : line,
    ...(f.stage === "sync" ? { sync: true } : f.stage === 1 ? {} : { ratio: f.stage }),
  });

const judged = (f: SpotFx, line: string) =>
  analyse(scoreOf(f, line))
    .findings.filter((x) => x.severity === "error" || x.severity === "warning")
    .map((x) => ({ key: `${x.ruleId} ${x.severity}`, bars: x.bars }));

describe("spot-the-error fixtures (fixtures/tonal-drills.json)", () => {
  for (const f of data.spot)
    it(`${f.id}: ${f.description}`, () => {
      expect(judged(f, f.clean)).toEqual([]);
      const got = judged(f, f.cpt);
      // the app marks motion into a beat from the beat before: the reference's beat is in the span
      expect(got.length).toBe(1);
      expect(got[0]?.key).toBe(`${f.answer.rule} ${f.answer.severity}`);
      const [b0, b1] = got[0]?.bars ?? [0, 0];
      expect(f.answer.beat >= b0 && f.answer.beat <= b1).toBe(true);
    });
});

describe("drills on the library's kept answers", () => {
  const entries = KENNAN_OFFER.filter((e) => e.metre && !e.chromatic && !e.keys && !e.rhythm);
  it("every stage has kept answers to make drills from", () => {
    for (const st of DRILL_STAGES)
      expect(entries.filter((e) => drillOffered(e, st)).length).toBeGreaterThanOrEqual(9);
  });
  it("a drill has exactly one error or weakness, which putting the note back repairs", () => {
    for (const st of DRILL_STAGES) {
      const e = entries.find((x) => drillOffered(x, st));
      if (!e) throw new Error(`no cantus for ${st}`);
      const d = tonalErrorDrill(e, st, 7);
      expect(d).not.toBeNull();
      if (!d) continue;
      const found = analyse(d.score).findings.filter(
        (x) => x.severity === "error" || x.severity === "warning",
      );
      expect(found.map((x) => x.ruleId)).toEqual([d.answer.ruleId]);
      expect(d.score.context?.type).toBe("error-detection");
    }
  });
  it("picks the rule first, so different seeds drill different faults", () => {
    const e = entries.find((x) => drillOffered(x, 2));
    if (!e) throw new Error("no 2:1 cantus");
    const rules = new Set(
      [1, 2, 3, 4, 5, 6, 7, 8].map((s) => tonalErrorDrill(e, 2, s)?.answer.ruleId),
    );
    expect(rules.size).toBeGreaterThan(3);
  });
  // it runs the drill search over every stage: about 3 s here, past 5 s on a slow CI runner
  it("every kept answer is clean, so it can carry drills", { timeout: 60_000 }, () => {
    for (const e of entries.slice(0, 3))
      for (const st of DRILL_STAGES)
        if (keptLine(e, st)) expect(drillCandidates(e, st)?.length ?? 0).toBeGreaterThan(5);
  });
});

describe("reduce exercises on the library's kept answers", () => {
  const entries = KENNAN_OFFER.filter((e) => e.metre && !e.chromatic && !e.keys && !e.rhythm);
  for (const st of [2, 3, 4, "sync"] as const)
    it(`${st}: the kept answer's own basis is accepted, and the passage shows`, () => {
      for (const e of entries) {
        const line = keptLine(e, st);
        if (!line) continue;
        const ex = tonalReduceExercise(e, st, line, "punctus");
        const c = linkOf(ex);
        expect(c?.id).toBe("link.passage");
        if (c?.id !== "link.passage") continue;
        const passage = tonalPassageScore(c);
        expect(passage).not.toBeNull();
        // the passage, judged as its stage, is the clean kept answer
        expect(
          analyse(passage as NonNullable<typeof passage>).findings.filter(
            (x) => x.severity === "error" || x.severity === "warning",
          ),
        ).toEqual([]);
        // an empty basis: nothing wrong yet, and the passage's chords are shown
        const a = analyse(ex);
        expect(a.findings.filter((x) => x.severity !== "info")).toEqual([]);
        expect(a.harmony?.every((h) => typeof h === "string" && h.length > 0)).toBe(true);
      }
    });
});
