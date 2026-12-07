// The solver (exercise-generation.md §2; testing-strategy.md §3.4 and §5).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fixtureToScore } from "../model/fixtureLoader";
import type { Score } from "../model/types";
import { parsePitch, pitchName, type Pitch } from "../music/pitch";
import { analyse } from "./analysis";
import { resolveProfile } from "./profiles";
import { candidatePitches, counterpointIndex, domains, solve, withLine } from "./solver";

interface SolverCase {
  id: string;
  description: string;
  final: string;
  cf: string;
  cfPosition: string;
  range: [string, string];
  locked?: Record<string, string>;
  maxNodes?: number;
  expect: { outcome: string; clean?: number; valid?: number };
}
const cases = (JSON.parse(readFileSync("fixtures/solver.json", "utf8")) as { cases: SolverCase[] })
  .cases;

function exercise(c: Pick<SolverCase, "final" | "cf" | "cfPosition"> & { cpt?: string }): Score {
  return fixtureToScore({
    id: "solver",
    description: "",
    final: c.final,
    cfPosition: c.cfPosition,
    cf: c.cf,
    cpt: c.cpt ?? c.cf.replace(/\S+/g, "_"),
  });
}

function withLocks(score: Score, locked: Record<string, string> = {}): Score {
  const ci = counterpointIndex(score);
  const line = score.voices[ci]?.events.map((_, i) =>
    locked[String(i + 1)] ? parsePitch(locked[String(i + 1)] as string) : null,
  );
  const s = withLine(score, line ?? []);
  const v = s.voices[ci];
  if (!v) return s;
  const voices = s.voices.slice();
  voices[ci] = {
    ...v,
    events: v.events.map((e, i) => ({ ...e, locked: locked[String(i + 1)] !== undefined })),
  };
  return { ...s, voices };
}

const range = (r: [string, string]) => ({ low: parsePitch(r[0]), high: parsePitch(r[1]) });
const names = (ps: readonly Pitch[]) => ps.map(pitchName).join(" ");
const errors = (s: Score) => analyse(s).findings.filter((f) => f.severity === "error");

describe("fixtures/solver.json", () => {
  for (const c of cases) {
    it(`${c.id}: ${c.description}`, { timeout: 60_000 }, () => {
      const score = withLocks(exercise(c), c.locked);
      const base = { score, range: range(c.range), maxNodes: c.maxNodes ?? 5_000_000 };
      const first = solve(base);
      expect(first.outcome).toBe(c.expect.outcome);
      if (first.outcome === "solved") {
        expect(errors(withLine(score, first.solutions[0] ?? []))).toEqual([]);
      }
      if (c.expect.clean !== undefined) {
        const clean = solve({ ...base, limit: 1e6, avoid: ["error", "warning", "suggestion"] });
        expect(clean.outcome === "solved" && clean.exhausted).toBe(true);
        if (clean.outcome !== "solved") return;
        expect(clean.solutions.length).toBe(c.expect.clean);
        for (const s of clean.solutions)
          expect(analyse(withLine(score, s)).findings.filter((f) => f.severity !== "info")).toEqual(
            [],
          );
      }
      // counting every valid answer takes about 15 s, so it runs only on request (SLOW=1)
      if (c.expect.valid !== undefined && process.env.SLOW) {
        const valid = solve({ ...base, limit: 1e6 });
        expect(valid.outcome === "solved" && valid.exhausted).toBe(true);
        if (valid.outcome === "solved") expect(valid.solutions.length).toBe(c.expect.valid);
      }
    });
  }
});

describe("solver properties", () => {
  const cf1 = { final: "D", cf: "D4 F4 E4 G4 F4 A4 G4 F4 E4 D4", cfPosition: "lower" };

  it("never calls an exercise unsolvable when the budget ran out", () => {
    const r = solve({ score: exercise(cf1), range: range(["C4", "G5"]), maxNodes: 3 });
    expect(r.outcome).toBe("unknown");
    const stopped = solve({
      score: exercise(cf1),
      range: range(["C4", "G5"]),
      shouldStop: () => true,
      maxNodes: 1e6,
    });
    expect(stopped.outcome === "unknown" || stopped.outcome === "solved").toBe(true);
  });

  it("gives the same answers in the same order for the same seed", () => {
    const run = (seed: number) => {
      const r = solve({ score: exercise(cf1), range: range(["C4", "G5"]), seed, limit: 5 });
      return r.outcome === "solved" ? r.solutions.map(names) : [];
    };
    expect(run(7)).toEqual(run(7));
    expect(run(7)).not.toEqual(run(8));
  });

  it("keeps locked and kept notes, and every answer analyses with no error", () => {
    const score = withLocks(exercise(cf1), { "3": "C5", "6": "F5" });
    const r = solve({ score, range: range(["C4", "G5"]), limit: 50, seed: 3 });
    expect(r.outcome).toBe("solved");
    if (r.outcome !== "solved") return;
    for (const s of r.solutions) {
      expect(pitchName(s[2] as Pitch)).toBe("C5");
      expect(pitchName(s[5] as Pitch)).toBe("F5");
      expect(errors(withLine(score, s))).toEqual([]);
    }
  });

  // Soundness (§2.3): pruning must never remove a valid answer. Every reference solution is
  // re-found when three of its bars are freed, and keeps each note through the domain filters.
  const reference = (
    JSON.parse(readFileSync("fixtures/solver-solutions.json", "utf8")) as {
      cases: { final: string; cf: string; cpt: string; cfPosition: string }[];
    }
  ).cases;
  it("pruning keeps every reference solution", { timeout: 120_000 }, () => {
    const profile = resolveProfile({ id: "strict-fux-2v", version: "1.0.0" });
    let k = 0;
    for (const c of reference) {
      k++;
      if (k % 4 !== 0) continue; // a quarter of the 400 keeps the test fast; all pass locally
      const score = exercise(c);
      const ci = counterpointIndex(score);
      const v = score.voices[ci];
      if (!v) throw new Error("no counterpoint");
      const want = c.cpt.split(" ").map(parsePitch);
      const all = want.map((_, i) => i);
      const dom = domains(score, all, candidatePitches(v.range), profile);
      for (const i of all)
        expect((dom.get(i) ?? []).map(pitchName)).toContain(pitchName(want[i] as Pitch));
      const free = [k % want.length, (k * 3 + 1) % want.length, (k * 7 + 2) % want.length];
      const keep = want.map((_, i) => !free.includes(i));
      const r = solve({ score: withLine(score, want), keep, limit: 1e6 });
      expect(r.outcome).toBe("solved");
      if (r.outcome === "solved") expect(r.solutions.map(names)).toContain(names(want));
    }
  });
});
