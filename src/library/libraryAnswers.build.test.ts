// Builds fixtures/library-answers.json: a clean answer (no error, no warning) for every library
// exercise under every profile that offers it, so "Show solutions" always has one to show.
// Run with BUILD_ANSWERS=1 (SHARD=0..3 of SHARDS=4 to split it); the merge step is
// tools/answers/merge.mjs. Skipped otherwise: the checks live in libraryAnswers.test.ts.
import { appendFileSync, readFileSync } from "node:fs";
import { describe, it } from "vitest";
import { PROFILES } from "../counterpoint/profiles";
import { analyse } from "../counterpoint/analysis";
import { counterpointIndex, seeded, solve, withLine } from "../counterpoint/solver";
import { fifthRhythm, withRhythm } from "../counterpoint/fifth/rhythms";
import { pitchName } from "../music/pitch";
import type { Score } from "../model/types";
import { libraryFor } from "./cantus";
import { speciesExercise } from "./exercises";
import { ANSWER_PROFILES, KINDS, type Kind } from "./libraryAnswers";

const SHARD = Number(process.env.SHARD ?? 0);
const SHARDS = Number(process.env.SHARDS ?? 1);
const OUT = process.env.OUT ?? "/tmp/library-answers.jsonl";
/** Optional: a file of keys already built, to leave out. */
const SKIP = process.env.SKIP
  ? new Set(readFileSync(process.env.SKIP, "utf8").split("\n").filter(Boolean))
  : null;
/** Optional: a file of keys ("profile exercise-id", one a line) to build alone. */
const ONLY = process.env.ONLY
  ? new Set(readFileSync(process.env.ONLY, "utf8").split("\n").filter(Boolean))
  : null;

const rhythmed = (score: Score, seed: number) => {
  const ci = counterpointIndex(score);
  const bars = score.voices[1 - ci]?.events.length ?? 0;
  return withRhythm(score, ci, fifthRhythm(bars, seeded(seed * 7919)));
};

function warnings(score: Score): number {
  return analyse(score).findings.filter((f) => f.severity === "warning").length;
}

/** A clean answer: short seeded searches first, then a few long ones. */
function find(score: Score): { line: string; seed?: number; warnings: number } | null {
  const fifth = score.context?.species === 5;
  const species = score.context?.species;
  const short = species === 3 ? 1_500 : species === 1 ? 20_000 : 4_000;
  let fallback: { line: string; seed?: number; warnings: number } | null = null;
  const tryOne = (seed: number, nodes: number, avoid: ("error" | "warning")[]) => {
    const blank = fifth ? rhythmed(score, seed) : score;
    const r = solve({ score: blank, seed, avoid, maxNodes: nodes, flats: "corrective" });
    const line = r.outcome === "solved" ? r.solutions[0] : undefined;
    if (!line) return null;
    return {
      line: line.map(pitchName).join(" "),
      ...(fifth ? { seed } : {}),
      warnings: warnings(withLine(blank, line)),
    };
  };
  for (let seed = 1; seed <= 48; seed++) {
    const got = tryOne(seed, short, ["error", "warning"]);
    if (got) return got;
  }
  for (let seed = 1; seed <= 4; seed++) {
    const got = tryOne(seed, 200_000, ["error", "warning"]);
    if (got) return got;
  }
  // none clean: the error-free answer with the fewest warnings, for the record
  for (let seed = 1; seed <= 24; seed++) {
    const got = tryOne(seed, 20_000, ["error"]);
    if (got && (!fallback || got.warnings < fallback.warnings)) fallback = got;
  }
  return fallback;
}

describe.skipIf(!process.env.BUILD_ANSWERS)("library answers", () => {
  it("are built", { timeout: 24 * 3_600_000 }, () => {
    let k = 0;
    for (const p of ANSWER_PROFILES)
      for (const e of libraryFor(p))
        for (const pos of ["above", "below"] as const)
          for (const kind of KINDS) {
            const base = speciesExercise(
              e,
              pos,
              kind === "3:1" ? 2 : (kind as Exclude<Kind, "3:1">),
              kind === "3:1",
            );
            if (ONLY && !ONLY.has(`${p} ${base.id}`)) continue;
            if (SKIP?.has(`${p} ${base.id}`)) continue;
            if (k++ % SHARDS !== SHARD) continue;
            const score = { ...base, profile: { id: p, version: PROFILES[p]?.version ?? "" } };
            const t = Date.now();
            const got = find(score);
            appendFileSync(
              OUT,
              JSON.stringify({
                key: `${p} ${base.id}`,
                ...got,
                none: !got,
                ms: Date.now() - t,
              }) + "\n",
            );
          }
  });
});
