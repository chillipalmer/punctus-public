// Bach's chorale phrases (docs/bach-chorales.md): the library entries agree with the fixtures,
// Bach's answer has no error under Bach practice, and each profile offers what Q140 says.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import { PROFILES } from "../counterpoint/profiles";
import {
  BACH_CHORALES,
  BACH_CHORALE_ROWS,
  BACH_MODELS,
  bachModelFor,
  cantusIdOf,
} from "./bachChorales";
import { libraryFor } from "./cantus";
import { kennanExercise } from "./kennan";
import { modelScore } from "./models";
import type { Score } from "../model/types";

interface Fx {
  id: string;
  key: string;
  metre: string;
  cf: string;
  cpt: string;
  expect: { severity: string }[];
  expectKennan: { severity: string }[];
}
const fixtures = (
  JSON.parse(readFileSync("fixtures/bach-chorales.json", "utf8")) as { fixtures: Fx[] }
).fixtures;

const under = (s: Score, id: string): Score => ({
  ...s,
  profile: { id, version: PROFILES[id]?.version ?? "" },
});
const errors = (s: Score) => analyse(s).findings.filter((f) => f.severity === "error");

describe("Bach chorale phrases", () => {
  it("the library holds exactly the fixtures", () => {
    expect(BACH_CHORALE_ROWS.map((r) => r[0]).sort()).toEqual(fixtures.map((f) => f.id).sort());
    for (const f of fixtures) {
      const row = BACH_CHORALE_ROWS.find((r) => r[0] === f.id);
      expect(row?.slice(3, 7)).toEqual([f.key, f.metre, f.cf, f.cpt]);
      expect(row?.[7]).toBe(!f.expectKennan.some((e) => e.severity === "error"));
    }
  });

  for (const m of BACH_MODELS)
    it(`${m.id}: Bach's answer has no error under Bach practice`, () => {
      const s = modelScore(m);
      expect(errors(under(s, "bach-practice"))).toEqual([]);
      const ok = BACH_CHORALE_ROWS.find((r) => r[0] === m.id)?.[7];
      expect(errors(under(s, "kennan-tonal-1to1")).length === 0).toBe(ok);
    });

  it("each exercise is the phrase's melody, with the bass to write, and Bach's answer beside it", () => {
    for (const e of BACH_CHORALES) {
      const ex = kennanExercise(e, "below");
      const cantus = ex.voices.find((v) => v.role === "cantus");
      const model = modelScore(bachModelFor(e.id) ?? BACH_MODELS[0]!);
      const mc = model.voices.find((v) => v.role === "cantus");
      expect(cantus?.events.map((x) => (x.kind === "note" ? x.pitch : null))).toEqual(
        mc?.events.map((x) => (x.kind === "note" ? x.pitch : null)),
      );
    }
  });

  it("Bach practice offers all 40; Kennan's profile the 35 his rules pass (Q140)", () => {
    const ids = (p: string) => libraryFor(p).filter((e) => e.id.startsWith("bach-")).length;
    expect(ids("bach-practice")).toBe(40);
    expect(ids("kennan-tonal-1to1")).toBe(35);
    expect(libraryFor("strict-fux-2v").some((e) => e.id.startsWith("bach-"))).toBe(false);
    expect(cantusIdOf("BC-153.5-5")).toBe("bach-bwv153.5-p5");
  });
});
