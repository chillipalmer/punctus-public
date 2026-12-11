// Every library exercise has an answer kept for it under every profile that offers it
// (fixtures/library-answers.json), so "Show solutions" is never empty and never shows an answer
// with an error; each is free of warnings too, except those the file lists with a count. A rule change that breaks one fails here: rebuild with BUILD_ANSWERS=1
// (libraryAnswers.build.test.ts).
import { beforeAll, describe, expect, it } from "vitest";
import { PROFILES } from "../counterpoint/profiles";
import { storedAnswer } from "../counterpoint/storedAnswer";
import { analyse } from "../counterpoint/analysis";
import type { Score } from "../model/types";
import { libraryFor } from "./cantus";
import { speciesExercise } from "./exercises";
import {
  ANSWER_PROFILES,
  KINDS,
  libraryAnswer,
  libraryEntry,
  loadLibraryAnswers,
} from "./libraryAnswers";

describe("the answers kept for library exercises", () => {
  beforeAll(() => loadLibraryAnswers());
  it(
    "cover every exercise under every profile, with no error, and no warning unless listed",
    { timeout: 600_000 },
    () => {
      const missing: string[] = [];
      const broken: string[] = [];
      for (const p of ANSWER_PROFILES)
        for (const e of libraryFor(p))
          for (const pos of ["above", "below"] as const)
            for (const kind of KINDS) {
              const base = speciesExercise(e, pos, kind === "3:1" ? 2 : kind, kind === "3:1");
              const score: Score = {
                ...base,
                profile: { id: p, version: PROFILES[p]?.version ?? "" },
              };
              const label = `${p} ${score.id}`;
              const voice = libraryAnswer(score);
              if (!voice) {
                missing.push(label);
                continue;
              }
              const kept = storedAnswer(score, voice);
              const findings = kept?.score ? analyse(kept.score).findings : [];
              const warnings = findings.filter((f) => f.severity === "warning").length;
              if (!kept || findings.some((f) => f.severity === "error"))
                broken.push(`${label}: error`);
              else if (warnings > (libraryEntry(score)?.warnings ?? 0))
                broken.push(`${label}: ${warnings} warnings`);
            }
      expect(missing).toEqual([]);
      expect(broken).toEqual([]);
    },
  );

  it("are not offered under another profile", () => {
    const e = libraryFor("strict-fux-2v")[0];
    if (!e) throw new Error("no library cantus");
    const base = speciesExercise(e, "above", 1);
    expect(
      libraryAnswer({ ...base, profile: { id: "kennan-tonal-1to1", version: "x" } }),
    ).toBeNull();
  });
});
