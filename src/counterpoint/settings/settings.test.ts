import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { analyse } from "../analysis";
import { thirdFixtureToScore } from "../../model/fixtureLoader";
import { threeFixtureToScore } from "../../model/threeLoader";
import { resolveProfile } from "../profiles";
import {
  baseValue,
  cleanChanges,
  compile,
  currentValue,
  disagreements,
  familyOf,
  settingById,
  settingsFor,
  SCOPES,
  TONAL_SCOPES,
} from ".";

/** The modal family's settings (the tonal family's are in tonal.test.ts). */
const modal = () =>
  disagreements().filter((s) => !s.targets.some((t) => TONAL_SCOPES.includes(t.scope)));

describe("the rule selector's settings", () => {
  it("lists only settings where the modal profiles disagree", () => {
    const all = modal();
    for (const s of all) {
      const vs = familyOf("strict-fux-2v").map((id) => JSON.stringify(baseValue(id, s)));
      expect(new Set(vs).size, s.id).toBeGreaterThan(1);
    }
  });

  it("keeps the modal and tonal families apart", () => {
    expect(familyOf("strict-fux-2v")).not.toContain("kennan-tonal-1to1");
    expect(familyOf("kennan-tonal-1to1")).toEqual(["kennan-tonal-1to1", "bach-practice"]);
    expect(cleanChanges("kennan-tonal-1to1", { "all:major_sixth_up": "off" })).toEqual({});
    expect(cleanChanges("strict-fux-2v", { "t:TN.MEL.REPEAT": "off" })).toEqual({});
  });

  it("has every species page filled and ids unique", () => {
    const ids = disagreements().map((s) => s.id);
    for (const s of TONAL_SCOPES) expect(settingsFor(s).length, s).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of SCOPES) expect(settingsFor(s).length, s).toBeGreaterThan(0);
    expect(settingsFor("all").length).toBeGreaterThan(0);
  });

  it("compiles each change so the resolved profile reads it back", () => {
    for (const s of modal()) {
      const other = familyOf("strict-fux-2v")
        .map((id) => baseValue(id, s))
        .find((v) => JSON.stringify(v) !== JSON.stringify(baseValue("strict-fux-2v", s)));
      const changes = cleanChanges("strict-fux-2v", { [s.id]: other });
      expect(Object.keys(changes), s.id).toEqual([s.id]);
      const p = resolveProfile({
        id: "strict-fux-2v",
        version: "1.0.0",
        overrides: compile(changes) as never,
      });
      expect(JSON.stringify(currentValue(p, s)), s.id).toBe(JSON.stringify(other));
    }
  });

  it("drops unknown settings, bad values and values equal to the profile's", () => {
    const s = settingById("all:major_sixth_up");
    expect(s).toBeDefined();
    expect(
      cleanChanges("strict-fux-2v", {
        "all:major_sixth_up": "error",
        "all:nonsense": "off",
        "3:third_beat": "sometimes",
      }),
    ).toEqual({});
    expect(cleanChanges("strict-fux-2v", { "all:major_sixth_up": "off" })).toEqual({
      "all:major_sixth_up": "off",
    });
  });

  it("changes the findings: the ascending cambiata (F3-10) allowed on the strict profile", () => {
    const fx = (
      JSON.parse(readFileSync("fixtures/third-species.json", "utf8")) as {
        fixtures: { id: string }[];
      }
    ).fixtures.find((f) => f.id === "F3-10");
    const score = thirdFixtureToScore(fx as never);
    const rules = (overrides?: unknown) =>
      analyse({
        ...score,
        profile: { id: "strict-fux-2v", version: "1.0.0", ...(overrides ? { overrides } : {}) },
      } as never).findings.map((f) => f.ruleId);
    expect(rules()).toContain("CP3.CAMBIATA.UP");
    const changes = cleanChanges("strict-fux-2v", { "3:cambiata_up": "off" });
    expect(rules(compile(changes))).not.toContain("CP3.CAMBIATA.UP");
  });
});

describe("three-voice settings in the rule selector", () => {
  it("offers the settings where fux-literal and strict differ in three voices", () => {
    const names = settingsFor("3v").map((s) => s.name);
    expect(names).toEqual(
      expect.arrayContaining(["direct_outer", "crossing", "overlap", "repeat", "line_relax"]),
    );
  });

  it("changes the findings: crossing allowed on the strict profile (Fux Fig.113)", () => {
    const fx = (
      JSON.parse(readFileSync("fixtures/three-voice-first.json", "utf8")) as {
        fixtures: { id: string }[];
      }
    ).fixtures.find((f) => f.id === "X-FUX3-FIG113-STRICT");
    const score = threeFixtureToScore(fx as never);
    const rules = (overrides?: unknown) =>
      analyse({
        ...score,
        profile: { id: "strict-fux-2v", version: "1.0.0", ...(overrides ? { overrides } : {}) },
      } as never).findings.map((f) => f.ruleId);
    expect(rules()).toContain("T3.CROSSING");
    expect(rules()).toContain("MEL.REPEAT.TRIPLE");
    const changes = cleanChanges("strict-fux-2v", {
      "3v:crossing": "off",
      "3v:repeat": "off",
      "3v:line_relax": "relaxed",
    });
    expect(Object.keys(changes)).toHaveLength(3);
    const after = rules(compile(changes));
    expect(after).not.toContain("T3.CROSSING");
    expect(after).not.toContain("MEL.REPEAT.TRIPLE");
  });
});
