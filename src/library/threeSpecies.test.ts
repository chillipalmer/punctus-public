// Three voices with one moving in species 2-5 (rulebook-three-voice-species.md §8): every
// exercise offered has a kept answer or a figure of Fux's, and every kept answer is clean.
import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import type { Voice3 } from "../counterpoint/three/params";
import type { MovingSpecies } from "../counterpoint/three/species";
import type { Score } from "../model/types";
import { findCantus, libraryFor } from "./cantus";
import { modelScore } from "./models";
import {
  threeSpeciesAnswer,
  threeSpeciesExercise,
  threeSpeciesModelFor,
  threeSpeciesOffered,
} from "./threeSpecies";
import { THREE_SPECIES_ANSWERS } from "./threeSpeciesAnswers";
import { THREE_SPECIES_MODELS } from "./threeSpeciesModels";

const bad = (s: Score) =>
  analyse(s)
    .findings.filter((f) => f.severity === "error" || f.severity === "warning")
    .map((f) => `${f.ruleId}@${f.bars[0]}`);
const under = (s: Score, id: string): Score => ({ ...s, profile: { id, version: "" } });
const PARTS: Voice3[] = ["upper", "middle", "lower"];

describe("three-voice exercises in species 2-5", () => {
  it("are offered only where they can be solved, in every species", () => {
    const seen = new Set<number>();
    let offered = 0;
    for (const profile of ["fux-literal", "strict-fux-2v"])
      for (const e of libraryFor(profile))
        for (const part of PARTS)
          for (const { species, moving } of threeSpeciesOffered(e, part, profile)) {
            offered++;
            seen.add(species);
            const id = `${e.id}-3v-${part}-s${species}-${moving}`;
            expect(
              THREE_SPECIES_ANSWERS[id] !== undefined ||
                threeSpeciesModelFor(e.id, part, species, moving) !== null,
              id,
            ).toBe(true);
          }
    expect([...seen].sort()).toEqual([2, 3, 4, 5]);
    expect(offered).toBeGreaterThan(400);
  });

  it("keep answers free of errors and warnings under Fux's rules and the strict ones", () => {
    for (const id of Object.keys(THREE_SPECIES_ANSWERS)) {
      const m = /^(.+)-3v-(upper|middle|lower)-s([2-5])-(upper|middle|lower)$/.exec(id);
      expect(m, id).not.toBeNull();
      if (!m) continue;
      const e = findCantus(m[1] as string);
      expect(e, id).toBeDefined();
      if (!e) continue;
      const ex = threeSpeciesExercise(
        e,
        m[2] as Voice3,
        Number(m[3]) as MovingSpecies,
        m[4] as Voice3,
        "fux-literal",
      );
      const answer = threeSpeciesAnswer(ex);
      expect(answer, id).not.toBeNull();
      for (const p of ["fux-literal", "strict-fux-2v"])
        expect(bad(under(answer as Score, p)), `${id} ${p}`).toEqual([]);
      // the cantus is the exercise's own
      const cf = (answer as Score).voices.find((v) => v.role === "cantus");
      expect(
        cf?.events.every((x) => x.kind === "note" && x.locked),
        id,
      ).toBe(true);
    }
  });

  it("show Fux's figures as read-only models, clean under fux-literal but for Fig.151", () => {
    expect(THREE_SPECIES_MODELS).toHaveLength(28);
    for (const m of THREE_SPECIES_MODELS) {
      const score = modelScore(m);
      expect(score.context?.species, m.id).toBe(m.species);
      const found = bad(score);
      if (m.id === "X-FUX3-FIG151") expect(found).toEqual(["T3.PERFECT.DIRECT@1"]);
      else expect(found, m.id).toEqual([]);
    }
  });

  it("start the moving voice empty, after a rest, with a whole note at the end", () => {
    const e = findCantus("fux-d");
    if (!e) throw new Error("fux-d");
    const ex = threeSpeciesExercise(e, "upper", 3, "lower", "fux-literal");
    const lower = ex.voices[2];
    expect(ex.context?.movingVoiceId).toBe("lower");
    expect(lower?.events[0]?.kind).toBe("rest");
    expect(lower?.events.filter((x) => x.kind === "slot")).toHaveLength(40);
    expect(analyse(ex).unsupported).toBeUndefined();
    expect(bad(ex)).toEqual([]);
  });
});
