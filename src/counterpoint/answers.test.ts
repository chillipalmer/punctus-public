// The answers "Show other solutions" gives, pinned (2026-12-08). The searches may get faster,
// but on these exercises they must keep giving exactly these answers, in this order. A rule or
// ranking change that moves them is rewritten here with UPDATE_ANSWERS=1, and the change noted.
import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LIBRARY } from "../library/cantus";
import { speciesExercise, ternaryExercise } from "../library/exercises";
import { pitchName } from "../music/pitch";
import { PROFILES } from "./profiles";
import { otherSolutions, runSeed, solutionSearch, type RankedSolution } from "./solutions";

type Kind = 1 | 2 | 3 | 4 | 5 | "3:1";
interface Case {
  cantus: string;
  position: "above" | "below";
  kind: Kind;
  profile: string;
  slow?: boolean;
}
export const CASES: Case[] = [
  { cantus: "fux-d", position: "above", kind: 1, profile: "strict-fux-2v" },
  { cantus: "fux-a", position: "below", kind: 2, profile: "strict-fux-2v" },
  { cantus: "cf1", position: "above", kind: "3:1", profile: "strict-fux-2v" },
  { cantus: "fux-d", position: "above", kind: 3, profile: "strict-fux-2v" },
  { cantus: "fux-e", position: "below", kind: 3, profile: "fux-literal" },
  { cantus: "fux-d", position: "above", kind: 4, profile: "strict-fux-2v" },
  { cantus: "punctus-f1", position: "below", kind: 4, profile: "strict-fux-2v" },
  { cantus: "cherubini-c", position: "above", kind: 5, profile: "strict-fux-2v" },
  { cantus: "fux-g", position: "below", kind: 5, profile: "strict-fux-2v", slow: true },
  { cantus: "fux-g", position: "above", kind: 5, profile: "fux-literal", slow: true },
  { cantus: "punctus-e1", position: "above", kind: 2, profile: "renaissance-vocal", slow: true },
  { cantus: "fux-c", position: "below", kind: 3, profile: "renaissance-vocal", slow: true },
];

const label = (c: Case) => `${c.cantus} ${c.position} ${c.kind} ${c.profile}`;

function exerciseOf(c: Case) {
  const e = LIBRARY.find((x) => x.id === c.cantus);
  if (!e) throw new Error(`no cantus ${c.cantus}`);
  const base =
    c.kind === "3:1" ? ternaryExercise(e, c.position) : speciesExercise(e, c.position, c.kind);
  const score = {
    ...base,
    profile: { id: c.profile, version: PROFILES[c.profile]?.version ?? "" },
  };
  return score;
}

export function answersFor(c: Case): string[] {
  return otherSolutions(exerciseOf(c), { count: 5 }).map(show);
}

/** The same search with `width` searches at a time, as the app's workers run it. */
function answersInBatches(c: Case, width: number): string[] {
  const score = exerciseOf(c);
  const search = solutionSearch(score, { count: 5 }, width);
  let step = search.next();
  while (!step.done) {
    expect(step.value.length).toBeLessThanOrEqual(width);
    step = search.next(step.value.map((job) => runSeed(score, job)));
  }
  return step.value.map(show);
}

function show(s: RankedSolution): string {
  const line = s.line.map(pitchName).join(" ");
  return `${s.remarks} ${s.preference.toFixed(6)} ${s.bars ? `${s.bars.join(",")} ` : ""}${line}`;
}

const FILE = "fixtures/solver-answers.json";
const pinnedAnswers = () =>
  new Map(
    (
      JSON.parse(readFileSync(FILE, "utf8")) as { cases: { case: string; answers: string[] }[] }
    ).cases.map((x) => [x.case, x.answers]),
  );

describe("the answers other solutions gives", () => {
  if (process.env.UPDATE_ANSWERS) {
    it("are written", { timeout: 1_800_000 }, () => {
      const cases = CASES.map((c) => ({ case: label(c), answers: answersFor(c) }));
      writeFileSync(FILE, `${JSON.stringify({ written: "2026-12-08", cases }, null, 2)}\n`);
    });
    return;
  }
  const pinned = pinnedAnswers();
  for (const c of CASES)
    it.runIf(!c.slow || process.env.SLOW)(label(c), { timeout: 300_000 }, () => {
      expect(answersFor(c)).toEqual(pinned.get(label(c)));
    });
});

// the quicker cases on every run; all of them with SLOW=1
const BATCHED = new Set([
  "fux-d above 1 strict-fux-2v",
  "fux-d above 3 strict-fux-2v",
  "fux-e below 3 fux-literal",
  "fux-d above 4 strict-fux-2v",
  "cherubini-c above 5 strict-fux-2v",
]);

describe("searched side by side", () => {
  // the app runs the searches in several workers at once: the answers must not change
  for (const c of CASES.filter((x) => !x.slow))
    it.runIf(BATCHED.has(label(c)) || process.env.SLOW)(
      `${label(c)}, 4 at a time`,
      { timeout: 300_000 },
      () => {
        expect(answersInBatches(c, 4)).toEqual(pinnedAnswers().get(label(c)));
      },
    );
});
