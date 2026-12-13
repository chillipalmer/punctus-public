import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cantusFixtures, firstSpecies } from "../../tests/support/oracle";
import { fixtureToScore } from "../model/fixtureLoader";
import { analyse } from "./analysis";
import { PARAM_NAMES, SEVERITY_OPTIONS } from "./params";
import { PROFILES, resolveProfile } from "./profiles";
import { RULES, RULES_BY_ID } from "./rules";
import { TONAL_RULES } from "./tonal/rules";
import { FLORID_RULES } from "./tonal/florid";
import { SYNC_RULES } from "./tonal/fourth";
import { DIVIDED_RULES } from "./tonal/divided";
import { RHYTHM_RULES } from "./tonal/rhythm";
import { MELODY_RULES, melodyDefaults } from "./tonal/melody";
import { SUSPENSION_RULES } from "./tonal/suspension";
import { SEQUENCE_RULES } from "./tonal/sequence";
import { TASK_RULES } from "./tonal/taskVariety";

const rulebook = readFileSync("docs/counterpoint-rulebook.md", "utf8");
/** Rule ids the rulebook names (headings, the CF table and cross-references). */
const documented = new Set(
  [...rulebook.matchAll(/\b(?:CP1|MEL|CF|LESSON)\.[A-Z][A-Z0-9_.]*[A-Z0-9_]/g)].map((m) => m[0]),
);
/** Enforced by the model and editor, not by a rule (rulebook §3.1). */
const STRUCTURAL = new Set(["CP1.RHYTHM.ONE_TO_ONE"]);

describe("rule registry (architecture.md §3)", () => {
  it("has unique ids", () => {
    expect(RULES_BY_ID.size).toBe(RULES.length);
  });

  it("registers every rule the rulebook defines, and nothing else", () => {
    const registered = new Set(RULES.map((r) => r.id));
    expect([...documented].filter((id) => !registered.has(id) && !STRUCTURAL.has(id))).toEqual([]);
    expect([...registered].filter((id) => !documented.has(id))).toEqual([]);
  });

  it("gives every style rule a fixture that expects it", () => {
    const expected = new Set(
      [...firstSpecies, ...cantusFixtures].flatMap((f) => f.expect.map((e) => e.rule)),
    );
    const untested = RULES.filter((r) => r.origin === "style" && !expected.has(r.id)).map(
      (r) => r.id,
    );
    expect(untested).toEqual([]);
  });
});

describe("profiles", () => {
  it.each(Object.keys(PROFILES))("%s resolves to a setting and severity for every rule", (id) => {
    const p = resolveProfile({ id, version: "" });
    for (const r of RULES) {
      const s = p.rules[r.id];
      expect(s, r.id).toBeDefined();
      if (r.cases) for (const c of r.cases) expect(s?.cases?.[c], `${r.id}:${c}`).toBeDefined();
      else expect(s?.severity, r.id).toBeDefined();
    }
    for (const k of PARAM_NAMES) expect(p.params[k], k).toBeDefined();
  });

  it("names only real rules and parameters", () => {
    for (const p of Object.values(PROFILES)) {
      for (const id of Object.keys(p.rules))
        expect(
          RULES_BY_ID.has(id) ||
            id in TONAL_RULES ||
            id in FLORID_RULES ||
            id in SYNC_RULES ||
            id in DIVIDED_RULES ||
            id in RHYTHM_RULES ||
            id in MELODY_RULES ||
            id in SUSPENSION_RULES ||
            id in SEQUENCE_RULES ||
            id in TASK_RULES,
          `${p.id}: ${id}`,
        ).toBe(true);
      for (const k of Object.keys(p.params)) expect(PARAM_NAMES, `${p.id}: ${k}`).toContain(k);
    }
    for (const rule of Object.values(SEVERITY_OPTIONS)) expect(RULES_BY_ID.has(rule)).toBe(true);
  });

  it("kennan-tonal-1to1 gives every tonal rule and case a severity", () => {
    const p = resolveProfile({ id: "kennan-tonal-1to1", version: "" });
    for (const [id, cases] of Object.entries(TONAL_RULES)) {
      const s = p.rules[id];
      expect(s?.enabled, id).toBe(true);
      if (cases) for (const c of cases) expect(s?.cases?.[c], `${id} ${c}`).toBeDefined();
      else expect(s?.severity, id).toBeDefined();
    }
  });

  it("kennan-tonal-1to1 gives every melody rule and case its rulebook severity", () => {
    const p = resolveProfile({ id: "kennan-tonal-1to1", version: "" });
    for (const [id, cases] of Object.entries(MELODY_RULES)) {
      const s = p.rules[id];
      expect(s?.enabled, id).toBe(true);
      if (cases)
        for (const c of cases) expect(s?.cases?.[c], `${id} ${c}`).toBe(melodyDefaults(id, c));
      else expect(s?.severity, id).toBe(melodyDefaults(id));
    }
  });

  it("fux-literal accepts a final fifth that strict-fux-2v rejects", () => {
    const f = firstSpecies.find((x) => x.params?.closing_classes);
    expect(f).toBeDefined();
    const score = fixtureToScore(f!);
    const close = (id: string) =>
      analyse({ ...score, profile: { id, version: "1.0.0" } }).findings.filter(
        (x) => x.ruleId === "CP1.CLOSE.INTERVAL",
      );
    expect(close("strict-fux-2v")).toHaveLength(1);
    expect(close("fux-literal")).toHaveLength(0);
  });

  it("kennan-tonal-1to1 makes consecutive perfects by contrary motion an error", () => {
    const f = firstSpecies.find((x) => x.params?.consecutive_perfect_contrary === "error");
    expect(f).toBeDefined();
    const score = fixtureToScore(f!);
    // the tonal profile judges key frames: the same notes in the major key on the final
    const final = score.frame.kind === "mode" ? score.frame.final : "C";
    const tonal = {
      ...score,
      frame: {
        kind: "key" as const,
        tonic: final,
        tonicAlter: 0 as const,
        quality: "major" as const,
      },
    };
    const hits = (id: string) =>
      analyse({
        ...(id === "strict-fux-2v" ? score : tonal),
        profile: { id, version: "" },
      }).findings.filter((x) => x.ruleId === "CP1.PERFECT.CONSECUTIVE_CONTRARY");
    expect(hits("strict-fux-2v")).toHaveLength(0);
    expect(hits("kennan-tonal-1to1").map((x) => x.severity)).toEqual(["error"]);
  });

  it("applies overrides stored on the score", () => {
    const score = fixtureToScore(firstSpecies.find((x) => x.id === "F01-PAR5-BRIEF")!);
    const off = analyse({
      ...score,
      profile: {
        ...score.profile,
        overrides: { rules: { "CP1.PERFECT.SIMILAR": { enabled: false } } },
      },
    });
    expect(off.findings.some((x) => x.ruleId === "CP1.PERFECT.SIMILAR")).toBe(false);
    expect(analyse(score).findings.some((x) => x.ruleId === "CP1.PERFECT.SIMILAR")).toBe(true);
  });
});

describe("analysis results", () => {
  const score = fixtureToScore({
    id: "t",
    description: "",
    final: "D",
    cfPosition: "lower",
    cf: "D4 F4 E4 G4 F4 A4 G4 F4 E4 D4",
    cpt: "A4 A4 G4 E5 D5 C5 B4 A4 C#5 D5",
  });

  it("points findings at bars, notes and voices, with stable ids", () => {
    const r = analyse(score);
    expect(r.unsupported).toBeUndefined();
    expect(r.findings.length).toBeGreaterThan(0);
    for (const f of r.findings) {
      expect(f.id.startsWith(`${f.ruleId}@${f.bars[0]}-${f.bars[1]}`)).toBe(true);
      expect(f.span.start).toEqual({ n: f.bars[0] - 1, d: 1 });
      expect(f.span.end).toEqual({ n: f.bars[1], d: 1 });
      expect(f.span.voices.length).toBeGreaterThan(0);
      expect(f.status).toBe("confirmed");
    }
    expect(new Set(r.findings.map((f) => f.id)).size).toBe(r.findings.length);
    expect(analyse(score)).toEqual(r);
  });

  it("sorts by bar, then severity", () => {
    const r = analyse(score);
    const order = r.findings.map((f) => [
      f.bars[0],
      ["error", "warning", "suggestion", "info"].indexOf(f.severity),
    ]);
    expect(order).toEqual([...order].sort((a, b) => a[0]! - b[0]! || a[1]! - b[1]!));
  });

  it("defers what an incomplete exercise cannot judge yet, and says what it waits for", () => {
    const partial = fixtureToScore({
      id: "t",
      description: "",
      final: "D",
      cfPosition: "lower",
      cf: "D4 F4 E4 G4 F4 A4 G4 F4 E4 D4",
      cpt: "A4 _ G4 _ _ _ _ _ _ _",
    });
    const r = analyse(partial);
    const needs = Object.fromEntries(r.deferred.map((d) => [d.ruleId, d.needs]));
    expect(needs["CP1.CLOSE.INTERVAL"]).toBe("the last bar");
    expect(needs["CP1.CAD.PENULT_INTERVAL"]).toBe("the last two bars");
    expect(needs["MEL.RANGE.AMBITUS"]).toBe("the complete counterpoint");
    expect(needs["CP1.OPEN.INTERVAL"]).toBeUndefined();
  });

  it("reports a fragment's local findings only, deferring nothing", () => {
    const frag = fixtureToScore({
      id: "t",
      description: "",
      final: "D",
      cfPosition: "lower",
      cf: "C4 D4",
      cpt: "G4 A4",
      fragment: true,
    });
    const r = analyse(frag);
    expect(r.findings.map((f) => f.ruleId)).toEqual(["CP1.PERFECT.SIMILAR"]);
    expect(r.deferred).toEqual([]);
  });

  it("says when a score is not something it analyses", () => {
    const { context: _c, ...rest } = score;
    void _c;
    expect(analyse(rest).unsupported).toMatch(/studio/);
    expect(analyse({ ...score, frame: { kind: "none" } }).unsupported).toMatch(/modal/);
  });
});

describe("lesson constraints", () => {
  const crossed = fixtureToScore({
    id: "t",
    description: "",
    final: "D",
    cfPosition: "lower",
    cf: "D4 F4 E4 D4",
    cpt: "A4 D4 C4 D4",
    fragment: true,
  });
  const withLesson = {
    ...crossed,
    context: {
      ...crossed.context!,
      instructions: { text: "Keep the voices apart.", lessonConstraints: [{ id: "no-crossing" }] },
    },
  };

  it("flags crossing only when the exercise asks for it, as a lesson finding", () => {
    expect(analyse(crossed).findings.some((f) => f.ruleId === "LESSON.NO_CROSSING")).toBe(false);
    const hits = analyse(withLesson).findings.filter((f) => f.ruleId === "LESSON.NO_CROSSING");
    expect(hits.map((f) => [f.bars[0], f.origin, f.severity])).toEqual([
      [2, "lesson", "error"],
      [3, "lesson", "error"],
    ]);
  });
});
