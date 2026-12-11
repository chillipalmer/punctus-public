// M7: the curated library, the generator and the drills (mvp-plan M7 exit; AC5).
import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import { corrections } from "../counterpoint/corrections";
import { counterpointLine, solve } from "../counterpoint/solver";
import { PROFILES } from "../counterpoint/profiles";
import { storedAnswer } from "../counterpoint/storedAnswer";
import type { Score } from "../model/types";
import { pitchName, type Step } from "../music/pitch";
import { COUNT_LIMIT, COUNT_NODES, LIBRARY } from "./cantus";
import { cantusExercise, DRILL_RULES, errorDrill } from "./drills";
import { counterpointExercise } from "./exercises";
import {
  bandOf,
  cantusFindings,
  difficulty,
  FINALS,
  generateCantus,
  generateExercise,
  type GeneratedSpecies,
  type GeneratorConfig,
} from "./generator";
import { parsePitch } from "../music/pitch";

const POSITIONS = ["above", "below"] as const;

describe("the curated library", () => {
  it("has unique ids, every mode, and historical entries first", () => {
    expect(new Set(LIBRARY.map((e) => e.id)).size).toBe(LIBRARY.length);
    for (const f of FINALS) expect(LIBRARY.some((e) => e.final === f)).toBe(true);
    const firstOriginal = LIBRARY.findIndex((e) => e.origin === "original");
    expect(LIBRARY.slice(firstOriginal).every((e) => e.origin === "original")).toBe(true);
    for (const e of LIBRARY) expect(e.source).toBeTruthy();
  });

  it("raises no CF error; Punctus's own raise no warning either", () => {
    for (const e of LIBRARY) {
      const fs = cantusFindings(e.final, e.cf.split(" ").map(parsePitch));
      expect(fs.filter((f) => f.severity === "error").map((f) => `${e.id} ${f.id}`)).toEqual([]);
      if (e.origin === "original")
        expect(fs.filter((f) => f.severity === "warning").map((f) => `${e.id} ${f.id}`)).toEqual(
          [],
        );
    }
  });

  it(
    "is solvable above and below, with at least the recorded clean answers",
    { timeout: 60_000 },
    () => {
      for (const e of LIBRARY)
        for (const pos of POSITIONS) {
          const score = counterpointExercise(e, pos);
          expect(solve({ score, maxNodes: 50_000 }).outcome, `${e.id} ${pos}`).toBe("solved");
          expect(e.clean[pos].count, `${e.id} ${pos}`).toBeGreaterThan(0);
        }
    },
  );

  // the full counts take a few minutes, so they run on request (SLOW=1)
  it.runIf(process.env.SLOW)("records its clean counts exactly", { timeout: 1_200_000 }, () => {
    for (const e of LIBRARY)
      for (const pos of POSITIONS) {
        const r = solve({
          score: counterpointExercise(e, pos),
          avoid: ["error", "warning", "suggestion"],
          limit: COUNT_LIMIT,
          maxNodes: COUNT_NODES,
        });
        const count = r.outcome === "solved" ? r.solutions.length : 0;
        const exact = r.outcome === "solved" ? r.exhausted : r.outcome === "unsolvable";
        expect({ count, exact }, `${e.id} ${pos}`).toEqual(e.clean[pos]);
      }
  });
});

describe("the generator", () => {
  it("is deterministic: the same seed gives the same cantus, another seed another", () => {
    const a = generateCantus("D", 11, 42)?.map(pitchName).join(" ");
    expect(a).toBeTruthy();
    expect(generateCantus("D", 11, 42)?.map(pitchName).join(" ")).toBe(a);
    expect(generateCantus("D", 11, 43)?.map(pitchName).join(" ")).not.toBe(a);
  });

  it("writes cantus firmi with no CF error or warning, in every mode and length", () => {
    for (const f of FINALS)
      for (const n of [8, 12, 16]) {
        const c = generateCantus(f, n, n * 31 + 7);
        expect(c, `${f} ${n}`).not.toBeNull();
        if (!c) continue;
        expect(c).toHaveLength(n);
        expect(c[0]?.step).toBe(f);
        expect(c[n - 1]?.step).toBe(f);
        const bad = cantusFindings(f, c).filter(
          (x) => x.severity === "error" || x.severity === "warning",
        );
        expect(
          bad.map((x) => x.id),
          `${f} ${n}: ${c.map(pitchName).join(" ")}`,
        ).toEqual([]);
      }
  });

  it(
    "AC5: generates by mode, length, position and level, verified solvable",
    { timeout: 120_000 },
    () => {
      const configs: GeneratorConfig[] = [
        { final: "D", length: 10, position: "above", band: "introductory", seed: 1 },
        { final: "G", length: 12, position: "below", band: "standard", seed: 2 },
        { final: "A", length: 8, position: "above", band: "challenging", seed: 3 },
        { final: "E", length: 9, position: "below", band: "standard", seed: 4 },
      ];
      for (const config of configs) {
        const g = generateExercise(config);
        expect(g, JSON.stringify(config)).not.toBeNull();
        if (!g) continue;
        const { score } = g;
        expect(score.frame).toMatchObject({ kind: "mode", final: config.final });
        expect(counterpointLine(score)).toHaveLength(config.length);
        expect(score.voices[0]?.role).toBe(config.position === "above" ? "counterpoint" : "cantus");
        expect(difficulty(score).band).toBe(config.band);
        expect(solve({ score }).outcome).toBe("solved");
        expect(score.context?.provenance).toMatchObject({
          origin: "generated",
          generator: { seed: String(config.seed) },
        });
        // same seed and versions, same exercise
        expect(generateExercise(config)?.cantus.map(pitchName)).toEqual(g.cantus.map(pitchName));
      }
    },
  );

  it(
    "generates species 2-5 exercises on a generated cantus, each with a clean answer kept for the app to show",
    { timeout: 300_000 },
    () => {
      const configs: (GeneratorConfig & { species: GeneratedSpecies })[] = [
        // 1.2.0 needs a clean answer: the introductory D cantus of 10 notes above (seed 5) found
        // none within 40 tries, so this checks the standard band
        { final: "D", length: 10, position: "above", band: "standard", seed: 5, species: 2 },
        {
          final: "D",
          length: 10,
          position: "above",
          band: "standard",
          seed: 13,
          species: 2,
          ternary: true,
          profile: { id: "gran-lectures", version: PROFILES["gran-lectures"]?.version ?? "" },
        },
        {
          final: "E",
          length: 10,
          position: "below",
          band: "standard",
          seed: 14,
          species: 4,
          profile: { id: "fux-literal", version: PROFILES["fux-literal"]?.version ?? "" },
        },
        { final: "F", length: 9, position: "below", band: "standard", seed: 6, species: 2 },
        { final: "G", length: 11, position: "above", band: "standard", seed: 7, species: 3 },
        { final: "E", length: 9, position: "below", band: "introductory", seed: 8, species: 3 },
        { final: "A", length: 10, position: "above", band: "standard", seed: 9, species: 4 },
        { final: "D", length: 10, position: "below", band: "standard", seed: 10, species: 4 },
        { final: "C", length: 9, position: "above", band: "standard", seed: 11, species: 5 },
        { final: "G", length: 10, position: "below", band: "introductory", seed: 12, species: 5 },
      ];
      for (const config of configs) {
        const label = JSON.stringify(config);
        const g = generateExercise(config);
        expect(g, label).not.toBeNull();
        if (!g) continue;
        const ctx = g.score.context;
        expect(ctx?.species ?? 1, label).toBe(config.species);
        expect(g.difficulty.band, label).toBe(config.band);
        expect(g.score.title, label).toContain("generated cantus");
        expect(ctx?.provenance, label).toMatchObject({
          origin: "generated",
          generator: { version: "1.2.0", seed: String(config.seed) },
        });
        // checked under the student's rules, and recorded on the score
        expect(g.score.profile.id, label).toBe(config.profile?.id ?? "strict-fux-2v");
        // the cantus is the generated one, unchanged
        const cantus = g.score.voices.find((v) => v.role === "cantus");
        expect(cantus?.events.map((e) => (e.kind === "note" ? pitchName(e.pitch) : "?"))).toEqual(
          g.cantus.map(pitchName),
        );
        // the answer kept with the exercise breaks no rule (no error, no warning) and is shown
        expect(ctx?.answer, label).toBeDefined();
        const kept = storedAnswer(g.score);
        expect(kept, label).not.toBeNull();
        const found = analyse(kept?.score as Score).findings;
        expect(
          found.filter((f) => f.severity === "error" || f.severity === "warning"),
          label,
        ).toEqual([]);
        // same seed and versions, same exercise
        expect(generateExercise(config)?.cantus.map(pitchName)).toEqual(g.cantus.map(pitchName));
      }
    },
  );

  it("species 1 gives the same exercise for a seed as generator 1.0.0", { timeout: 60_000 }, () => {
    const config: GeneratorConfig = {
      final: "D",
      length: 10,
      position: "above",
      band: "introductory",
      seed: 1,
      species: 1,
    };
    // the cantus generator 1.0.0 gave for this config (2026-12-08)
    expect(generateExercise(config)?.cantus.map(pitchName).join(" ")).toBe(
      "D4 E4 F4 E4 D4 G4 C4 F4 E4 D4",
    );
  });

  it("bands by clean answers found in a fixed search", () => {
    expect(bandOf(200)).toBe("introductory");
    expect(bandOf(30)).toBe("standard");
    expect(bandOf(3)).toBe("challenging");
  });

  // mvp-plan M7 exit: a solvability test over 1,000 generated exercises (SLOW=1); 120 by default
  const many = process.env.SLOW ? 1000 : 120;
  it(
    `${many} generated cantus firmi are all solvable at their position`,
    { timeout: 600_000 },
    () => {
      let checked = 0;
      for (let seed = 1; checked < many; seed++) {
        const final = FINALS[seed % FINALS.length] as Step;
        const length = 8 + (seed % 9);
        const c = generateCantus(final, length, seed);
        expect(c, `${final} ${length} seed ${seed}`).not.toBeNull();
        if (!c) continue;
        const position = seed % 2 ? "above" : "below";
        const score = counterpointExercise(
          { id: "g", name: "g", final, cf: c.map(pitchName).join(" "), source: "" },
          position,
        );
        const r = solve({ score, maxNodes: 50_000 });
        expect(r.outcome, `${final} ${length} ${position} seed ${seed}`).toBe("solved");
        checked++;
      }
    },
  );
});

describe("other exercise types", () => {
  it("compose a cantus: a blank line analysed as a cantus", () => {
    const s = cantusExercise("G", 11);
    expect(s.voices).toHaveLength(1);
    expect(s.context?.type).toBe("compose-cantus");
    expect(analyse(s).deferred.some((d) => d.needs === "the complete cantus")).toBe(true);
  });

  it(
    "spot the error: exactly one intended error, with a one-note repair",
    { timeout: 60_000 },
    () => {
      for (const e of LIBRARY.slice(0, 6)) {
        const d = errorDrill(e, "above", 5);
        expect(d, e.id).not.toBeNull();
        if (!d) continue;
        const found = analyse(d.score).findings.filter((f) => f.severity !== "info");
        expect(found.map((f) => f.id)).toEqual([d.answer.id]);
        expect(DRILL_RULES).toContain(d.answer.ruleId);
        expect(corrections(d.score, d.answer, { maxNotes: 1 }).length).toBeGreaterThan(0);
        expect(d.score.context?.type).toBe("error-detection");
        expect(errorDrill(e, "above", 5)?.answer.id).toBe(d.answer.id);
      }
    },
  );
});
