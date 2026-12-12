/**
 * Judges the single lines shown in the Melody and Cantus lessons with the app's own rules, so a
 * lesson's "good" and "faulty" examples are proved by the same engine that marks exercises.
 *
 * - "melody": the line is judged as a first-species counterpoint by the melodic rules (MEL.*)
 *   only, against a silent placeholder cantus, so no vertical or cadence rule can fire.
 * - "cantus": the line is judged as a cantus being composed (CF.* and the shared melodic rules).
 */
import { analyse } from "../counterpoint/analysis";
import { RULES } from "../counterpoint/rules";
import type { Finding } from "../counterpoint/types";
import {
  cantusFixtureToScore,
  fixtureToScore,
  secondFixtureToScore,
  thirdFixtureToScore,
  fifthFixtureToScore,
  fourthFixtureToScore,
} from "../model/fixtureLoader";
import type { Score } from "../model/types";
import type { Example } from "./content";
import { fourExampleScore, threeExampleScore, tonalExampleScore } from "./examples";
import type { Step } from "../music/pitch";

export type LineKind = "melody" | "cantus";

const MELODIC_RULES = RULES.filter((r) => r.id.startsWith("MEL."));

/** The score the rules judge (not the one shown: the placeholder cantus is never displayed). */
export function judgedScore(kind: LineKind, final: Step, notes: string, id = "line"): Score {
  const n = notes.trim().split(/\s+/).length;
  if (kind === "cantus")
    return cantusFixtureToScore({ id, description: "", final, cf: notes.trim() });
  return fixtureToScore({
    id,
    description: "",
    final,
    cfPosition: "lower",
    cf: Array.from({ length: n }, () => `${final}2`).join(" "),
    cpt: notes.trim(),
  });
}

export function judgeLine(
  kind: LineKind,
  final: Step,
  notes: string,
): { score: Score; findings: Finding[] } {
  const score = judgedScore(kind, final, notes);
  const a = kind === "melody" ? analyse(score, { rules: MELODIC_RULES }) : analyse(score);
  if (a.unsupported) throw new Error(a.unsupported);
  return { score, findings: a.findings };
}

/**
 * Two voices judged as an exercise (or fragment) of their species with every rule. Upper voice
 * first. In second species the counterpoint is written with bar lines ("r A4 | D5 C5 | D5").
 */
export function judgeDuo(
  final: Step,
  upper: string,
  lower: string,
  cantus: "upper" | "lower",
  fragment: boolean,
  species: 1 | 2 | 3 | 4 | 5 = 1,
  link?: Example["link"],
): { score: Score; findings: Finding[] } {
  const f = {
    id: "duo",
    description: "",
    final,
    cfPosition: cantus,
    cf: cantus === "lower" ? lower.trim() : upper.trim(),
    cpt: cantus === "lower" ? upper.trim() : lower.trim(),
    fragment,
    // a counterpoint with three notes in a bar is 3:1 (rulebook-second-species.md §8)
    ratio: (species === 2 &&
    (cantus === "lower" ? upper : lower).split("|").some((b) => b.trim().split(/\s+/).length === 3)
      ? [3, 1]
      : [2, 1]) as [number, number],
  };
  const fourth = species === 4 ? fourthFixtureToScore(f) : null;
  if (species === 4 && !fourth) throw new Error("a fourth-species example ties from nothing");
  const fifth = species === 5 ? fifthFixtureToScore(f) : null;
  if (species === 5 && !fifth) throw new Error("a fifth-species example does not add up");
  const score = fifth
    ? fifth
    : fourth
      ? fourth
      : species === 3
        ? thirdFixtureToScore(f)
        : species === 2
          ? secondFixtureToScore(f)
          : fixtureToScore(f);
  const linked = link ? withLink(score, link) : score;
  const a = analyse(linked);
  if (a.unsupported) throw new Error(a.unsupported);
  return { score: linked, findings: a.findings };
}

/** The score as an exercise that links the species: its frame or passage as a lesson constraint. */
function withLink(score: Score, link: NonNullable<Example["link"]>): Score {
  const constraint =
    "frame" in link
      ? { id: "link.frame", params: { frame: link.frame, origin: "the example's frame" } }
      : {
          id: "link.passage",
          params: { species: link.passage.species, cpt: link.passage.cpt, origin: "the passage" },
        };
  const context = score.context as NonNullable<Score["context"]>;
  return {
    ...score,
    context: { ...context, instructions: { text: "", lessonConstraints: [constraint] } },
  };
}

/** A Course B example judged by the Kennan profile: its findings and the harmony Punctus reads. */
export function judgeTonal(ex: Example): {
  score: Score;
  findings: Finding[];
  harmony: (string | null)[];
} {
  const score = ex.four
    ? fourExampleScore(ex)
    : ex.three
      ? threeExampleScore(ex)
      : tonalExampleScore(ex);
  const a = analyse(score);
  if (a.unsupported) throw new Error(a.unsupported);
  return { score, findings: a.findings, harmony: a.harmony ?? [] };
}
