// Shape checks for the shared fixture files (docs/testing-strategy.md §2).
// The fixtures are the contract between the Python oracle and the TypeScript engine,
// so a malformed fixture must fail CI before any engine code reads it.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));
const rulebook = readFileSync("docs/counterpoint-rulebook.md", "utf8");

const PITCH = /^[A-G](bb|b|##|#)?-?\d$/;
const SEVERITIES = new Set(["error", "warning", "suggestion", "info"]);
const FINALS = new Set(["C", "D", "E", "F", "G", "A", "B"]);

interface Expectation {
  rule: string;
  severity: string;
  bar: number;
}
interface Fixture {
  id: string;
  description: string;
  provenance: string;
  sources: string[];
  final: string;
  cfPosition: string;
  cf: string;
  cpt: string;
  fragment?: boolean;
  expect: Expectation[];
  deferred?: string[];
  params?: Record<string, unknown>;
}

const firstSpecies = read("fixtures/first-species.json") as {
  version: string;
  fixtures: Fixture[];
};

describe("fixtures/first-species.json", () => {
  it("has a semantic version", () => {
    expect(firstSpecies.version).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("has unique ids", () => {
    const ids = firstSpecies.fixtures.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  describe.each(firstSpecies.fixtures.map((f) => [f.id, f] as const))("%s", (_id, f) => {
    const cf = f.cf.split(" ");
    const cpt = f.cpt.split(" ");

    it("has provenance, sources and a description", () => {
      expect(f.description.length).toBeGreaterThan(0);
      expect(f.provenance.length).toBeGreaterThan(0);
      expect(f.sources.length).toBeGreaterThan(0);
    });

    it("has a valid final and cantus position", () => {
      expect(FINALS.has(f.final)).toBe(true);
      expect(["upper", "lower"]).toContain(f.cfPosition);
    });

    it("has spelled pitches, voices of equal length, and slots only in the counterpoint", () => {
      expect(cf.length).toBe(cpt.length);
      for (const p of cf) expect(p).toMatch(PITCH);
      for (const p of cpt) expect(p === "_" || PITCH.test(p)).toBe(true);
    });

    it("expects findings with known severities, bars inside the exercise, and documented rules", () => {
      for (const e of f.expect) {
        expect(SEVERITIES.has(e.severity)).toBe(true);
        expect(Number.isInteger(e.bar) && e.bar >= 1 && e.bar <= cf.length).toBe(true);
        expect(rulebook.includes(e.rule), `${e.rule} is not in the rulebook`).toBe(true);
      }
      for (const r of f.deferred ?? []) {
        expect(rulebook.includes(r), `${r} is not in the rulebook`).toBe(true);
      }
    });
  });
});

interface TheoryFile {
  pitches: { pitch: string; midi: number; dia: number }[];
  intervals: {
    a: string;
    b: string;
    name: string;
    size: number;
    semis: number;
    simple: number;
    class: string;
  }[];
  directions: { a: string; b: string; direction: number }[];
}
const theory = read("fixtures/theory.json") as TheoryFile;

describe("fixtures/theory.json", () => {
  it("uses spelled pitches throughout", () => {
    const all = [
      ...theory.pitches.map((p) => p.pitch),
      ...theory.intervals.flatMap((i) => [i.a, i.b]),
      ...theory.directions.flatMap((d) => [d.a, d.b]),
    ];
    for (const p of all) expect(p).toMatch(PITCH);
  });

  it("gives interval names that agree with their size and class", () => {
    for (const i of theory.intervals) {
      expect(i.name).toBe(`${i.name[0]}${i.size}`);
      expect(["perfect", "imperfect", "dissonant"]).toContain(i.class);
      expect(i.simple).toBeGreaterThanOrEqual(1);
      expect(i.simple).toBeLessThanOrEqual(8);
    }
  });
});

const cantus = read("fixtures/cantus.json") as {
  version: string;
  fixtures: {
    id: string;
    description: string;
    provenance: string;
    sources: string[];
    final: string;
    cf: string;
    expect: Expectation[];
    deferred?: string[];
  }[];
};

describe("fixtures/cantus.json", () => {
  it("has a semantic version and unique ids", () => {
    expect(cantus.version).toMatch(/^\d+\.\d+\.\d+$/);
    const ids = cantus.fixtures.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  describe.each(cantus.fixtures.map((f) => [f.id, f] as const))("%s", (_id, f) => {
    const cf = f.cf.split(" ");
    it("has provenance, a valid final, spelled pitches and documented rules", () => {
      expect(f.description.length).toBeGreaterThan(0);
      expect(f.provenance.length).toBeGreaterThan(0);
      expect(f.sources.length).toBeGreaterThan(0);
      expect(FINALS.has(f.final)).toBe(true);
      for (const p of cf) expect(p === "_" || PITCH.test(p)).toBe(true);
      for (const e of f.expect) {
        expect(SEVERITIES.has(e.severity)).toBe(true);
        expect(Number.isInteger(e.bar) && e.bar >= 1 && e.bar <= cf.length).toBe(true);
        expect(rulebook.includes(e.rule), `${e.rule} is not in the rulebook`).toBe(true);
      }
    });
  });
});
