// M7: the curated library, the generator and the drills (mvp-plan M7 exit; AC5).
import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import { corrections } from "../counterpoint/corrections";
import { counterpointLine, solve } from "../counterpoint/solver";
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
