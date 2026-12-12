// Freer rhythm on the score model (rulebook-tonal-rhythm.md): the shared fixtures through
// analyse(), and the loader's grid.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyse } from "../analysis";
import { rhythmFixtureToScore } from "../../model/rhythmLoader";
import { checkInvariants } from "../../model/invariants";
import { explain } from "../../feedback/explanations";
import { resolveProfile } from "../profiles";
import { isRhythm } from "./rhythmScore";
import { isDivided } from "./dividedScore";
import { RHYTHM_RULES, rhythmDefaults } from "./rhythm";

interface Fx {
  id: string;
  description: string;
  key: string;
  metre: string;
  ratio: number;
  cfPosition: "upper" | "lower";
  cf: string;
  cpt: string;
  expect: { rule: string; severity: string; beat: number }[];
  analysis?: string;
}
const fixtures = (
  JSON.parse(readFileSync("fixtures/tonal-rhythm.json", "utf8")) as { fixtures: Fx[] }
).fixtures;

describe("freer rhythm on the score model", () => {
  const profile = resolveProfile({ id: "kennan-tonal-1to1", version: "0.6.0" });
  it("the profile gives every rule the engine adds its severity in the rulebook", () => {
    for (const [rule, cases] of Object.entries(RHYTHM_RULES)) {
      const s = profile.rules[rule];
      expect(s?.enabled, rule).toBe(true);
      for (const c of cases ?? [undefined])
        expect(c ? s?.cases?.[c] : s?.severity, `${rule} ${c ?? ""}`).toBe(rhythmDefaults(rule, c));
    }
  });
  for (const f of fixtures)
    it(`${f.id} through analyse()`, () => {
      const score = rhythmFixtureToScore(f);
      expect(checkInvariants(score)).toEqual([]);
      expect(isRhythm(score)).toBe(true);
      expect(isDivided(score)).toBe(false);
      const r = analyse(score);
      expect(r.unsupported).toBeUndefined();
      const got = [...new Set(r.findings.map((x) => `${x.ruleId}|${x.severity}|${x.bars[1]}`))];
      const want = [...new Set(f.expect.map((e) => `${e.rule}|${e.severity}|${e.beat}`))];
      expect(got.sort()).toEqual(want.sort());
      if (f.analysis) expect(r.harmony).toEqual(f.analysis.split(/\s+/));
      for (const x of r.findings) {
        const { title, text } = explain(score, x);
        expect(title, x.id).not.toBe(x.ruleId);
        expect(text, `${f.id} ${x.id}`).not.toMatch(/undefined|\bNaN\b|missing|unknown|\bnull\b/);
      }
    });
  it("compound metre counts dotted beats", () => {
    const f = fixtures.find((x) => x.metre === "6/8") as Fx;
    const score = rhythmFixtureToScore(f);
    expect(score.metre.beats).toBe(2);
    expect(score.metre.written).toEqual({ top: 6, bottom: 8 });
    // three eighths a beat: each counterpoint note lasts a sixth of the bar
    const first = score.voices.find((v) => v.role === "counterpoint")?.events[0];
    expect(first?.duration).toEqual({ n: 1, d: 6 });
  });
  it("starts with an empty counterpoint, the cantus locked", () => {
    const f = fixtures[0] as Fx;
    const score = rhythmFixtureToScore({
      id: f.id,
      description: f.description,
      key: f.key,
      metre: f.metre,
      ratio: f.ratio,
      cfPosition: f.cfPosition,
      cf: f.cf,
    });
    expect(checkInvariants(score)).toEqual([]);
    const cp = score.voices.find((v) => v.role === "counterpoint");
    const cf = score.voices.find((v) => v.role === "cantus");
    expect(cp?.events.every((e) => e.kind === "slot")).toBe(true);
    expect(cf?.events.every((e) => e.locked)).toBe(true);
    expect(analyse(score).unsupported).toBeUndefined();
  });
});
