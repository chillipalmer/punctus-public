// Kennan's task formats (rulebook-tonal-task-variety.md): the shared fixtures through analyse().
// Chain and convert fixtures are judged by the existing 1:1 and divided checkers in the app (the
// frame gate is the picker's), so only marked, elaborate and chorale fixtures run here.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyse } from "../analysis";
import { tonalFixtureToScore } from "../../model/tonalLoader";
import { rhythmFixtureToScore } from "../../model/rhythmLoader";
import { checkInvariants } from "../../model/invariants";
import { explain } from "../../feedback/explanations";
import type { Score } from "../../model/types";

interface Fx {
  id: string;
  kind: string;
  key: string;
  metre: string;
  ratio: number;
  cantus: "upper" | "lower";
  cf: string;
  cpt: string;
  frame?: string;
  marks?: number[];
  fermatas?: number[];
  expect: { rule: string; severity: string; beat: number }[];
  analysis?: string;
}
const fixtures = (
  JSON.parse(readFileSync("fixtures/tonal-task-variety.json", "utf8")) as { fixtures: Fx[] }
).fixtures;

function toScore(f: Fx): Score {
  if (f.kind === "chorale") {
    const s = rhythmFixtureToScore({
      id: f.id,
      description: f.id,
      key: f.key,
      metre: f.metre,
      ratio: f.ratio,
      cfPosition: f.cantus,
      cf: f.cf.replace(/^\s*\|/, ""),
      cpt: f.cpt,
    });
    return {
      ...s,
      context: { ...(s.context as NonNullable<Score["context"]>), fermatas: f.fermatas ?? [] },
    };
  }
  // a 1:1 counterpoint is given unbarred: group it as the cantus is
  const toks = f.cpt.split(/\s+/);
  const cpt =
    f.ratio > 1
      ? f.cpt
      : f.cf
          .split("|")
          .map((b) => toks.splice(0, b.trim().split(/\s+/).length).join(" "))
          .join(" | ");
  const s = tonalFixtureToScore({
    id: f.id,
    description: f.id,
    key: f.key,
    metre: f.metre,
    cfPosition: f.cantus,
    cf: f.cf,
    cpt,
    ...(f.ratio > 1 ? { ratio: f.ratio } : {}),
    ...(f.marks ? { marks: f.marks, chromatic: true } : {}),
  });
  if (f.kind !== "elaborate" || !f.frame) return s;
  return {
    ...s,
    context: {
      ...(s.context as NonNullable<Score["context"]>),
      elaborate: { frame: f.frame.split(/\s+/), origin: "punctus" },
    },
  };
}

describe("task variety fixtures", () => {
  for (const f of fixtures.filter((x) => ["marked", "elaborate", "chorale"].includes(x.kind)))
    it(`${f.id} through analyse()`, () => {
      const score = toScore(f);
      expect(checkInvariants(score)).toEqual([]);
      const r = analyse(score);
      expect(r.unsupported).toBeUndefined();
      const got = [
        ...new Set(
          r.findings
            .filter((x) => x.severity === "error" || x.severity === "warning")
            .map((x) => `${x.ruleId}|${x.severity}|${x.bars[1]}`),
        ),
      ];
      const want = [...new Set(f.expect.map((e) => `${e.rule}|${e.severity}|${e.beat}`))];
      expect(got.sort()).toEqual(want.sort());
      if (f.analysis) expect(r.harmony).toEqual(f.analysis.split(/\s+/));
      for (const x of r.findings) {
        const { title, text } = explain(score, x);
        expect(title, x.id).not.toBe(x.ruleId);
        expect(text, `${f.id} ${x.id}`).not.toMatch(/undefined|\bNaN\b|missing|unknown|\bnull\b/);
      }
    });
});

describe("elaborate a 1:1 in the library", () => {
  it("every Punctus frame opens with the frame locked and keeps a clean answer", async () => {
    const {
      KENNAN_LIBRARY,
      KENNAN_BASES,
      KENNAN_ELABORATE_ANSWERS,
      elaborateTonalExercise,
      floridAnswer,
    } = await import("../../library/kennan");
    const { parsePitch } = await import("../../music/pitch");
    const { withLine } = await import("../solver");
    for (const id of Object.keys(KENNAN_ELABORATE_ANSWERS)) {
      const [cid, side] = id
        .split("-")
        .reduce<[string, string]>(
          (acc, part, i, all) => (i === 2 ? [all.slice(0, 2).join("-"), part] : acc),
          ["", ""],
        );
      const e = KENNAN_LIBRARY.find((x) => x.id === cid);
      expect(e, cid).toBeDefined();
      if (!e) continue;
      const frame = (KENNAN_BASES[cid] ?? "").split(" ").map(parsePitch);
      const score = elaborateTonalExercise(e, side as "above" | "below", frame, "punctus");
      expect(score.context?.exerciseId).toBe(id);
      expect(checkInvariants(score)).toEqual([]);
      const cp = score.voices.find((v) => v.role === "counterpoint");
      expect(cp?.events.filter((x) => x.locked).length).toBe(frame.length);
      const answer = floridAnswer(score);
      expect(answer).not.toBeNull();
      const done = withLine(score, answer ?? []);
      const r = analyse(done);
      expect(
        r.findings.filter((f) => f.severity === "error" || f.severity === "warning"),
        id,
      ).toEqual([]);
    }
  });
});
