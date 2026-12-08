// Exercises that link the species (docs/linking-species.md): the frame reading of every florid
// figure by Fux, the reduce and elaborate checks, and which of Fux's first-species figures can be
// elaborated into each species. The shared contract is fixtures/linking.json.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pitchName } from "../music/pitch";
import {
  fifthFixtureToScore,
  fourthFixtureToScore,
  secondFixtureToScore,
  thirdFixtureToScore,
} from "../model/fixtureLoader";
import type { Score } from "../model/types";
import { LIBRARY } from "../library/cantus";
import { elaborateExercise, fuxFrame, REDUCIBLE, reduceExercise } from "../library/linking";
import { MODELS, modelScore } from "../library/models";
import { analyse } from "./analysis";
import { frameBars, LINK_VERSION, parseFrame } from "./link";
import { verifyElaboration } from "./linkSolve";
import { withLine } from "./solver";

interface Expect {
  bar: number;
  case: string;
}
const fx = JSON.parse(readFileSync("fixtures/linking.json", "utf8")) as {
  linkVersion: string;
  reductions: { model: string; frame: string; alternatives: Record<string, string> }[];
  reduce: { id: string; model: string; frame: string; expect: Expect[] }[];
  elaborate: {
    id: string;
    species: 2 | 3 | 4 | 5;
    final: string;
    cfPosition: string;
    cf: string;
    cpt: string;
    frame: string;
    expect: Expect[];
  }[];
  elaborations: { model: string; species: 2 | 3 | 4 | 5; offered: boolean; noRest?: boolean }[];
};

const model = (id: string) => {
  const m = MODELS.find((x) => x.id === id);
  if (!m) throw new Error(id);
  return m;
};
const linkFindings = (s: Score) =>
  analyse(s)
    .findings.filter((f) => f.ruleId.startsWith("LINK."))
    .map((f) => ({ bar: f.bars[0], case: f.case }));

describe("the frame of Fux's florid figures (fixtures/linking.json)", () => {
  it("covers every florid figure in the library, at the checks' version", () => {
    expect(fx.linkVersion).toBe(LINK_VERSION);
    expect(fx.reductions.map((r) => r.model).sort()).toEqual(REDUCIBLE.map((m) => m.id).sort());
  });

  it.each(fx.reductions.map((r) => [r.model, r] as const))("%s", (_, r) => {
    const bars = frameBars(modelScore(model(r.model)));
    expect(bars.map((b) => (b.canonical ? pitchName(b.canonical) : "-")).join(" ")).toBe(r.frame);
    const alts = Object.fromEntries(
      bars
        .filter((b) => b.accepted.length > 1)
        .map((b) => [
          String(b.bar),
          b.accepted
            .filter((p) => !b.canonical || pitchName(p) !== pitchName(b.canonical))
            .map(pitchName)
            .join(" "),
        ]),
    );
    expect(alts).toEqual(r.alternatives);
  });

  it("reads every figure's frame as a consonance in every bar", () => {
    for (const m of REDUCIBLE)
      for (const b of frameBars(modelScore(m))) {
        expect(b.canonical, `${m.id} bar ${b.bar}`).not.toBeNull();
        expect(
          b.notes.find((n) => n.pitch === b.canonical)?.consonant,
          `${m.id} bar ${b.bar}`,
        ).toBe(true);
      }
  });
});

describe("reduce: a student's frame (LINK.REDUCE.FRAME_NOTE)", () => {
  it.each(fx.reduce.map((c) => [c.id, c] as const))("%s", (_, c) => {
    const ex = reduceExercise(model(c.model));
    expect(linkFindings(withLine(ex, parseFrame(c.frame)))).toEqual(c.expect);
  });

  it("accepts each figure's own frame, and every alternative, with no error at all", () => {
    for (const r of fx.reductions) {
      const ex = reduceExercise(model(r.model));
      const a = analyse(withLine(ex, parseFrame(r.frame)));
      expect(
        a.findings.filter((f) => f.severity !== "info"),
        r.model,
      ).toEqual([]);
      for (const [bar, alt] of Object.entries(r.alternatives))
        for (const p of alt.split(" ")) {
          const frame = parseFrame(r.frame);
          frame[Number(bar) - 1] = parseFrame(p)[0]!;
          expect(linkFindings(withLine(ex, frame)), `${r.model} bar ${bar} ${p}`).toEqual([]);
        }
    }
  });

  it("shows only what the frame reveals about perfect consonances, as notes", () => {
    const ex = reduceExercise(model("X-FUX-FIG76"));
    const r = fx.reductions.find((x) => x.model === "X-FUX-FIG76")!;
    const a = analyse(withLine(ex, parseFrame(r.frame)));
    expect(a.findings.length).toBeGreaterThan(0);
    for (const f of a.findings) {
      expect(f.severity).toBe("info");
      expect(f.ruleId.startsWith("CP1.PERFECT.") || f.ruleId === "CP1.VERT.UNISON_INTERIOR").toBe(
        true,
      );
    }
    expect(a.deferred).toEqual([]);
  });
});

describe("elaborate: keeping the frame (LINK.ELABORATE.FRAME_KEPT)", () => {
  const load = {
    2: secondFixtureToScore,
    3: thirdFixtureToScore,
    4: fourthFixtureToScore,
    5: fifthFixtureToScore,
  };
  it.each(fx.elaborate.map((c) => [c.id, c] as const))("%s", (_, c) => {
    const s = load[c.species]({ ...c, description: c.id });
    if (!s) throw new Error(c.id);
    const framed: Score = {
      ...s,
      context: {
        ...s.context!,
        instructions: {
          text: "",
          lessonConstraints: [{ id: "link.frame", params: { frame: c.frame, origin: "test" } }],
        },
      },
    };
    expect(linkFindings(framed)).toEqual(c.expect);
  });

  it("does not judge a bar until it is filled", () => {
    const c = LIBRARY.find((x) => x.id === "fux-d")!;
    const ex = elaborateExercise(c, "above", 5, fuxFrame("fux-d", "above")!);
    expect(linkFindings(ex)).toEqual([]);
  });

  it("locks the frame on the downbeats in second and third species, but not in bar 1 or the cadence", () => {
    const c = LIBRARY.find((x) => x.id === "fux-d")!;
    const frame = fuxFrame("fux-d", "above")!;
    for (const sp of [2, 3] as const) {
      const ex = elaborateExercise(c, "above", sp, frame);
      const cpt = ex.voices.find((v) => v.role === "counterpoint")!;
      const locked = cpt.events.filter((e) => e.locked).map((e) => e.onset.n / e.onset.d);
      expect(locked).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 10]);
    }
    for (const sp of [4, 5] as const) {
      const ex = elaborateExercise(c, "above", sp, frame);
      expect(
        ex.voices.flatMap((v) => (v.role === "counterpoint" ? v.events : [])).some((e) => e.locked),
      ).toBe(false);
    }
  });
});

describe("which of Fux's frames can be elaborated (checked before an exercise is shown)", () => {
  it.each(fx.elaborations.map((e) => [e.model, e.species, e] as const))(
    "%s into species %i",
    (_, __, e) => {
      const m = model(e.model);
      const c = LIBRARY.find((x) => x.id === m.cantusId)!;
      const ex = elaborateExercise(c, m.position, e.species, fuxFrame(m.cantusId, m.position)!);
      const r = verifyElaboration(ex);
      expect(r.outcome === "solved").toBe(e.offered);
      if (!e.offered) return;
      expect(r.noRest ?? false).toBe(e.noRest ?? false);
      // the answer found keeps the frame and breaks no rule
      expect(analyse(r.solution!).findings.filter((f) => f.severity === "error")).toEqual([]);
    },
    60_000,
  );
});
